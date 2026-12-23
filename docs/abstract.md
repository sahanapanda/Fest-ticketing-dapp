# Fest Ticketing and Anti-Scalping dApp
**Team:** Adithyan, Ayush, Sahana, Suhas. IIT Hyderabad Blockchain Hackathon, Elan & nVision 2027.

**Problem.** Fest tickets get resold at inflated prices, and a screenshot of a ticket can be passed around.

**Solution.** Each pass is an ERC-721 token. The contract blocks direct transfers, so a ticket moves only through its resale function, which rejects any price above a fixed cap. At the gate, the holder signs a code that expires in 30 seconds. The scanner checks the signature, the current owner and whether the ticket is unused, then marks it used on-chain.

**Built with.** Solidity, OpenZeppelin, Hardhat, React, Vite, Ethers.js, ZXing.

**Limits and next steps.** The contract cannot stop off-chain cash deals or the sharing of a whole wallet. Next: a resale marketplace page and faster gate check-in.
