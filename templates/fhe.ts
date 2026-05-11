import { createInstance } from "fhevmjs";

let fheInstance: any = null;

const ACL_CONTRACT_ADDRESS =
  "0x2Fb4341027eb1d2aD8B5D9708187df8633cAFA92";

const KMS_CONTRACT_ADDRESS =
  "0x9D6891A6240D6130c54ae243d8005063D05fE14b";

export async function getFheInstance() {
  if (!window.ethereum) {
    throw new Error("No wallet detected");
  }

  if (!fheInstance) {
    fheInstance = await createInstance({
      network: window.ethereum,
      aclContractAddress: ACL_CONTRACT_ADDRESS,
      kmsContractAddress: KMS_CONTRACT_ADDRESS,
    });
  }

  return fheInstance;
}