import { BrowserQRCodeReader } from "@zxing/browser";
import { connect, readQr } from "./ticket";
import "./index.css";

const $ = (id) => document.getElementById(id);
let gate, locked = false;
const show = (text, kind = "") => Object.assign($("result"), { textContent: text, className: kind });
const reason = (e) => e.reason || e.shortMessage || e.message;

async function check(text) {
  show("Checking…");
  const { tokenId, signer } = readQr(text);
  if ((await gate.contract.ownerOf(tokenId)) !== signer) throw new Error("This wallet does not own the ticket.");
  if (!(await gate.contract.verifyTicket(tokenId))) throw new Error(`Ticket #${tokenId} was already used.`);
  show("Confirm in the gate wallet…");
  await (await gate.contract.markUsed(tokenId)).wait();
  show(`Entry allowed. Ticket #${tokenId}`, "ok");
}

$("start").onclick = async () => {
  $("start").hidden = true;
  try {
    gate = await connect();
    if ((await gate.contract.owner()) !== gate.account) throw new Error("Switch MetaMask to the deployer wallet, then try again.");
    await new BrowserQRCodeReader().decodeFromConstraints(
      { video: { facingMode: "environment" } }, $("video"),
      async (result) => {
        if (!result || locked) return;
        locked = true;
        try { await check(result.getText()); }
        catch (e) { show(`Entry refused. ${reason(e)}`, "error"); }
        finally {
          // Keep the current result visible, but release the scanner after a
          // short pause so invalid/expired/used codes cannot wedge the camera.
          window.setTimeout(() => { locked = false; }, 1200);
          $("next").hidden = false;
        }
      });
  } catch (e) { $("start").hidden = false; show(reason(e), "error"); }
};
$("next").onclick = () => { locked = false; $("next").hidden = true; show(""); };
