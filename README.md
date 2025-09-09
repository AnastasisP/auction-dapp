Auction DApp – React Frontend (Quick README)

Περίληψη
Ελαφρύ frontend σε React + Web3.js για το smart contract "AuctionPlatform" στο Sepolia. Υποστηρίζει create/bid/cancel/fulfill/claim/withdraw και admin ενέργειες (ban, changeOwner, destroy). Event‑driven συγχρονισμός, χωρίς setInterval.

Σημαντικές διευθύνσεις
Contract (Sepolia): 0x3018D40F7fA34b59747E3a34AF48029EB2F86c0c
Owner:          0xaE39a26417fd1A068C62E15b89A2F049B60F1170
Static Owner:   0x153def4355E823dCB0FC7c76efe942BefCa86477

Προαπαιτούμενα
1) Node 18+
2) npm ή pnpm
3) MetaMask με λίγα Sepolia ETH
4) Το ABI του συμβολαίου στο: src/contracts/AuctionPlatform.json

Εκτέλεση (τοπικά)
1) npm install
2) npm start
3) Άνοιγμα: http://localhost:3000
4) Σύνδεση MetaMask και επιλογή δικτύου Sepolia (χειροκίνητα αν χρειαστεί)

Κύρια τμήματα UI
- Header: Current Address, Owner, Static Owner, Contract Balance, Collected fees
- New auction: Title (μοναδικό), Initial price (ETH), Duration (blocks), Create (0.02 ETH fee)
- Live auctions: Seller, Title, Current Price, End/Remaining, Bid, Cancel (seller/owner), Fulfill (λήξη+bid)
- Fulfilled auctions: λίστα ολοκληρωμένων
- Canceled auctions: λίστα ακυρωμένων + κουμπί Claim (ενεργό μόνο όταν οφείλονται ποσά)
- Control Panel (μόνο για Owner/Static Owner): Withdraw, Change Owner, Ban Seller, Destroy

Ροές
- Create: Συμπλήρωση πεδίων + πληρωμή 0.02 ETH (fees)
- Bid: Πρέπει να είναι > current
- Cancel: seller ή owner, πριν από fulfill
- Fulfill: μετά τη λήξη και αν υπάρχει τουλάχιστον ένα bid (80% seller / 20% fees)
- Claim: αποζημίωση όλων των pendingReturns με ένα κλικ
- Withdraw: μόνο fees, δεν επηρεάζει refunds χρηστών

Σημειώσεις
- Το app συγχρονίζεται από συμβαντικά events (AuctionCreated, BidPlaced, κ.λπ.) και newBlockHeaders.
- Αν το MetaMask είναι κλειδωμένο/ασύνδετο, το Current Address εμφανίζεται ως "—" μέχρι να δοθεί άδεια.
- Για να αλλάξεις contract, ενημέρωσε τη σταθερά CONTRACT_ADDRESS στο src/App.js και το ABI στο src/contracts/AuctionPlatform.json.

Δομή φακέλων (μίνιμουμ)
project/
  public/
    index.html
  src/
    App.js
    index.js
    contracts/
      AuctionPlatform.json
  package.json
  README.txt

Συχνά θέματα
- Δεν φαίνεται το wallet: άνοιξε MetaMask, επίλεξε λογαριασμό και δίκτυο Sepolia, μετά refresh.
- Δεν ενεργοποιείται το Claim: ενεργοποιείται μόνο όταν το pendingReturns > 0.
- Δεν φαίνεται το Control Panel: εμφανίζεται μόνο όταν ο Current Address είναι ίσος με Owner ή Static Owner (case-insensitive).
