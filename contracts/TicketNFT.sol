// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract TicketNFT is ERC721Enumerable, Ownable {
    // Price cap: tickets cannot be minted/sold above this price
    uint256 public constant PRICE_CAP = 0.01 ether;
    // Mint price per ticket
    uint256 public constant MINT_PRICE = 0.01 ether;

    // Tracks whether a ticket has been scanned/used at the gate
    mapping(uint256 => bool) public used;

    // Counter for unique token IDs
    uint256 private _nextTokenId;

    // Events
    event TicketMinted(uint256 indexed tokenId, address indexed to, uint256 price);
    event TicketVerified(uint256 indexed tokenId, address indexed scanner);
    event TicketUsed(uint256 indexed tokenId);

    constructor() ERC721("FestTicket", "FTK") Ownable(msg.sender) {
        _nextTokenId = 0;
    }

    // Mint a new ticket. Caller must send at least MINT_PRICE MATIC.
    function mint(address to) external payable {
        require(msg.value >= MINT_PRICE, "Insufficient payment");
        require(msg.value <= PRICE_CAP, "Price exceeds the cap");

        _nextTokenId++;
        uint256 tokenId = _nextTokenId;
        _safeMint(to, tokenId);

        emit TicketMinted(tokenId, to, msg.value);
    }

    // Verify if a ticket is valid (exists and not yet used).
    // Token exists if ownerOf succeeds; reverts if it does not.
    function verifyTicket(uint256 tokenId) external view returns (bool valid) {
        require(_doesNotExist(tokenId) == false, "Token does not exist");
        return !used[tokenId];
    }

    // Mark a ticket as used after successful gate scan
    function markUsed(uint256 tokenId) external onlyOwner {
        require(_doesNotExist(tokenId) == false, "Token does not exist");
        require(!used[tokenId], "Ticket already used");
        used[tokenId] = true;

        emit TicketUsed(tokenId);
        emit TicketVerified(tokenId, msg.sender);
    }

    // Resale: only through the contract, never above PRICE_CAP
    mapping(uint256 => uint256) public listing;
    bool private reselling;

    function list(uint256 tokenId, uint256 ask) external {
        require(ownerOf(tokenId) == msg.sender, "Not your ticket");
        require(!used[tokenId], "Ticket already used");
        require(ask <= PRICE_CAP, "Price exceeds the cap");
        listing[tokenId] = ask; // 0 cancels
    }

    function buyResale(uint256 tokenId) external payable {
        uint256 ask = listing[tokenId];
        require(ask > 0 && msg.value == ask, "Wrong price");
        require(!used[tokenId], "Ticket already used");
        address seller = ownerOf(tokenId);
        delete listing[tokenId];
        reselling = true;
        _transfer(seller, msg.sender, tokenId);
        reselling = false;
        (bool ok, ) = seller.call{value: msg.value}("");
        require(ok, "Payment failed");
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        require(_ownerOf(tokenId) == address(0) || reselling, "Resell through the contract");
        return super._update(to, tokenId, auth);
    }

    // Allow owner to withdraw collected MATIC
    function withdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    // Helper: returns true if the token does not exist (ownerOf reverts)
    function _doesNotExist(uint256 tokenId) internal view returns (bool) {
        try this.ownerOf(tokenId) {
            return false;
        } catch {
            return true;
        }
    }
}
