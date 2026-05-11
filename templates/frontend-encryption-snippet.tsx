import { ethers } from "ethers";
import { getFheInstance } from "./fhe";

type EncryptAndSubmitParams = {
  contractAddress: string;
  contractAbi: any[];
  amount: number;
  riskScore: number;
  termDays: number;
};

export async function encryptAndSubmitInvoice({
  contractAddress,
  contractAbi,
  amount,
  riskScore,
  termDays,
}: EncryptAndSubmitParams) {
  if (!window.ethereum) {
    throw new Error("No wallet detected");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);

  const signer = await provider.getSigner();
  const userAddress = await signer.getAddress();

  const fhe = await getFheInstance();

  const input = fhe.createEncryptedInput(contractAddress, userAddress);

  input.add32(amount);
  input.add32(riskScore);
  input.add32(termDays);

  const encryptedInput = await input.encrypt();

  const contract = new ethers.Contract(contractAddress, contractAbi, signer);

  const tx = await contract.submitInvoice(
    encryptedInput.handles[0],
    encryptedInput.handles[1],
    encryptedInput.handles[2],
    encryptedInput.inputProof
  );

  await tx.wait();

  return tx.hash;
}