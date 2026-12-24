# FestPass – Decentralized Fest Ticketing & Anti-Scalping dApp

**FestPass** is a blockchain-based event ticketing application that uses NFTs, smart contracts and QR-based verification to make ticket purchasing, resale and event entry more transparent and reliable.

Built as a prototype for the IIT Hyderabad Blockchain Hackathon, FestPass aims to address common ticketing challenges such as ticket scalping, fraudulent tickets and duplicate entry attempts.

> **Network:** Local Hardhat development network  
> **Project Type:** Decentralized Application (dApp)

---

## 1. Features

- **NFT-Based Ticketing:** Event tickets are minted as ERC-721 NFTs on the blockchain.
- **Fixed Ticket Price:** Tickets are minted at a predefined price through the smart contract.
- **Anti-Scalping Mechanism:** Direct token transfers are blocked, and resale must take place through the contract marketplace functions.
- **Resale Price Cap:** Smart contracts enforce a maximum resale price.
- **Peer-to-Peer Marketplace:** Users can browse available resale listings and purchase tickets.
- **Wallet Integration:** MetaMask connection and on-chain ticket ownership display.
- **Time-Limited QR Codes:** Signed entry QR codes expire after 30 seconds.
- **Gate Verification:** The scanner checks QR signatures, expiry, current ticket ownership and used status.
- **Duplicate Entry Prevention:** Once a ticket is successfully admitted, the contract prevents it from being used again.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Solidity 0.8.27 | Smart contract development |
| Hardhat 2 | Blockchain development and testing |
| OpenZeppelin | ERC-721 NFT implementation |
| React 18 | Frontend development |
| Vite | Frontend development server and build |
| Ethers.js | Blockchain interaction |
| MetaMask | Wallet connection |
| ZXing | QR code scanning |
| qrcode.react | QR code generation |

---

## 3. Project Structure

```text
FestPass/
│
├── contracts/
│   └── TicketNFT.sol
│
├── scripts/
│   └── deploy.js
│
├── test/
│   └── TicketNFT.js
│
├── frontend/
│   ├── index.html
│   ├── scanner.html
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── ticket.js
│   │   └── contracts.json
│   └── package.json
│
├── docs/
│   ├── abstract.md
│   └── demo-script.md
│
├── hardhat.config.js
├── package.json
└── README.md
```

---

## 4. Requirements

Before running the project, install:

- Node.js 22 or newer (Node.js LTS recommended).
- npm (included with Node.js).
- Visual Studio Code or another code editor.
- MetaMask browser extension for the interactive demonstration.
- A camera-enabled device or browser for gate scanning.

No API keys or `.env` file are required for local development.

---

## 5. Installation and Setup

### Step 1: Download the project

Clone the repository:

```bash
git clone https://github.com/sahanapanda/Fest-ticketing-dapp.git
```

Navigate into the project folder:

```bash
cd Fest-ticketing-dapp
```

Alternatively, download the repository as a ZIP file from GitHub, extract it and open the extracted folder in VS Code.

### Step 2: Install root dependencies

From the project root, run:

```bash
npm install
```

### Step 3: Install frontend dependencies

Navigate into the frontend folder:

```bash
cd frontend
```

Install its dependencies:

```bash
npm install
```

Return to the project root:

```bash
cd ..
```

---

## 6. Running the Application Locally

The application requires three terminal sessions.

### Terminal 1: Start the local blockchain

From the project root, run:

```bash
npx hardhat node
```

This starts a local Hardhat blockchain at:

```text
http://127.0.0.1:8545
```

Keep this terminal running.

Hardhat provides local development accounts with test ETH for demonstration purposes.

**Important:** These accounts and their private keys are only for the disposable local development network. Never use them on a real network or with real funds.

### Terminal 2: Deploy the smart contract

Open a second terminal in the project root and run:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

This deploys the ticket smart contract to the local blockchain.

The deployment script automatically updates:

```text
frontend/src/contracts.json
```

This file stores the deployed contract address, chain ID, deployment block and ABI required by the frontend.

Wait for the deployment to complete before starting the frontend.

**Important:** Whenever the local Hardhat blockchain is restarted, deploy the contract again because the previous local blockchain state is not retained.

### Terminal 3: Start the frontend

Open a third terminal.

Navigate to the frontend folder:

```bash
cd frontend
```

Start the development server:

```bash
npm run dev
```

Open the application in your browser:

**FestPass Website:**

http://127.0.0.1:5173/

**Gate Scanner:**

http://127.0.0.1:5173/scanner.html

The website provides navigation to:

- Home
- Buy Tickets
- Buy from a Friend
- My Tickets
- How It Works
- Gate Scanner

