AuctionPlatform – React Frontend
Lightweight DApp interface for the Sepolia smart contract.

Live Demo
You can use the Auction DApp instantly, without installation, through the following link:
https://anastasisp.github.io/auction-dapp/

Requirements:

MetaMask extension installed in your browser

Sepolia ETH (testnet) in your wallet

Sepolia network selected on MetaMask

Accept connection when prompted by browser/DApp

Usage:

Go to: https://anastasisp.github.io/auction-dapp/

Connect your MetaMask wallet

Select the Sepolia network (manually if needed)

Use all DApp functions (create, bid, cancel, fulfill, claim, withdraw, control panel) as described in the UI

Smart Contract Addresses:

AuctionPlatform (Sepolia): 0x3018D40F7fA34b59747E3a34AF48029EB2F86c0c

Owner: 0xaE39a26417fd1A068C62E15b89A2F049B60F1170

Static Owner: 0x153def4355E823dCB0FC7c76efe942BefCa86477

Notes:

If your wallet isn’t visible, open MetaMask, select the Sepolia network and refresh the page.

The DApp synchronizes with blockchain events, not setInterval.

The Control Panel only appears if your address equals Owner or Static Owner.

For local running (optional):
If you want to run the DApp locally, follow these steps:

Node 18+ and npm/pnpm installed

Clone the code locally

npm install

npm start

Open: http://localhost:3000

Connect MetaMask and select Sepolia
