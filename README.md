# BlockTicket – Blockchain-Based Event Ticketing and Anti-Fraud System

A full-stack B.Tech Computer Science project built with **React, TypeScript, Tailwind CSS, Express.js, Firebase Authentication, Cloud Firestore, Solidity (`EventTicketing.sol`), Hardhat, Ethers.js, Recharts, and `html5-qrcode`**.

---

## Project Architecture

```
├── contracts/
│   ├── EventTicketing.sol          # Solidity smart contract (capacity, registration, one-time check-in)
│   └── EventTicketing.abi.json     # Ethers.js ABI interface
├── scripts/
│   └── deploy.ts                   # Hardhat deployment & demo event seed script
├── backend/
│   ├── controllers/                # Payment, QR verification, and blockchain controllers
│   ├── middleware/                 # Firebase ID token verification & express-rate-limit
│   ├── routes/                     # REST API endpoints (/api/*)
│   └── services/                   # Crypto HMAC QR signing, Razorpay/Demo payment, Ethers.js service
├── frontend/
│   ├── components/                 # Layout, EventCard, TicketCard, BookingCheckoutModal, QrScannerWidget
│   ├── context/                    # AuthContext & ToastContext
│   ├── pages/                      # Public, Customer, Staff, and Admin pages
│   └── services/                   # Firebase SDK, Firestore transactions, and API client
├── shared/                         # Shared TypeScript interfaces & validation constants
├── firestore.rules                 # Hardened Firestore RBAC & validation rules
├── firebase-blueprint.json         # Data schema blueprint
├── hardhat.config.ts               # Hardhat local network config
└── server.ts                       # Unified Express + Vite server (port 3000)
```

---

## Complete Beginner-Friendly Setup Guide (Windows & VS Code)

### 1. Install Node.js
1. Download the **LTS** version of Node.js (v20 or v22) from https://nodejs.org.
2. Run the installer and accept defaults (ensure **Add to PATH** is checked).
3. Verify installation in PowerShell or Command Prompt:
   ```powershell
   node -v
   npm -v
   ```

### 2. Install Visual Studio Code
1. Download VS Code from https://code.visualstudio.com and install it.
2. Recommended VS Code extensions: **ES7+ React/Redux**, **Tailwind CSS IntelliSense**, and **Solidity (Nomic Foundation)**.

### 3. Open the Project Folder
1. Extract or clone the project folder onto your machine (e.g., `C:\Projects\BlockTicket`).
2. Open VS Code → **File → Open Folder...** → select the project folder.
3. Open the integrated terminal in VS Code (`Ctrl + ~`).

### 4. Install Dependencies
```powershell
npm install
```

### 5. Configure Firebase
- This project is already wired to `firebase-applet-config.json` with Cloud Firestore and Google Sign-In ready.
- If setting up your own Firebase project:
  1. Create a project at https://console.firebase.google.com.
  2. Enable **Authentication → Sign-in method → Google** (and optionally **Email/Password**).
  3. Create a **Cloud Firestore** database and deploy `firestore.rules`.
  4. Replace `firebase-applet-config.json` with your web app's Firebase config.

### 6. Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
copy .env.example .env
```
- **Demo Mode (Zero external keys needed):** Leave `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `EVENT_CONTRACT_ADDRESS` empty to use the clearly labeled **DEMO PAYMENT** mode and **Simulated Blockchain Mode**.
- **Real Test Mode (Optional):** Fill in Razorpay Test Mode keys and your deployed Hardhat contract values below.

### 7 & 8. Start the Full-Stack Backend + Frontend Server
In the VS Code terminal, run:
```powershell
npm run dev
```
This launches the Express REST API (`/api/*`) and React/Vite frontend together on **http://localhost:3000**.

### 9. Start Hardhat Local Blockchain (Optional Live On-Chain Mode)
Open a **second** VS Code terminal and install Hardhat tooling:
```powershell
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat node
```
Hardhat prints 20 local test accounts and private keys, listening on `http://127.0.0.1:8545`.

### 10. Deploy the Smart Contract (`EventTicketing.sol`)
Open a **third** VS Code terminal and run:
```powershell
npx hardhat run scripts/deploy.ts --network localhost
```
Copy the printed `EventTicketing deployed to: 0x...` address and Account #0 private key into your `.env` file:
```env
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
EVENT_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```
Restart `npm run dev` so the backend connects to Hardhat live!

### 11. Connect MetaMask (Optional)
1. Install the MetaMask browser extension.
2. Add a custom network: **RPC URL** `http://127.0.0.1:8545`, **Chain ID** `31337`, **Currency** `ETH`.
3. Import Hardhat Account #0 private key to inspect transactions locally.

---

## Step-by-Step End-to-End Demo Walkthrough

### 12. Create / Sign In as Admin
1. Open `http://localhost:3000/login` and click **Continue with Google** using your admin email (`skarafath79@gmail.com`).
2. You are automatically granted the `admin` role, and the 3 default demo events (**Tech Innovation Summit**, **AI & Machine Learning Workshop**, **College Cultural Fest**) are seeded into Firestore.
3. Notice the **Admin / Staff / Customer** preview toggle in the top header—you can use it anytime to test all three portals!

### 13. Create an Event
1. Go to **Admin → Create Event** (`/admin/events/create`).
2. Enter event details, ticket price (e.g., `499`), total ticket capacity (e.g., `100`), and max tickets per user.
3. Click **Create & Register Event**.

### 14. Book Tickets
1. Switch to **Customer** view (or sign in as a customer in another browser) and visit **Explore Events** (`/events`).
2. Click an event → click **Book Tickets Now** → enter attendee name and quantity.

### 15. Make a Test Payment
1. Click **Proceed to Payment**.
2. Click **Confirm Demo Payment & Issue Tickets** (or test **Simulate Failed Payment** to verify no tickets are generated when payment fails).

### 16. Generate QR Tickets
1. After payment verification succeeds, unique Ticket IDs, Keccak-256 hashes, signed QR tokens, and blockchain records are atomically saved in Firestore.
2. Open **My Tickets** (`/user/tickets`) to view, download the PNG pass, download the QR code, or click **Verify on Blockchain**.

### 17 & 18. Open QR Scanner & Scan Ticket
1. Switch to **Staff** or **Admin** view and open **QR Scanner** (`/staff/scanner` or `/admin/scanner`).
2. Click **Start Scanner** to scan with your webcam/phone camera, or paste the **Ticket ID** (e.g. `TKT-...`) into **Manual Verification**.

### 19. Verify Ticket Holder Name
- On first scan, the scanner displays a green **✓ VALID TICKET** screen showing the **Ticket Holder Name**, **Event**, **Ticket ID**, **Payment: PAID**, and **Entry Status: ENTRY APPROVED**.
- The ticket is atomically marked `Used` in Firestore and checked in on-chain.

### 20. Duplicate Scan Rejection Test
- Scan the exact same QR code or enter the same **Ticket ID** a second time.
- The system immediately rejects entry and displays **⚠ TICKET ALREADY USED** along with the **First Check-in timestamp**, and logs the duplicate attempt in the **Anti-Fraud & Analytics** dashboard.
