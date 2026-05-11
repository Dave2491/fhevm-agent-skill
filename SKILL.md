# SKILL.md

# FHEVM Agent Skill
Production-ready instructions for AI coding agents building confidential smart contracts using Zama FHEVM.
Built from a real working application: InvoiceShield — a confidential invoice financing dApp deployed on Sepolia.

---

# Objective

This skill enables AI coding agents to:

- Scaffold confidential smart contract projects using Zama FHEVM
- Write Solidity contracts using encrypted types
- Build encrypted business logic with correct FHE operations
- Integrate frontend encryption correctly using fhevmjs
- Generate and pass inputProof correctly between frontend and contract
- Deploy to Sepolia testnet
- Avoid the real errors that break FHEVM projects

---

# Recommended Stack

- Solidity 0.8.24
- Hardhat + TypeScript
- ethers.js v6
- React + Vite
- fhevmjs (client-side encryption)
- @fhevm/solidity (Solidity FHE library)
- @fhevm/hardhat-plugin
- Sepolia Testnet

---

# The Core Mental Model

This is the most important concept. Understand this before writing any code.

```
Frontend:
createEncryptedInput → add plaintext values locally → encrypt → send handles + inputProof

Contract:
FHE.fromExternal(handle, inputProof) → compute with FHE operations → FHE.allowThis → return result
```

**Why inputProof matters:**
`inputProof` proves to the FHEVM system that the encrypted handles submitted by the frontend were generated correctly for that specific contract and user address. Without it, the contract cannot safely convert external encrypted inputs into usable encrypted Solidity types.

The contract uses `FHE.fromExternal(handle, inputProof)` to convert external encrypted inputs into `euint32` or other encrypted types for computation.

Never skip the inputProof. Never hardcode it. It must be generated fresh per transaction.

---

# Project Initialization

## Create Project

```bash
mkdir fhevm-project
cd fhevm-project
npm init -y
```

---

## Install Dependencies

```bash
npm install --save-dev hardhat typescript ts-node dotenv @types/node
npm install --save-dev @nomicfoundation/hardhat-ethers
npm install @fhevm/solidity
npm install --save-dev @fhevm/hardhat-plugin
npm install ethers
npm install fhevmjs
```

---

# Environment Variables

## .env

```env
SEPOLIA_RPC_URL=YOUR_RPC_URL
PRIVATE_KEY=YOUR_PRIVATE_KEY
```

Never commit `.env` files. Add `.env` to `.gitignore` immediately after creating it.

---

# Hardhat Configuration

## hardhat.config.ts

```ts
import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-ethers";
import "@fhevm/hardhat-plugin";
import * as dotenv from "dotenv";

dotenv.config();

const config: HardhatUserConfig = {
  solidity: "0.8.24",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
};

export default config;
```

---

# Writing the Smart Contract

## Required Imports

```solidity
import "@fhevm/solidity/lib/FHE.sol";
```

## Encrypted Types Available

```solidity
euint32          // encrypted 32-bit unsigned integer
euint64          // encrypted 64-bit unsigned integer
ebool            // encrypted boolean
externalEuint32  // type for receiving encrypted input from frontend
```

## Real Working Example: Confidential Invoice Financing

This contract is taken directly from a deployed working application.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@fhevm/solidity/lib/FHE.sol";

