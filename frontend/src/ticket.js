// Chain + QR helpers. The gate scanner uses this file too.
import { BrowserProvider, Contract, parseEther, verifyMessage } from "ethers";
import deployment from "./contracts.json";

const coin = (symbol) => ({ name: symbol, symbol, decimals: 18 });
const NETWORKS = {
  31337: { chainId: "0x7a69", chainName: "Hardhat local", rpcUrls: ["http://127.0.0.1:8545"], nativeCurrency: coin("ETH") },
  80002: { chainId: "0x13882", chainName: "Polygon Amoy", rpcUrls: ["https://rpc-amoy.polygon.technology"], nativeCurrency: coin("POL") },
};
const NETWORK = NETWORKS[deployment.chainId ?? 31337];
export const CURRENCY = NETWORK.nativeCurrency.symbol;
export const QR_TTL = 30;

export async function connect() {
  const eth = window.ethereum;
  if (!eth) throw new Error("No wallet found. Install MetaMask, then reload.");
  await eth.request({ method: "eth_requestAccounts" });
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: NETWORK.chainId }] });
  } catch (e) {
    if (e.code !== 4902) throw e;
    await eth.request({ method: "wallet_addEthereumChain", params: [NETWORK] });
  }
  const signer = await new BrowserProvider(eth, undefined, { cacheTimeout: -1 }).getSigner();
  const contract = new Contract(deployment.address, deployment.abi, signer);
  const account = await signer.getAddress();
  const network = await signer.provider.getNetwork();
  if (network.chainId !== BigInt(deployment.chainId ?? 31337)) {
    throw new Error(`Wrong network: connected to chain ${network.chainId}, expected ${deployment.chainId ?? 31337}.`);
  }
  return { signer, contract, account };
}

export async function loadTickets({ contract, account }) {
  const price = await contract.MINT_PRICE();
  const priceCap = await contract.PRICE_CAP();
  const count = await contract.balanceOf(account);
  const tickets = [];
  for (let i = 0n; i < count; i++) {
    const id = (await contract.tokenOfOwnerByIndex(account, i)).toString();
    tickets.push({ id, used: await contract.used(id), ask: await contract.listing(id) });
  }
  return { price, priceCap, tickets };
}

// The contract stores listings by token ID rather than exposing a marketplace
// index. Enumerate its real on-chain supply so buyers can discover live asks.
export async function loadListings({ contract }) {
  const total = await contract.totalSupply();
  const listings = [];
  for (let i = 0n; i < total; i++) {
    const tokenId = (await contract.tokenByIndex(i)).toString();
    const [price, used] = await Promise.all([contract.listing(tokenId), contract.used(tokenId)]);
    if (price === 0n || used) continue;
    const seller = await contract.ownerOf(tokenId);
    listings.push({ id: tokenId, seller, price });
  }
  return listings;
}

export async function listTicket({ contract }, id, price) {
  await (await contract.list(id, parseEther(price))).wait(); // "0" cancels
}

export async function buyResale({ contract }, id) {
  const ask = await contract.listing(id);
  if (ask === 0n) throw new Error(`Ticket #${id} is not for sale.`);
  await (await contract.buyResale(id, { value: ask })).wait();
}

export async function buyTicket({ contract, account }, price) {
  await (await contract.mint(account, { value: price })).wait();
}

const qrMessage = (tokenId, exp) =>
  `fest-ticket:${Number(NETWORK.chainId)}:${deployment.address}:${tokenId}:${exp}`;

export async function makeQr({ signer }, tokenId) {
  const exp = Math.floor(Date.now() / 1000) + QR_TTL;
  const sig = await signer.signMessage(qrMessage(tokenId, exp));
  return { tokenId, exp, text: JSON.stringify({ tokenId, exp, sig }) };
}

// Scanner: returns { tokenId, signer } or throws. Then check ownerOf(tokenId) === signer.
export function readQr(text) {
  let data;
  try { data = JSON.parse(text); } catch { /* handled below */ }
  if (!data?.sig) throw new Error("Not a ticket code.");
  const { tokenId, exp, sig } = data;
  const left = exp - Date.now() / 1000;
  if (!(left > 0)) throw new Error("QR expired. Ask for a new one.");
  if (left > QR_TTL + 5) throw new Error("QR expiry is too far ahead. Rejected.");
  return { tokenId, signer: verifyMessage(qrMessage(tokenId, exp), sig) };
}
