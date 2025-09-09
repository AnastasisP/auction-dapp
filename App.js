import React from 'react';
import Web3 from 'web3';
import abi from './contracts/AuctionPlatform.json';

// Sepolia address από το deploy
const CONTRACT_ADDRESS = '0x3018D40F7fA34b59747E3a34AF48029EB2F86c0c';

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,            // ενεργός λογαριασμός (string)
      owner: null,           // owner από contract
      staticOwner: null,     // staticOwner από contract
      destroyed: false,      // destroy mode
      currentBlock: 0,       // block για υπολογισμό ended
      balanceEth: '0',       // υπόλοιπο συμβολαίου
      totalFeesEth: '0',     // feesCollected από contract
      auctions: [],          // λίστα δημοπρασιών
      claimEnabled: false    // ενεργοποίηση Claim βάση pendingReturns
    };
    this.web3 = null;
    this.contract = null;
    this.bidInputs = {};     // refs για ποσά bid ανά auction id
  }

  componentDidMount() {
    this.init();
  }

  init = async () => {
    if (!window.ethereum) {
      alert('Παρακαλώ εγκαταστήστε το MetaMask');
      return;
    }
    this.web3 = new Web3(window.ethereum);
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const accounts = await this.web3.eth.getAccounts();
      this.contract = new this.web3.eth.Contract(abi, CONTRACT_ADDRESS);

      const [owner, staticOwner] = await Promise.all([
        this.contract.methods.owner().call(),
        this.contract.methods.staticOwner().call()
      ]);

      //προκειμέμου να χρησειμοποιέι μόνο τον 1ο account σε περίπτωση που επιστρέφεται val>1 για acc
      this.setState({ user: (accounts && accounts[0]) ? accounts[0] : null, owner, staticOwner });

      await this.refreshUI();
      this.subscribeEvents();

      window.ethereum.on('accountsChanged', async (accs) => {
        this.setState(
          { user: (accs && accs[0]) ? accs[0] : null },
          this.refreshUI
        );
      });
      window.ethereum.on('chainChanged', async () => {
        await this.refreshUI();
      });
    } catch (e) {
      alert('Αποτυχία σύνδεσης MetaMask: ' + e.message);
    }
  };

  subscribeEvents = () => {
    const evs = [
      'AuctionCreated','BidPlaced','AuctionCancelled','AuctionFulfilled',
      'OwnershipTransferred','SellerBanned','ContractDestroyed',
      'RefundClaimed','RefundAccrued','FeesWithdrawn'
    ];
    evs.forEach(ev =>
      this.contract.events[ev]({ fromBlock: 'latest' })
        .on('data', () => this.refreshUI())
        .on('error', console.error)
    );

    if (this.web3.eth.subscribe) {
      this.web3.eth.subscribe('newBlockHeaders')
        .on('data', async (hdr) => {
          this.setState({ currentBlock: Number(hdr.number) });
          await this.refreshUI();
        })
        .on('error', console.error);
    }
  };

  refreshUI = async () => {
    try {
      const [
        balanceWei,
        destroyed,
        owner,
        feesWei,
        count,
        currentBlock
      ] = await Promise.all([
        this.web3.eth.getBalance(this.contract.options.address),
        this.contract.methods.destroyed().call(),
        this.contract.methods.owner().call(),
        this.contract.methods.feesCollected().call(),
        this.contract.methods.getAuctionsCount().call(),
        this.web3.eth.getBlockNumber()
      ]);

      const auctions = [];
      for (let i = 0; i < Number(count); i++) {
        const a = await this.contract.methods.auctions(i).call();
        auctions.push({ id: i, ...a });
      }

      let pending = '0';
      if (typeof this.state.user === 'string' && this.state.user) {
        pending = await this.contract.methods.pendingReturns(this.state.user).call();
      }

      this.setState({
        owner,
        destroyed,
        currentBlock: Number(currentBlock),
        balanceEth: this.web3.utils.fromWei(balanceWei),
        totalFeesEth: this.web3.utils.fromWei(feesWei),
        auctions,
        claimEnabled: !this.web3.utils.toBN(pending).isZero()
      });
    } catch (e) {
      console.error('refreshUI error', e);
    }
  };

  isOwner = () => {
    const { user, owner, staticOwner } = this.state;
    const u = (typeof user === 'string') ? user.toLowerCase() : '';
    const o = (typeof owner === 'string') ? owner.toLowerCase() : '';
    const so = (typeof staticOwner === 'string') ? staticOwner.toLowerCase() : '';
    return u && (u === o || u === so);
  };

  // Actions
  createAuction = async (e) => {
    e.preventDefault();
    const title = e.target.title.value.trim();
    const startPrice = e.target.startPrice.value;
    const duration = e.target.duration.value;
    if (!title || !startPrice || !duration) { alert('Συμπλήρωσε όλα τα πεδία'); return; }
    try {
      await this.contract.methods.createAuction(
        title,
        this.web3.utils.toWei(startPrice),
        parseInt(duration)
      ).send({ from: this.state.user, value: this.web3.utils.toWei('0.02') });
      e.target.reset();
    } catch (err) {
      alert('Create error: ' + err.message);
    }
  };

  bid = async (id) => {
    const input = this.bidInputs[id];
    const val = input?.value;
    if (!val || Number(val) <= 0) { alert('Δώσε έγκυρο ποσό'); return; }
    try {
      await this.contract.methods.bid(id).send({
        from: this.state.user,
        value: this.web3.utils.toWei(val)
      });
      input.value = '';
    } catch (e) {
      alert('Bid error: ' + e.message);
    }
  };

  cancel = async (id) => {
    try {
      await this.contract.methods.cancelAuction(id).send({ from: this.state.user });
    } catch (e) {
      alert('Cancel error: ' + e.message);
    }
  };

  fulfill = async (id) => {
    try {
      await this.contract.methods.fulfillAuction(id).send({ from: this.state.user });
    } catch (e) {
      alert('Fulfill error: ' + e.message);
    }
  };

  claim = async () => {
    try {
      await this.contract.methods.claimRefund().send({ from: this.state.user });
    } catch (e) {
      alert('Claim error: ' + e.message);
    }
  };

  withdraw = async () => {
    try {
      await this.contract.methods.withdrawFees().send({ from: this.state.user });
    } catch (e) {
      alert('Withdraw error: ' + e.message);
    }
  };

  changeOwner = async () => {
    const addr = this.newOwnerInput?.value.trim();
    if (!addr) { alert('Δώσε διεύθυνση νέου ιδιοκτήτη'); return; }
    try {
      await this.contract.methods.transferOwnership(addr).send({ from: this.state.user });
      this.newOwnerInput.value = '';
    } catch (e) {
      alert('Change owner error: ' + e.message);
    }
  };

  banSeller = async () => {
    const addr = this.banSellerInput?.value.trim();
    if (!addr) { alert('Δώσε διεύθυνση πωλητή'); return; }
    try {
      await this.contract.methods.banSeller(addr).send({ from: this.state.user });
      this.banSellerInput.value = '';
    } catch (e) {
      alert('Ban error: ' + e.message);
    }
  };

  destroy = async () => {
    if (!window.confirm('Καταστροφή συμβολαίου; Μη αναστρέψιμο')) return;
    try {
      await this.contract.methods.destroy().send({ from: this.state.user });
    } catch (e) {
      alert('Destroy error: ' + e.message);
    }
  };

  renderRow = (a) => {
    const u = (typeof this.state.user === 'string') ? this.state.user.toLowerCase() : '';
    const isSeller = u && a.seller?.toLowerCase() === u;
    const isMine = u && a.highestBidder?.toLowerCase() === u;
    const ended = Number(this.state.currentBlock) > Number(a.endBlock);
    const remaining = ended ? 0 : Math.max(0, Number(a.endBlock) - Number(this.state.currentBlock));

    const canBid = !ended && !a.cancelled && !a.fulfilled && !this.state.destroyed;
    const canCancel = (isSeller || this.isOwner()) && !a.fulfilled && !a.cancelled && !this.state.destroyed;
    const canFulfill = (ended && Number(a.highestBid) > 0 && (isSeller || this.isOwner()) && !a.cancelled && !this.state.destroyed);

    return (
      <div key={a.id} style={{ border: '1px solid #ddd', padding: 8, marginBottom: 8, borderRadius: 4 }}>
        <div><b>Seller:</b> {a.seller}</div>
        <div><b>Title:</b> {a.title}</div>
        <div>
          <b>Current Price:</b> {this.web3.utils.fromWei(a.highestBid > 0 ? a.highestBid : a.startingPrice)} ETH
        </div>
        <div>
          <b>End Block:</b> {a.endBlock} | <b>Remaining blocks:</b> {remaining}
        </div>
        <div><b>You made it:</b> {isMine ? 1 : 0}</div>

        {canBid && (
          <>
            <input
              type="number"
              step="0.0001"
              placeholder="Bid in ETH"
              ref={r => this.bidInputs[a.id] = r}
              style={{ marginRight: 8 }}
            />
            <button onClick={() => this.bid(a.id)}>Bid</button>
          </>
        )}
        {canCancel && (
          <button onClick={() => this.cancel(a.id)} style={{ marginLeft: 8, background: '#f66', color:'#fff' }}>Cancel</button>
        )}
        {canFulfill && (
          <button onClick={() => this.fulfill(a.id)} style={{ marginLeft: 8 }}>Fulfill</button>
        )}
        {(a.cancelled || a.fulfilled) && (
          <div style={{ marginTop: 6 }}>
            Status: {a.cancelled ? 'Canceled' : 'Fulfilled'}
          </div>
        )}
      </div>
    );
  };

  render() {
    const { user, owner, staticOwner, destroyed, balanceEth, totalFeesEth, auctions, claimEnabled } = this.state;
    const isOwner = this.isOwner();
    const disabledCreate = isOwner || destroyed;

    return (
      <div style={{ maxWidth: 960, margin: '20px auto', fontFamily: 'Arial, sans-serif' }}>
        <h1>Auction DApp</h1>

        {/* 1. Info Top */}
        <div style={{ border: '1px solid #aaa', padding: 12, marginBottom: 16, borderRadius: 4 }}>
          <div><b>Current Address:</b> {user || '—'}</div>
          <div><b>Owner's Address:</b> {owner || '—'}</div>
          <div><b>Static Owner:</b> {staticOwner || '—'}</div>
          <div style={{ display:'flex', gap:24, marginTop:10 }}>
            <div><b>Balance</b><div>{balanceEth}</div></div>
            <div><b>Collected fees</b><div>{totalFeesEth}</div></div>
          </div>
        </div>

        {/* 2. New auction */}
        <div style={{ border: '1px solid #aaa', padding: 12, marginBottom: 16, borderRadius: 4 }}>
          <h2>New auction</h2>
          <form onSubmit={this.createAuction}>
            <div><label>Title</label></div>
            <input name="title" style={{ width:'100%', marginBottom:8 }} disabled={disabledCreate} required />
            <div><label>Initial price (ETH)</label></div>
            <input name="startPrice" type="number" step="0.0001" style={{ width:'100%', marginBottom:8 }} disabled={disabledCreate} required />
            <div><label>Duration (blocks)</label></div>
            <input name="duration" type="number" min="1" style={{ width:'100%', marginBottom:8 }} disabled={disabledCreate} required />
            <button type="submit" disabled={disabledCreate}>Create</button>
            {disabledCreate && <div style={{ marginTop:8, color:'#888' }}>Create disabled (owner/staticOwner or destroyed)</div>}
          </form>
        </div>

        {/* 3-5. Lists */}
        <div>
          <h2>Live auctions</h2>
          {auctions.filter(a => !a.cancelled && !a.fulfilled).map(this.renderRow)}

          <h2>Fulfilled auctions</h2>
          {auctions.filter(a => a.fulfilled).map(this.renderRow)}

          <h2>Canceled auctions</h2>
          <button onClick={this.claim} disabled={!claimEnabled} style={{ marginBottom: 8 }}>Claim</button>
          {auctions.filter(a => a.cancelled).map(this.renderRow)}
        </div>

        {/* 6. Control Panel */}
        {isOwner && !destroyed && (
          <div style={{ border: '1px solid #333', padding: 12, marginTop: 16, borderRadius: 4 }}>
            <h2>Control Panel</h2>
            <button onClick={this.withdraw}>Withdraw</button>
            <div style={{ marginTop: 8 }}>
              <input placeholder="New owner address" ref={r => this.newOwnerInput = r} style={{ width: '70%', marginRight:8 }} />
              <button onClick={this.changeOwner}>Change owner</button>
            </div>
            <div style={{ marginTop: 8 }}>
              <input placeholder="Seller to ban" ref={r => this.banSellerInput = r} style={{ width: '70%', marginRight:8 }} />
              <button onClick={this.banSeller}>Ban seller</button>
            </div>
            <div style={{ marginTop: 8 }}>
              <button onClick={this.destroy} style={{ background:'#f66', color:'#fff' }}>Destroy</button>
            </div>
          </div>
        )}
        {destroyed && (
          <div style={{ marginTop:12, color:'#c00' }}>
            Contract is in destroy mode: only Claim remains active.
          </div>
        )}
      </div>
    );
  }
}

export default App;