contract InvoiceShield {
    euint32 private encryptedAmount;
    euint32 private encryptedRiskScore;
    euint32 private encryptedTermDays;
    ebool private isApproved;

    function submitInvoice(
        externalEuint32 inputAmount,
        externalEuint32 inputRiskScore,
        externalEuint32 inputTermDays,
        bytes calldata inputProof
    ) external {
        euint32 encAmt  = FHE.fromExternal(inputAmount,    inputProof);
        euint32 encRisk = FHE.fromExternal(inputRiskScore, inputProof);
        euint32 encTerm = FHE.fromExternal(inputTermDays,  inputProof);

        ebool amountOk = FHE.le(encAmt,  FHE.asEuint32(5000));
        ebool riskOk   = FHE.ge(encRisk, FHE.asEuint32(70));
        ebool termOk   = FHE.le(encTerm, FHE.asEuint32(90));

        isApproved = FHE.and(FHE.and(amountOk, riskOk), termOk);

        FHE.allowThis(encAmt);
        FHE.allowThis(encRisk);
        FHE.allowThis(encTerm);
        FHE.allowThis(isApproved);
    }

    function getApproval() external view returns (ebool) {
        return isApproved;
    }
}
```

---

# FHEVM Design Principles

## 1. Always Encrypt Client-Side Before Submission
Sensitive values must be encrypted in the browser before the transaction is sent. Never submit plaintext sensitive data onchain.

## 2. Compute Directly on Ciphertext
All business logic must operate on encrypted values using FHE operations. The contract never sees the original plaintext values.

## 3. Always Call FHE.allowThis After Storing Encrypted State
If you store an encrypted value in contract state, you must call `FHE.allowThis(value)` or the contract loses access to it.

## 4. Reveal Only the Minimum
Only expose final decisions, aggregated outputs, or authorized disclosures. Never decrypt raw confidential values unnecessarily.

---

# Frontend Integration (Critical Section)

This is where most implementations fail. Follow this exact pattern.

## Install fhevmjs

```bash
npm install fhevmjs
```

## Initialize FHE Instance

```tsx
import { createInstance } from "fhevmjs";

let fheInstance: any = null;

export async function getFheInstance() {
  if (!fheInstance) {
    fheInstance = await createInstance({
      network: window.ethereum,
    });
  }
  return fheInstance;
}
```

## Full Client-Side Encryption Flow

This is the exact pattern used in InvoiceShield:

```tsx
const fhe = await getFheInstance();

// createEncryptedInput requires:
// 1. The deployed contract address
// 2. The user's wallet address
const input = fhe.createEncryptedInput(
  INVOICE_SHIELD_ADDRESS,
  userAddress
);

// Add plaintext values locally before encryption
// These values are NEVER sent to the blockchain in plaintext
input.add32(Number(amount));      // invoice amount
input.add32(Number(riskScore));   // business risk score
input.add32(termDays);            // financing term in days

// Encrypt locally — produces handles and inputProof
const encryptedInput = await input.encrypt();

// Send handles and inputProof to the smart contract
const tx = await contract.submitInvoice(
  encryptedInput.handles[0],    // encrypted amount handle
  encryptedInput.handles[1],    // encrypted risk score handle
  encryptedInput.handles[2],    // encrypted term days handle
  encryptedInput.inputProof     // proof that handles were generated correctly
);

await tx.wait();
```

## Why This Pattern Works

- `createEncryptedInput(contractAddress, userAddress)` binds the encryption to a specific contract and user. This is what inputProof verifies.
- `input.add32(value)` stages plaintext values locally. Nothing is sent yet.
- `input.encrypt()` encrypts all staged values together and generates a single `inputProof` covering all handles.
- `encryptedInput.handles[n]` maps to each value in the order they were added.
- The contract uses `FHE.fromExternal(handle, inputProof)` to validate and convert each handle into a usable encrypted type.

## Critical Rule

The order of `input.add32()` calls must exactly match the order of parameters in the contract function signature. Mismatched order causes silent logic errors — the contract will compute on the wrong values without throwing an error.

---

# Deployment

## Compile

```bash
npx hardhat compile
```

## Deploy Script

```ts
// scripts/deploy.ts
import { ethers } from "hardhat";

