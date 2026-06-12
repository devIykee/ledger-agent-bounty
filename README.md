# Ledger Agent Stack: Hardware Guardrail Demo

This repository demonstrates how to enforce deterministic, hardware-level security for an AI Agent's intent using the Ledger Device Management Kit (DMK). 

Instead of an agent signing transactions autonomously using a vulnerable `.env` API key, this script intercepts the intent (e.g., "send a transaction") and routes it to a Ledger device (or the Speculos emulator) to mandate a human-in-the-loop (HITL) cryptographic signature.

## Tech Stack
* Node.js / TypeScript
* `@ledgerhq/device-management-kit`
* `@ledgerhq/device-signer-kit-ethereum`
* Ledger Speculos Docker Emulator

## Running Locally
1. Start the Speculos emulator via Docker:
`sudo docker run --rm -it -p 5000:5000 -v $(pwd)/app-ethereum/bin:/app ghcr.io/ledgerhq/speculos --display headless --api-port 5000 /app/app.elf`
2. Install dependencies: `npm install`
3. Run the agent: `npx tsx speculos-eth.ts "hey agent, please send a transaction to my wallet"`
