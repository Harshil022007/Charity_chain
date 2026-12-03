# Blockchain Charity Donation Management System

Tech stack: React + Vite, Node.js + Express, MySQL, Solidity, Ethers.js, MetaMask.

## 1. Database
Create a MySQL database and run `backend/schema.sql`.

## 2. Backend
```bash
cd backend
npm install
copy .env.example .env
# edit .env
npm start
```

Backend runs on http://localhost:5000.

## 3. Smart contract
Open `contracts/CharityDonation.sol` in Remix IDE, compile with Solidity 0.8.20, and deploy to a local/test Ethereum network. Copy the deployed contract address and ABI into `frontend/src/contract.js`.

For a college demo, MetaMask + Ganache or an Ethereum test network can be used. Use test ETH only.

## 4. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## Main flow
1. Register/login.
2. Admin/charity creates a campaign in MySQL (demo endpoint) or create campaigns directly through the smart contract.
3. Connect MetaMask.
4. Donate test ETH to a campaign.
5. Transaction hash is stored in MySQL after confirmation.
6. Verify the transaction from the blockchain dashboard.