async function main() {
  const Factory = await ethers.getContractFactory("InvoiceShield");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();
  console.log("Contract deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

## Deploy to Sepolia

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

Save the deployed contract address. You will need it in your frontend as `INVOICE_SHIELD_ADDRESS`.

---

# Common FHE Operations Reference

```solidity
// Comparison
FHE.le(a, b)         // a <= b → ebool
FHE.ge(a, b)         // a >= b → ebool
FHE.lt(a, b)         // a <  b → ebool
FHE.gt(a, b)         // a >  b → ebool
FHE.eq(a, b)         // a == b → ebool

// Boolean Logic
FHE.and(a, b)        // a && b → ebool
FHE.or(a, b)         // a || b → ebool
FHE.not(a)           // !a     → ebool

// Convert plaintext to encrypted
FHE.asEuint32(500)   // plaintext uint → euint32

// Convert external input to encrypted type
FHE.fromExternal(handle, inputProof)  // externalEuint32 → euint32

// Grant access
FHE.allowThis(value)          // grant contract access to its own encrypted state
FHE.allow(value, address)     // grant specific address access
```

---

# Common Errors and Real Fixes

## Missing @fhevm/solidity

```
Error: HH411: Library @fhevm/solidity not installed
```

Fix:
```bash
npm install @fhevm/solidity
```

---

## Hardhat ESM Config Error

```
Error: HH19: ESM project config issue
```

Fix:
- Use `.ts` config file not `.js`
- Ensure TypeScript is installed
- Never mix ESM and CommonJS module formats

---

## Network Not Found

```
Error: HH100: Network sepolia doesn't exist
```

Fix:
- Add Sepolia network block to `hardhat.config.ts`
- Verify `.env` has correct `SEPOLIA_RPC_URL`

---

## Silent Wrong Results (No Error Thrown)

Cause: Order of `input.add32()` calls does not match contract parameter order.

Fix: Always verify the order of values added on the frontend matches the exact order of parameters in the contract function signature.

---

## inputProof Rejected by Contract

Cause: `createEncryptedInput` was called with wrong contract address or wrong user address.

Fix: Verify `INVOICE_SHIELD_ADDRESS` matches the deployed contract address exactly. Verify `userAddress` is the connected wallet address, not a hardcoded value.

---

## FHE.allowThis Not Called

Cause: Encrypted state stored without granting the contract access to it.

Fix: Call `FHE.allowThis(value)` for every encrypted variable stored in contract state.

---

# Security Rules

- Never commit `.env` files
- Never paste private keys into frontend code
- Never push secrets to GitHub
- Immediately rotate any compromised private key
- Never store plaintext sensitive values onchain
- Never skip inputProof validation

---

# Recommended Use Cases for FHEVM

- Confidential invoice financing
- Private credit scoring
- Encrypted lending and underwriting
- Sealed-bid auctions
- Private voting systems
- Confidential payroll
- Private analytics on sensitive business data

---

# Agent Behavior Rules

AI coding agents using this skill must:

- Always encrypt sensitive values client-side before submission
- Always use `FHE.fromExternal(handle, inputProof)` to receive encrypted inputs in contracts
- Always call `FHE.allowThis()` after storing encrypted state
- Never store plaintext sensitive values onchain
- Match `input.add32()` order exactly to contract parameter order
- Keep confidential logic onchain — not in frontend simulation
- Minimize decryption — only reveal final decisions or authorized outputs

---

# Decryption and Read Flow

Not every output needs to remain encrypted. This section explains when and how to expose results.

## FHE.allowThis vs FHE.allow

```solidity
// Grant the contract itself access to its own encrypted state
FHE.allowThis(encryptedValue);

// Grant a specific external address access to an encrypted value
// Use this when a user needs to read their own encrypted result
FHE.allow(encryptedValue, userAddress);
```

## When to Use Each

- `FHE.allowThis` — always call this when storing encrypted values in contract state
- `FHE.allow(value, address)` — call this when a specific user needs to read back their own encrypted data
- Neither — when only a public boolean or integer result is needed (just return a plaintext value)

## Exposing Only the Final Result (Recommended Pattern)

The cleanest pattern is to keep all intermediate computation encrypted and only expose a public final result:

```solidity
// Store encrypted intermediate state
euint32 private encryptedScore;
ebool private encryptedApproval;

// Expose only a public final outcome
bool public finalDecision;

function reveal() external {
    // Only call this after FHEVM decryption is complete
    // finalDecision is set by an authorized decryption callback
}
```

## What Agents Should Never Do

- Never return raw `euint32` or `ebool` values to unauthorized callers
- Never expose encrypted state without proper `FHE.allow` permissioning
- Never assume a user can read an encrypted value without explicit permission

---

# Example Agent Prompts

These are example natural language prompts an AI agent should be able to handle correctly using this skill.

## Prompt 1 — Confidential Voting

```
Build a confidential voting smart contract where:
- votes are encrypted using FHEVM
- vote tallies remain private until the owner finalizes
- only the final winning outcome is revealed publicly
- frontend allows users to submit encrypted votes
```

Expected agent behavior:
- Creates `euint32` encrypted vote counters per candidate
- Uses `FHE.add` to accumulate encrypted votes
- Calls `FHE.allowThis` on all encrypted state
- Frontend uses `createEncryptedInput` → `add32` → `encrypt` → sends handle + inputProof
- Only exposes winner as plaintext after finalization

---

## Prompt 2 — Private Credit Scoring

```
Build a confidential credit scoring app where:
- user submits income, debt, and payment history as encrypted values
- contract computes a private eligibility decision
- only approved or rejected is revealed, never the raw scores
```

Expected agent behavior:
- Receives three `externalEuint32` inputs with shared `inputProof`
- Uses `FHE.ge`, `FHE.le`, `FHE.and` for eligibility logic
- Stores `ebool isEligible` with `FHE.allowThis`
- Frontend encrypts all three values with `input.add32` before submission

---

## Prompt 3 — Sealed Bid Auction

```
Build a sealed bid auction where:
- bidders submit encrypted bid amounts
- contract tracks the highest encrypted bid privately
- winner is only revealed when auction closes
```

Expected agent behavior:
- Uses `FHE.gt` to compare incoming bid against current highest
- Uses `FHE.select` to conditionally update highest bid
- Calls `FHE.allowThis` on encrypted highest bid state
- Frontend encrypts bid amount before submission

---

# Reference Implementation

InvoiceShield is a fully working FHEVM application built from this skill.

Live demo: https://invoiceshield-rose.vercel.app

It demonstrates:
- Real client-side encryption using fhevmjs
- Correct inputProof generation and passing
- Multi-value encrypted input handling
- FHE business logic with `FHE.le`, `FHE.ge`, `FHE.and`
- `FHE.allowThis` on all encrypted state
- Deployment on Sepolia testnet
- React + Vite frontend integration

Use it as the ground truth for what a working FHEVM application looks like end to end.

---

# Deliverable Checklist

A production-ready FHEVM application must include:

- [ ] Deployed smart contract on Sepolia with verified address
- [ ] Frontend with working client-side encryption using fhevmjs
- [ ] inputProof generated and passed correctly
- [ ] FHE.allowThis called for all encrypted state variables
- [ ] Deployment script
- [ ] Environment configuration with .env.example
- [ ] README with setup instructions and contract address
- [ ] No secrets committed to version control

---

# Summary

The critical path for any FHEVM application is:

1. Frontend encrypts values using `createEncryptedInput` → `add32` → `encrypt`
2. Frontend sends `handles` and `inputProof` to the contract
3. Contract uses `FHE.fromExternal(handle, inputProof)` to receive encrypted values
4. Contract computes business logic entirely on encrypted values using FHE operations
5. Contract calls `FHE.allowThis()` on all stored encrypted state
6. Frontend reads only the final result — never raw confidential data

This pattern preserves full confidentiality while enabling meaningful computation on private data on a public blockchain.
