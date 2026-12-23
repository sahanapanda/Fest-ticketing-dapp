import { BrowserQRCodeReader } from "@zxing/browser";
import { connect, readQr } from "./ticket";
import deployment from "./contracts.json";
import "./index.css";

const $ = (id) => document.getElementById(id);
let gate, locked = false;
const show = (text, kind = "") => Object.assign($("result"), { textContent: text, className: kind });
const reason = (e) => {
  const message = [e?.reason, e?.shortMessage, e?.info?.error?.message,
    e?.error?.message, e?.data?.message, e?.message]
    .find((value) => typeof value === "string" && value.trim());
  const code = e?.info?.error?.code ?? e?.error?.code ?? e?.code;
  const data = e?.info?.error?.data ?? e?.error?.data ?? e?.data;
  return [message || "Unknown wallet or contract error", code != null ? `(RPC ${code})` : "",
    typeof data === "string" && data !== "0x" ? `data: ${data}` : ""].filter(Boolean).join(" ");
};
const reportError = (context, error) => {
  console.error(`[scanner] ${context}`, error);
  console.error("[scanner] full error details", JSON.stringify(error, Object.getOwnPropertyNames(error)));
  show(`Entry refused. ${reason(error)}`, "error");
};
const diagnose = async (stage, task) => {
  const started = performance.now();
  console.info(`[scanner] ${stage}: started`);
  try {
    const value = await task();
    console.info(`[scanner] ${stage}: succeeded (${Math.round(performance.now() - started)} ms)`, value);
    return value;
  } catch (error) {
    console.error(`[scanner] ${stage}: failed after ${Math.round(performance.now() - started)} ms`, error);
    throw error;
  }
};

async function check(text) {
  show("Checking…");
  const { tokenId, signer } = readQr(text);
  console.info("[scanner] QR accepted", { tokenId, qrSigner: signer });
  const tokenOwner = await diagnose("ownerOf", () => gate.contract.ownerOf(tokenId));
  const isValid = await diagnose("verifyTicket", () => gate.contract.verifyTicket(tokenId));
  const used = await diagnose("used", () => gate.contract.used(tokenId));
  const activeAccount = await diagnose("gate signer address", () => gate.signer.getAddress());
  const network = await diagnose("connected network", () => gate.signer.provider.getNetwork());
  const contractOwner = await diagnose("contract owner()", () => gate.contract.owner());
  console.info("[scanner] pre-submit state", {
    tokenId, tokenOwner, qrSigner: signer, contractOwner, activeAccount,
    used, verifyTicket: isValid, chainId: network.chainId.toString(),
  });
  if (tokenOwner.toLowerCase() !== signer.toLowerCase()) throw new Error("This wallet does not own the ticket.");
  if (!isValid) throw new Error(`Ticket #${tokenId} was already used.`);
  if (activeAccount.toLowerCase() !== gate.account.toLowerCase()) {
    throw new Error("The gate wallet changed. Reconnect with the contract deployer account.");
  }
  if (network.chainId !== BigInt(deployment.chainId ?? 31337)) {
    throw new Error(`Wrong network: connected to chain ${network.chainId}; expected ${deployment.chainId ?? 31337}.`);
  }
  if (contractOwner.toLowerCase() !== activeAccount.toLowerCase()) {
    throw new Error("The connected gate wallet is not this contract's owner (deployer).");
  }
  show("Confirm in the gate wallet…");
  const estimatedGas = await diagnose("markUsed gas estimation", () =>
    gate.contract.markUsed.estimateGas(tokenId, { from: activeAccount }));
  console.info("[scanner] markUsed estimated gas", estimatedGas.toString());
  const transaction = await diagnose("markUsed transaction submission", () =>
    gate.contract.markUsed(tokenId, { gasLimit: estimatedGas * 120n / 100n }));
  console.info("[scanner] markUsed transaction response", {
    hash: transaction.hash, from: transaction.from, nonce: transaction.nonce,
  });
  const receipt = await diagnose("transaction receipt wait", () => transaction.wait());
  console.info("[scanner] markUsed receipt", {
    hash: receipt?.hash, status: receipt?.status, blockNumber: receipt?.blockNumber,
  });
  if (!receipt || receipt.status !== 1) throw new Error("The gate transaction did not confirm successfully.");
  show(`Entry allowed. Ticket #${tokenId}`, "ok");
}

$("start").onclick = async () => {
  $("start").hidden = true;
  try {
    gate = await connect();
    if ((await gate.contract.owner()) !== gate.account) throw new Error("Switch MetaMask to the deployer wallet, then try again.");
    await new BrowserQRCodeReader().decodeFromConstraints(
      { video: { facingMode: "environment" } }, $("video"),
      async (result) => {
        if (!result || locked) return;
        locked = true;
        try { await check(result.getText()); }
        catch (e) { reportError("Ticket scan failed", e); }
        finally {
          // Keep the current result visible, but release the scanner after a
          // short pause so invalid/expired/used codes cannot wedge the camera.
          window.setTimeout(() => { locked = false; }, 1200);
          $("next").hidden = false;
        }
      });
  } catch (e) { $("start").hidden = false; reportError("Scanner setup failed", e); }
};
$("next").onclick = () => { locked = false; $("next").hidden = true; show(""); };
