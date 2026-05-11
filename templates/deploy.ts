import { ethers } from "hardhat";

async function main() {
  console.log("Deploying contract...");

  const Factory = await ethers.getContractFactory("InvoiceShield");

  const contract = await Factory.deploy();

  await contract.waitForDeployment();

  const address = await contract.getAddress();

  console.log("Contract deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});