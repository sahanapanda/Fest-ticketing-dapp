import { useEffect, useState } from "react";
import { formatEther } from "ethers";
import { QRCodeSVG } from "qrcode.react";
import {
  connect, loadTickets, loadListings, buyTicket, listTicket, buyResale,
  makeQr, CURRENCY, QR_TTL,
} from "./ticket";

const emptyData = { price: null, priceCap: null, tickets: [] };
const shortAddress = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;
const errorText = (error) => error?.reason || error?.shortMessage || error?.info?.error?.message || error?.message || "Something went wrong.";

export default function App() {
  const [wallet, setWallet] = useState(null);
  const [data, setData] = useState(emptyData);
  const [listings, setListings] = useState([]);
  const [qr, setQr] = useState(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [asks, setAsks] = useState({});

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const reset = () => { setWallet(null); setData(emptyData); setListings([]); setQr(null); };
    window.ethereum?.on("accountsChanged", reset);
    window.ethereum?.on("chainChanged", reset);
    return () => {
      clearInterval(timer);
      window.ethereum?.removeListener("accountsChanged", reset);
      window.ethereum?.removeListener("chainChanged", reset);
    };
  }, []);

  async function refresh(target = wallet) {
    if (!target) return;
    const [owned, market] = await Promise.all([loadTickets(target), loadListings(target)]);
    setData(owned);
    setListings(market);
  }

  async function run(label, task) {
    setBusy(label);
    setNotice(null);
    try {
      const result = await task();
      setNotice({ kind: "success", text: typeof result === "string" ? result : "Transaction confirmed." });
      return result;
    } catch (error) {
      setNotice({ kind: "error", text: errorText(error) });
      console.error("[FestPass] action failed", error);
      return null;
    } finally {
      setBusy("");
    }
  }

  const onConnect = () => run("Connecting wallet…", async () => {
    const connected = await connect();
    await refresh(connected);
    setWallet(connected);
    return `Connected ${shortAddress(connected.account)} on Hardhat Local.`;
  });

  const act = (label, task, successMessage) => run(label, async () => {
    await task();
    setQr(null);
    await refresh();
    return successMessage;
  });

  const onShow = (id) => run("Waiting for wallet signature…", async () => {
    setQr(await makeQr(wallet, id));
    return `Entry code ready for ticket #${id}.`;
  });

  const left = qr ? Math.max(0, qr.exp - Math.floor(now / 1000)) : 0;
  const price = data.price === null ? null : formatEther(data.price);
  const cap = data.priceCap === null ? null : formatEther(data.priceCap);

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="FestPass home"><span className="brand-mark">F</span><span>festpass<span className="brand-dot">.</span></span></a>
        <nav aria-label="Main navigation">
          <a href="#tickets">Tickets</a><a href="#resale">Marketplace</a><a href="#my-tickets">My tickets</a><a href="#how-it-works">How it works</a>
        </nav>
        <div className="header-actions">
          <a className="scanner-link" href="/scanner.html"><span className="live-dot" />Gate scanner</a>
          <button className="wallet-button" onClick={wallet ? () => document.getElementById("my-tickets")?.scrollIntoView({ behavior: "smooth" }) : onConnect} disabled={!!busy}>
            {wallet ? <><span className="wallet-indicator" />{shortAddress(wallet.account)}</> : "Connect wallet"}
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" />IIT HYDERABAD · ELAN &amp; NVISION 2027</div>
            <h1>Your next<br />great night,<br /><span>on chain.</span></h1>
            <p className="hero-lede">A festival pass that’s yours. Verified at the gate. Resold fairly, with a hard cap built in.</p>
            <div className="hero-actions"><a className="button button-primary" href="#tickets">Get your pass <span>↗</span></a><a className="button button-secondary" href="#resale">Buy from a friend</a></div>
            <div className="hero-proof"><span className="proof-icon">✓</span>One wallet. One pass. One entry.</div>
          </div>
          <div className="hero-art" aria-label="FestPass digital entry ticket illustration">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="ticket-visual">
              <div className="ticket-topline"><span>ELAN &amp; NVISION</span><span>2027 · IITH</span></div>
              <div className="ticket-stamp">FEST<br />PASS</div>
              <div className="ticket-event">THE<br /><em>FUTURE</em><br />IS LIVE<span className="ticket-star">✳</span></div>
              <div className="ticket-perforation"><span /><span /></div>
              <div className="ticket-bottom"><div><small>ADMIT ONE</small><b>GENERAL ACCESS</b></div><div className="ticket-code" aria-hidden="true">▥<br />▦</div></div>
            </div>
            <span className="art-caption">DIGITAL OWNERSHIP · REAL ENTRY</span>
            <span className="hero-index">01 <i /> 04</span>
          </div>
          <div className="hero-bottom"><span>BUILT FOR THE CROWD, NOT THE SCALPERS</span><span>SCROLL TO EXPLORE ↓</span></div>
        </section>

        <section className="ticker" aria-label="FestPass features"><div>YOUR WALLET, YOUR TICKET <b>✳</b> FAIR RESALE, ALWAYS <b>✳</b> ONE SCAN, ONE ENTRY <b>✳</b> YOUR WALLET, YOUR TICKET <b>✳</b> FAIR RESALE, ALWAYS <b>✳</b> ONE SCAN, ONE ENTRY <b>✳</b></div></section>

        <section className="section ticket-section" id="tickets">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />01 / GET IN</div><h2>Be there<br /><span>when it happens.</span></h2></div><p>Skip the paper. Your pass lives in your wallet as an NFT, ready when you are.</p></div>
          <div className="purchase-card">
            <div className="purchase-main"><div className="purchase-icon">✳</div><div className="eyebrow">ELAN &amp; NVISION · GENERAL ACCESS</div><h3>One pass.<br />The whole festival.</h3><p>Own your entry pass. Show a fresh QR at the gate. Keep it or pass it on fairly.</p><div className="purchase-meta"><span>✦ NFT ticket</span><span>✦ On-chain entry</span><span>✦ Price-capped resale</span></div></div>
            <div className="purchase-side"><span className="side-label">MINT PRICE</span><div className="big-price">{price === null ? "—" : price}<small> {CURRENCY}</small></div><p>{wallet ? "Paid securely with your connected wallet." : "Connect your wallet to view the live contract price."}</p><button className="button button-primary full-button" disabled={!wallet || !!busy || data.price === null} onClick={() => act("Waiting for purchase confirmation…", () => buyTicket(wallet, data.price), "Your ticket was purchased. Find it in My tickets.")}>{busy || (wallet ? "Buy your pass" : "Connect wallet to buy")} <span>↗</span></button><small className="chain-note"><span className="live-dot" />Hardhat Local · Chain 31337</small></div>
          </div>
        </section>

        <section className="section resale-section" id="resale">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />02 / PASS IT ON</div><h2>Good plans<br /><span>are meant to be shared.</span></h2></div><p>Buy from another fan or list your pass. Resale prices stay under the contract’s fixed cap.</p></div>
          <div className="market-layout">
            <div className="market-list"><div className="market-title"><h3>Live listings</h3><span>{wallet ? `${listings.length} ON CHAIN` : "CONNECT TO BROWSE"}</span></div>
              {!wallet && <div className="empty-market"><span>↗</span><p>Connect a wallet to load live listings directly from the contract.</p><button className="text-button" onClick={onConnect} disabled={!!busy}>Connect wallet</button></div>}
              {wallet && listings.length === 0 && <div className="empty-market"><span>✳</span><p>No passes are listed right now. Check back soon, or list your own from My tickets.</p></div>}
              {listings.map((item) => <article className="listing-row" key={item.id}><div className="listing-ticket">FP<span>#{item.id}</span></div><div className="listing-detail"><b>General access</b><span>Seller {shortAddress(item.seller)}</span></div><div className="listing-price"><b>{formatEther(item.price)} {CURRENCY}</b><span>CAP {cap ?? "—"} {CURRENCY}</span></div><button className="small-buy" disabled={!!busy || item.seller.toLowerCase() === wallet?.account.toLowerCase()} onClick={() => act("Waiting for resale confirmation…", () => buyResale(wallet, item.id), `Ticket #${item.id} purchased from resale.`)}>{item.seller.toLowerCase() === wallet?.account.toLowerCase() ? "Your listing" : "Buy pass"}</button></article>)}
            </div>
            <div className="resale-note"><div className="note-symbol">↗</div><div className="eyebrow">BUILT INTO THE CONTRACT</div><h3>Fair price.<br /><span>By design.</span></h3><p>The contract caps the price at <strong>{cap === null ? "the on-chain limit" : `${cap} ${CURRENCY}`}.</strong> Listings and purchases settle on-chain, directly between wallets.</p><a href="#how-it-works">See how resale works <span>↗</span></a></div>
          </div>
        </section>

        <section className="section tickets-section" id="my-tickets">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />03 / YOUR COLLECTION</div><h2>Your pass.<br /><span>Your call.</span></h2></div><div className="section-side-actions"><p>Every ticket is tied to its current wallet owner.</p>{wallet && <button className="refresh-button" disabled={!!busy} onClick={() => run("Refreshing tickets…", async () => { await refresh(); return "Tickets and listings refreshed from chain."; })}>↻ Refresh on-chain data</button>}</div></div>
          {!wallet ? <div className="connect-panel"><div className="connect-glyph">◈</div><div><h3>Your tickets live here.</h3><p>Connect the wallet you used to buy a pass to see your collection and generate an entry code.</p></div><button className="button button-primary" onClick={onConnect} disabled={!!busy}>Connect wallet <span>↗</span></button></div> : data.tickets.length === 0 ? <div className="connect-panel"><div className="connect-glyph">✳</div><div><h3>No passes in this wallet yet.</h3><p>Pick up a general pass or buy one from the live resale listings.</p></div><a className="button button-primary" href="#tickets">Explore tickets <span>↗</span></a></div> : <div className="owned-grid">{data.tickets.map(({ id, used, ask }) => {
            const ticketPrice = asks[id] ?? price ?? "";
            const showing = qr?.tokenId === id;
            return <article key={id} className={`owned-ticket${used ? " is-used" : ""}`}><div className="owned-ticket-head"><span>FESTPASS · GENERAL</span><span>#{id.padStart(3, "0")}</span></div><div className="owned-ticket-body"><div className="owned-ticket-title"><h3>Elan &amp;<br />nVision 2027</h3><span className={`ticket-status ${used ? "status-used" : ask > 0n ? "status-listed" : "status-valid"}`}><i />{used ? "USED" : ask > 0n ? "LISTED" : "VALID"}</span></div>
              {!used && <>{showing && left > 0 && <div className="qr-panel"><QRCodeSVG value={qr.text} size={190} marginSize={2} /><div><span className="live-dot" /> expires in {left}s</div><progress max={QR_TTL} value={left} /></div>}{showing && left === 0 && <p className="expired-message">Entry code expired. Generate a fresh code before arriving at the gate.</p>}<button className="button button-primary full-button" disabled={!!busy} onClick={() => onShow(id)}>{showing && left > 0 ? "Refresh entry code" : "Generate entry code"} <span>↗</span></button>
                <details className="list-controls"><summary>{ask > 0n ? `Listed at ${formatEther(ask)} ${CURRENCY}` : "List this pass for resale"}</summary>{ask > 0n ? <button className="text-button" disabled={!!busy} onClick={() => act("Canceling listing…", () => listTicket(wallet, id, "0"), `Listing for ticket #${id} canceled.`)}>Cancel listing</button> : <><label htmlFor={`ask-${id}`}>Resale price · cap {cap ?? "—"} {CURRENCY}</label><input id={`ask-${id}`} inputMode="decimal" value={ticketPrice} onChange={(event) => setAsks({ ...asks, [id]: event.target.value })} placeholder="0.008"/><button className="text-button" disabled={!!busy || !ticketPrice} onClick={() => act("Listing pass…", () => listTicket(wallet, id, ticketPrice), `Ticket #${id} listed for resale.`)}>Publish on-chain listing ↗</button></>}</details></>}
              {used && <p className="used-message">This pass has been admitted at the gate and cannot be used again.</p>}
            </div><div className="owned-ticket-foot"><span>WALLET OWNERSHIP VERIFIED</span><span>CHAIN 31337</span></div></article>;
          })}</div>}
        </section>

        <section className="section how-section" id="how-it-works"><div className="eyebrow"><span className="eyebrow-line" />04 / CLEAR BY DESIGN</div><div className="how-heading"><h2>Good tech should<br /><span>feel simple.</span></h2><p>From your wallet to the gate, every step is there to make entry clearer and ticket resale fairer.</p></div><div className="how-grid"><article><span>01</span><div className="how-icon">◈</div><h3>Your ticket is an NFT</h3><p>A unique token in your wallet proves ownership. Your pass moves with you, not through an inbox.</p></article><article><span>02</span><div className="how-icon">↗</div><h3>Resale has a ceiling</h3><p>List and buy through the contract. The fixed price cap is enforced on-chain for every resale.</p></article><article><span>03</span><div className="how-icon">⌁</div><h3>Your code expires</h3><p>Sign a QR tied to your ticket and wallet. It expires after 30 seconds to reduce screenshot sharing.</p></article><article><span>04</span><div className="how-icon">✓</div><h3>One scan means one entry</h3><p>The gate verifies ownership and validity, then records use on-chain. Used tickets are rejected.</p></article></div></section>
        <section className="closing-cta"><div><div className="eyebrow"><span className="eyebrow-line" />YOUR NIGHT IS WAITING</div><h2>See you<br /><span>in the crowd.</span></h2></div><a className="button button-dark" href="#tickets">Get your pass <span>↗</span></a><div className="closing-mark">F<span>✳</span></div></section>
      </main>

      <footer className="site-footer"><a className="brand" href="#home"><span className="brand-mark">F</span><span>festpass<span className="brand-dot">.</span></span></a><p>Fair tickets. Real memories. Built on-chain for Elan &amp; nVision 2027.</p><div><a href="#how-it-works">How it works</a><a href="/scanner.html">Gate scanner</a></div><small>HARDHAT LOCAL · IIT HYDERABAD BLOCKCHAIN HACKATHON</small></footer>
      <div className="toast" aria-live="polite" aria-atomic="true">{busy && <p className="toast-pending"><span className="spinner" />{busy}</p>}{notice && !busy && <p className={`toast-${notice.kind}`}>{notice.kind === "success" ? "✓ " : "! "}{notice.text}</p>}</div>
    </>
  );
}