---

## 7. Windows PowerShell Instructions

If PowerShell blocks the `npm` or `npx` commands because script execution is disabled, use the Windows command alternatives:

| Normal command | Windows PowerShell |
|---|---|
| `npm install` | `npm.cmd install` |
| `npm run dev` | `npm.cmd run dev` |
| `npx hardhat node` | `npx.cmd hardhat node` |
| `npx hardhat run scripts/deploy.js --network localhost` | `npx.cmd hardhat run scripts/deploy.js --network localhost` |

These alternatives avoid needing to change the Windows execution policy.

---

## 8. MetaMask Configuration

To interact with FestPass, configure MetaMask to connect to the local Hardhat blockchain.

Add a custom network using the following details:

| Setting | Value |
|---|---|
| Network Name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency Symbol | ETH |

### Account Configuration

The local Hardhat node provides test accounts.

- **Buyer Account:** Use a local Hardhat account to purchase and own tickets.
- **Gate Account:** Use the deployer account (Account 0 in a fresh Hardhat node) to scan and admit tickets.

Only the contract owner can mark a ticket as used.

Use only disposable development accounts for this demonstration. Never import a real wallet's recovery phrase or private key into the project.

---

## 9. Application Demonstration

Follow these steps to demonstrate the complete FestPass workflow.

### 1. Purchase a Ticket

- Open the FestPass website.
- Connect MetaMask.
- Select the ticket purchase option.
- Confirm the transaction.
- Verify that the ticket appears under My Tickets.

### 2. Generate an Entry QR Code

- Navigate to My Tickets.
- Select Generate Entry Code.
- Sign the required message using the connected wallet.
- Display the generated QR code.

Each entry QR code expires after 30 seconds.

### 3. Scan the Ticket at the Gate

- Open the Gate Scanner page.
- Connect the deployer account.
- Allow camera access.
- Scan the QR code displayed on the buyer's device.
- Confirm the gate transaction.
- Verify that entry is approved.

### 4. Verify Duplicate Entry Prevention

- Scan the same ticket again.
- The scanner should reject the ticket because it has already been marked as used.

### 5. Demonstrate QR Expiry

- Generate a fresh QR code.
- Wait longer than 30 seconds.
- Attempt to scan it.
- The expired QR code should be rejected.

### 6. Demonstrate Resale

- Open the resale marketplace.
- Select an eligible ticket.
- List it for resale.
- Verify that the smart contract enforces the maximum resale price.
- Use another local account to browse and purchase an available listing.

For a physical camera demonstration, display the buyer's QR code on a separate device from the one running the scanner.

---

## 10. Testing and Production Build

Run the smart contract tests from the project root:

```bash
npm test
```

Compile the smart contracts:

```bash
npm run compile
```

Build the frontend:

```bash
cd frontend
npm run build
```

The production frontend build is generated in:

```text
frontend/dist/
```

---

## 11. Security Considerations and Prototype Limitations

FestPass is a hackathon prototype. The following limitations should be considered:

- **QR Screenshot Sharing:** A QR code can be copied and presented by another person during its 30-second validity window. It is not bound to a specific device.
- **Duplicate Entry:** The on-chain used flag prevents a ticket from being successfully admitted twice.
- **Transaction Confirmation:** Each admission requires an on-chain transaction from the gate wallet. Network confirmation time may affect entry queues.
- **Resale Restrictions:** The smart contract enforces the resale price cap for on-chain marketplace transactions. It cannot prevent off-chain cash deals or shared wallet access.
- **Marketplace Scalability:** The current application discovers listings by enumerating existing tokens and reading their listing and ownership information. This is suitable for a small demonstration; a larger marketplace would benefit from an indexing service.
- **Ticket Expiry:** NFT tickets do not automatically expire on an event date. The 30-second expiry applies to the entry QR codes only.

---

## 12. Future Improvements

Potential future enhancements include:

- Deployment to a public blockchain testnet.
- Event-specific ticket expiry.
- Improved marketplace indexing for larger collections.
- More advanced gate management.
- Multiple event and organizer support.
- Improved entry verification performance.

---

## 13. Team Members

**Project:** FestPass – Decentralized Fest Ticketing & Anti-Scalping dApp

**Team:**
- Adithyan
- Ayush
- Sahana Panda
- Suhas

**Hackathon:** IIT Hyderabad Blockchain Hackathon

---

## 14. Additional Documentation

- [Project Abstract](docs/abstract.md)
- [Project Demonstration Script](docs/demo-script.md)

---

**FestPass – Fair Tickets. Verified Ownership. Smarter Entry.**
