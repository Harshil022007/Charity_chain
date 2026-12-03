import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ethers } from 'ethers';
import { CONTRACT_ABI, CONTRACT_ADDRESS } from './contract';
import './style.css';

const API = 'http://localhost:5000/api';

const campaignImages = [
  'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=900&q=80'
];

function App() {
  const [account, setAccount] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [amounts, setAmounts] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [donations, setDonations] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [busy, setBusy] = useState(false);

  const walletShort = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : 'Connect Wallet';

  function notify(text, type = 'info') {
    setMessage(text);
    setMessageType(type);
  }

  async function connectWallet() {
    if (!window.ethereum) return notify('Please install MetaMask to connect your wallet.', 'error');
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      setAccount(accounts[0]);
      notify('Wallet connected successfully.', 'success');
    } catch (err) {
      notify(err.shortMessage || err.message, 'error');
    }
  }

  async function loadBlockchainCampaigns() {
    if (!window.ethereum || CONTRACT_ADDRESS.includes('PASTE_')) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
      const count = Number(await contract.campaignCount());
      const list = [];
      for (let i = 1; i <= count; i++) {
        const c = await contract.getCampaign(i);
        list.push({
          id: Number(c.id), title: c.title, description: c.description,
          target: ethers.formatEther(c.target), collected: ethers.formatEther(c.collected),
          beneficiary: c.beneficiary, active: c.active
        });
      }
      setCampaigns(list);
    } catch (err) {
      notify('Could not load blockchain campaigns. Check your network and contract address.', 'error');
    }
  }

  async function donate(campaignId, backendCampaignId) {
    try {
      if (!window.ethereum) return notify('Please install MetaMask first.', 'error');
      const amount = amounts[campaignId];
      if (!amount || Number(amount) <= 0) return notify('Enter a donation amount greater than 0.', 'error');
      setBusy(true);
      setSelectedCampaign(null);
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      notify('Confirm the transaction in MetaMask...');
      const tx = await contract.donate(campaignId, { value: ethers.parseEther(amount) });
      notify('Transaction submitted. Waiting for blockchain confirmation...');
      const receipt = await tx.wait();

      await fetch(`${API}/donations`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign_id: backendCampaignId || campaignId, donor_wallet: account,
          amount_eth: amount, tx_hash: receipt.hash })
      });
      notify(`Donation successful. Transaction ${receipt.hash.slice(0, 12)}...`, 'success');
      setAmounts({ ...amounts, [campaignId]: '' });
      await loadBlockchainCampaigns();
      await loadDonations();
    } catch (err) {
      notify(err.shortMessage || err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function loadDonations() {
    try {
      const res = await fetch(`${API}/donations`);
      if (res.ok) setDonations(await res.json());
    } catch {}
  }

  useEffect(() => { loadBlockchainCampaigns(); loadDonations(); }, []);

  const totalRaised = useMemo(() => campaigns.reduce((sum, c) => sum + Number(c.collected || 0), 0), [campaigns]);
  const totalTarget = useMemo(() => campaigns.reduce((sum, c) => sum + Number(c.target || 0), 0), [campaigns]);

  return <div className="app">
    <header className="topbar">
      <div className="brand"><span className="brandMark">♥</span><div><strong>CharityChain</strong><small>Transparent giving, powered by blockchain</small></div></div>
      <nav><a href="#home">Home</a><a href="#campaigns">Campaigns</a><a href="#ledger">Donations</a><a href="#about">About</a></nav>
      <button className="walletBtn" onClick={connectWallet}><span>◈</span>{walletShort}</button>
    </header>

    {message && <div className={`toast ${messageType}`}><span>{messageType === 'success' ? '✓' : messageType === 'error' ? '!' : 'i'}</span>{message}<button onClick={() => setMessage('')}>×</button></div>}

    <main>
      <section className="hero" id="home">
        <div className="heroCopy">
          <div className="eyebrow">BLOCKCHAIN-VERIFIED CHARITY</div>
          <h1>Make a difference<br/>with <span>blockchain.</span></h1>
          <p>Support transparent and accountable charity campaigns. Every donation is recorded on-chain so anyone can verify where it went.</p>
          <div className="heroActions"><a className="primary" href="#campaigns">Explore campaigns →</a><button className="secondary" onClick={connectWallet}>Connect MetaMask</button></div>
          <div className="trust"><span>✓ On-chain records</span><span>✓ Transparent ledger</span><span>✓ Wallet secured</span></div>
        </div>
        <div className="heroCard"><div className="orb">♥</div><div className="heroStat"><strong>{campaigns.length || '—'}</strong><span>active campaigns</span></div><div className="heroStat"><strong>{totalRaised ? totalRaised.toFixed(2) : '—'} ETH</strong><span>raised on-chain</span></div></div>
      </section>

      <section className="section" id="campaigns">
        <div className="sectionHead"><div><div className="eyebrow">MAKE AN IMPACT</div><h2>Active campaigns</h2><p>Choose a cause and donate directly through your MetaMask wallet.</p></div><span className="live"><i/> Live on blockchain</span></div>
        {campaigns.length === 0 ? <div className="emptyState"><div className="emptyIcon">◈</div><h3>No campaigns deployed yet</h3><p>Deploy the CharityDonation contract and create a campaign to see live blockchain campaigns here.</p><code>{CONTRACT_ADDRESS.includes('PASTE_') ? 'Set CONTRACT_ADDRESS in frontend/src/contract.js' : 'Connect MetaMask to the configured network'}</code></div> :
          <div className="campaignGrid">{campaigns.map((c, i) => {
            const target = Number(c.target) || 0; const collected = Number(c.collected) || 0; const pct = target ? Math.min(100, Math.round(collected / target * 100)) : 0;
            return <article className="campaign" key={c.id}>
              <div className="campaignImage" style={{ backgroundImage: `url(${campaignImages[i % campaignImages.length]})` }}><span>{c.active ? 'ACTIVE' : 'CLOSED'}</span></div>
              <div className="campaignBody"><h3>{c.title}</h3><p>{c.description}</p><div className="progressMeta"><strong>{collected} ETH</strong><span>of {target} ETH</span><b>{pct}%</b></div><div className="progress"><i style={{width: `${pct}%`}}/></div><button className="donateBtn" onClick={() => setSelectedCampaign(c)}>Donate now <span>→</span></button></div>
            </article>
          })}</div>}
      </section>

      <section className="stats"><div><strong>{campaigns.length}</strong><span>Campaigns</span></div><div><strong>{totalRaised ? totalRaised.toFixed(2) : '0.00'} ETH</strong><span>Total raised</span></div><div><strong>{donations.length}</strong><span>Recorded donations</span></div><div><strong>100%</strong><span>On-chain visibility</span></div></section>

      <section className="section ledgerSection" id="ledger"><div className="sectionHead"><div><div className="eyebrow">PUBLIC RECORD</div><h2>Donation ledger</h2><p>Every confirmed donation is listed with its blockchain transaction.</p></div></div><div className="tableWrap"><table><thead><tr><th>Campaign</th><th>Donor wallet</th><th>Amount</th><th>Transaction</th></tr></thead><tbody>{donations.length ? donations.map(d => <tr key={d.id}><td><strong>{d.campaign_title}</strong></td><td><span className="mono">{d.donor_wallet.slice(0,8)}...{d.donor_wallet.slice(-4)}</span></td><td><strong>{d.amount_eth} ETH</strong></td><td><span className="tx">{d.tx_hash.slice(0,12)}...</span></td></tr>) : <tr><td colSpan="4" className="emptyRow">No donations recorded yet.</td></tr>}</tbody></table></div></section>

      <section className="about" id="about"><div><div className="eyebrow">WHY CHARITYCHAIN</div><h2>Give with confidence.</h2><p>The application combines a simple web interface with Ethereum-compatible smart contracts. Donations are signed by your wallet and recorded as verifiable transactions.</p></div><div className="featureList"><span>◈ <b>Blockchain verified</b><small>Transaction hashes provide a public proof of payment.</small></span><span>⌁ <b>Wallet-first</b><small>MetaMask signs transactions directly from your account.</small></span><span>▣ <b>Transparent ledger</b><small>Donation metadata is synchronized with the backend.</small></span></div></section>
    </main>

    <footer>CharityChain <span>•</span> Blockchain donation demo</footer>

    {selectedCampaign && <div className="modalBackdrop" onClick={() => setSelectedCampaign(null)}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setSelectedCampaign(null)}>×</button><div className="modalIcon">♥</div><div className="eyebrow">MAKE A DONATION</div><h2>{selectedCampaign.title}</h2><p>{selectedCampaign.description}</p><label>Donation amount <span>ETH</span></label><input autoFocus type="number" min="0" step="0.001" placeholder="0.10" value={amounts[selectedCampaign.id] || ''} onChange={e => setAmounts({...amounts, [selectedCampaign.id]: e.target.value})}/><button className="modalDonate" disabled={busy} onClick={() => donate(selectedCampaign.id, selectedCampaign.id)}>{busy ? 'Processing...' : 'Donate with MetaMask →'}</button><small>Your donation will be signed by your wallet and recorded on the blockchain.</small></div></div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
