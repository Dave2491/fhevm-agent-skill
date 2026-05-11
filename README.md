# FHEVM Agent Skill

A production-ready skill for AI coding agents to build confidential smart contracts using Zama FHEVM.

Built from a real working application: [InvoiceShield](https://invoiceshield-rose.vercel.app) — a confidential invoice financing dApp deployed on Sepolia.

---

## Why This Exists

Most AI coding agents fail when building FHEVM applications because they lack:
- Correct frontend encryption flow
- inputProof generation and handling
- Encrypted type conversion patterns
- FHE permission management
- Debugging knowledge for common FHEVM failures

This skill encodes production-tested implementation knowledge from a real deployed FHEVM application.

---

## What This Skill Does

This skill enables AI coding agents to scaffold, build, test, deploy, and integrate confidential smart contracts using Zama FHEVM — from a single natural language prompt.

It covers the full stack:
- Solidity contracts using encrypted types
- Client-side encryption using fhevmjs
- Correct inputProof generation and passing
- Deployment to Sepolia testnet
- React + Vite frontend integration

---

## How To Use It

1. Open your AI coding agent (Cursor, Claude Code, Windsurf)
2. Load this repo as your project context
3. Give the agent a natural language prompt like:

> "Read the SKILL.md file. Build a confidential credit scoring app where users submit encrypted income, debt score, and payment history. The contract returns only approved or rejected."

The agent will follow the SKILL.md to produce a working FHEVM application.

---

## Repo Structure

```txt
fhevm-agent-skill/
├── SKILL.md                          # Main skill file for AI agents
├── README.md                         # This file
├── examples/
│   └── InvoiceShield/                # Real working example app
├── templates/
│   ├── hardhat.config.ts             # Hardhat configuration template
│   ├── deploy.ts                     # Deployment script template
│   ├── fhe.ts                        # FHE instance initialization
│   └── frontend-encryption.tsx       # Client-side encryption snippet
└── .env.example                      # Environment variable template
```

---

## Example Application

**InvoiceShield** — Confidential Invoice Financing on Sepolia

- Live demo: https://invoiceshield-rose.vercel.app
- Contract: Deployed on Sepolia testnet
- Built using the patterns and workflows defined in this SKILL.md

---

## Key Concepts Covered

- `euint32`, `euint64`, `ebool` encrypted types
- `FHE.fromExternal(handle, inputProof)` — receiving encrypted inputs
- `FHE.allowThis()` — granting contract access to encrypted state
- `createEncryptedInput` → `add32` → `encrypt` — full client-side flow
- `inputProof` — what it is and why it matters
- Common errors and real fixes

---

## Proof It Works

This skill was used to guide Cursor to build a confidential credit scoring app from a single natural language prompt:

- Contract deployed to Sepolia: `0x311C74808455C05A4238E7cd8E5FB566155fB1e4`
- Generated 19 files including contract, deploy script, hardhat config, and React frontend

---

## License

MIT