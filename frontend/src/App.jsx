import { useEffect, useState } from "react";
import { formatEther } from "ethers";
import { QRCodeSVG } from "qrcode.react";
import { connect, loadTickets, buyTicket, listTicket, buyResale, makeQr, CURRENCY, QR_TTL } from "./ticket";

export default function App() {
  const [wallet, setWallet] = useState(null);
  const [data, setData] = useState({ price: null, tickets: [] });
  const [qr, setQr] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  const [asks, setAsks] = useState({});
  const [resaleId, setResaleId] = useState("");

  useEffect(() => {
    const reload = () => window.location.reload();
    window.ethereum?.on("accountsChanged", reload);
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => {
      clearInterval(timer);
      window.ethereum?.removeListener("accountsChanged", reload);
    };
  }, []);

  async function run(label, task) {
    setBusy(label);
    setError("");
    try { await task(); }
    catch (e) { setError(e.reason || e.shortMessage || e.message); }
    finally { setBusy(""); }
  }

  const onConnect = () => run("Connecting…", async () => {
    const w = await connect();
    setData(await loadTickets(w));
    setWallet(w);
  });
  const act = (label, task) => run(label, async () => {
    await task();
    setQr(null);
    setData(await loadTickets(wallet));
  });
  const onShow = (id) => run("Waiting for your signature…", async () => setQr(await makeQr(wallet, id)));

  const left = qr ? Math.max(0, qr.exp - Math.floor(now / 1000)) : 0;

  const price = data.price === null ? "" : formatEther(data.price);

  return (
    <>
      <header>
        <b>Fest Pass</b>
        {wallet && <span>{wallet.account.slice(0, 6)}…{wallet.account.slice(-4)}</span>}
      </header>
      <main>
        {!wallet ? (
          <>
            <div className="hero">
              <h1>A fest pass with a fixed resale limit</h1>
              <p>Your Elan &amp; nVision 2027 ticket stays in your own wallet, and the contract caps what it can be resold for.</p>
              <button onClick={onConnect} disabled={!!busy}>Connect wallet</button>
            </div>
            <ol className="steps">
              <li><b>Buy your pass</b>Pay once with MetaMask.</li>
              <li><b>Show a fresh code</b>It expires in {QR_TTL} seconds.</li>
              <li><b>Walk in</b>The gate admits each pass once.</li>
            </ol>
          </>
        ) : (
          <div className="columns">
            <div>
              <h2>My tickets</h2>
              {data.tickets.length === 0 && <p className="panel">No tickets yet. Buy a pass to get your entry code.</p>}
              {data.tickets.map(({ id, used, ask }) => {
                const ticketPrice = asks[id] ?? price;
                const showing = qr?.tokenId === id;
                return (
                  <section key={id} className={used ? "stub used" : "stub"}>
                    <div className="top">
                      <h3>Ticket #{id}</h3>
                      <span>{used ? "Used" : ask > 0n ? "On resale" : "Valid"}</span>
                    </div>
                    <div className="bottom">
                      {used ? <p>This pass has been used at the gate.</p> : (
                        <>
                          {showing && left > 0 && (
                            <div className="code">
                              <QRCodeSVG value={qr.text} size={240} marginSize={2} />
                              <progress max={QR_TTL} value={left} />
                              <p role="timer">Expires in {left}s</p>
                            </div>
                          )}
                          {showing && left === 0 && <p>That code expired. Show a new one.</p>}
                          <button onClick={() => onShow(id)} disabled={!!busy}>Show entry code</button>
                          {ask > 0n ? (
                            <>
                              <p>Listed at {formatEther(ask)} {CURRENCY}. Give the buyer ticket number {id}.</p>
                              <button className="plain" disabled={!!busy} onClick={() => act("Cancelling…", () => listTicket(wallet, id, "0"))}>Cancel listing</button>
                            </>
                          ) : (
                            <details>
                              <summary>Sell this ticket</summary>
                              <label>Price in {CURRENCY}
                                <input inputMode="decimal" value={ticketPrice} onChange={(e) => setAsks({ ...asks, [id]: e.target.value })} />
                              </label>
                              <button disabled={!!busy} onClick={() => act("Listing…", () => listTicket(wallet, id, ticketPrice))}>List for resale</button>
                            </details>
                          )}
                        </>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
            <aside>
              <section className="panel">
                <h2>General pass</h2>
                <p className="price">{price} {CURRENCY}</p>
                <button disabled={!!busy} onClick={() => act("Buying…", () => buyTicket(wallet, data.price))}>Buy ticket</button>
              </section>
              <section className="panel">
                <h2>Buy from a friend</h2>
                <label>Ticket number
                  <input inputMode="numeric" value={resaleId} onChange={(e) => setResaleId(e.target.value)} />
                </label>
                <button disabled={!!busy || !/^\d+$/.test(resaleId)} onClick={() => act("Buying…", () => buyResale(wallet, resaleId))}>Buy this ticket</button>
              </section>
              <button className="plain" disabled={!!busy} onClick={() => act("Refreshing…", async () => {})}>Refresh tickets</button>
            </aside>
          </div>
        )}
        <div className="toast" aria-live="polite">
          {busy && <p>{busy}</p>}
          {error && <p className="error">{error}</p>}
        </div>
      </main>
      <footer>Hackathon prototype on a test network.</footer>
    </>
  );
}
