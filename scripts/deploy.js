const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const network = process.env.HARDHAT_NETWORK || "hardhat";
  if (network !== "localhost" && network !== "hardhat") {
    throw new Error(`This project is configured for local deployment only (received: ${network}).`);
  }
  console.log("Deploying TicketNFT to network:", network);

  const TicketNFT = await ethers.getContractFactory("TicketNFT");
  const ticketNFT = await TicketNFT.deploy();
  await ticketNFT.waitForDeployment();

  const address = await ticketNFT.getAddress();
  const deployer = (await ethers.getSigners())[0];

  console.log("TicketNFT deployed to:", address);
  console.log("Deployer account:", deployer.address);

  if (network !== "hardhat") {
    console.log("Waiting for a block on this network...");
    await new Promise((r) => setTimeout(r, 3000));
  }

  // Export ABI and address to frontend/src/contracts.json
  const artifact = require(`../artifacts/contracts/TicketNFT.sol/TicketNFT.json`);
  const frontendDir = path.join(__dirname, "../frontend/src");
  fs.mkdirSync(frontendDir, { recursive: true });

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const contractsJson = {
    address: address,
    chainId,
    deployBlock: (await ticketNFT.deploymentTransaction().wait()).blockNumber,
    abi: artifact.abi,
  };

  fs.writeFileSync(
    path.join(frontendDir, "contracts.json"),
    JSON.stringify(contractsJson, null, 2)
  );
  console.log("ABI and address written to frontend/src/contracts.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
