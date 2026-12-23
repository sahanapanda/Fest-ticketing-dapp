const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TicketNFT", function () {
  let ticketNFT;
  let owner;
  let buyer;
  let scanner;

  beforeEach(async function () {
    [owner, buyer, scanner] = await ethers.getSigners();
    const TicketNFT = await ethers.getContractFactory("TicketNFT");
    ticketNFT = await TicketNFT.deploy();
    await ticketNFT.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await ticketNFT.name()).to.equal("FestTicket");
      expect(await ticketNFT.symbol()).to.equal("FTK");
    });

    it("Should set the price cap correctly", async function () {
      expect(await ticketNFT.PRICE_CAP()).to.equal(ethers.parseEther("0.01"));
    });
  });

  describe("Minting", function () {
    it("Should mint a ticket when correct MATIC is sent", async function () {
      const contractBalanceBefore = await ethers.provider.getBalance(
        await ticketNFT.getAddress()
      );
      const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);

      const tx = await ticketNFT.connect(buyer).mint(buyer.address, {
        value: ethers.parseEther("0.01"),
      });
      const receipt = await tx.wait();

      const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
      const contractBalanceAfter = await ethers.provider.getBalance(
        await ticketNFT.getAddress()
      );

      // Buyer should have paid the price (minus gas)
      const pricePaid = buyerBalanceBefore - buyerBalanceAfter + (receipt.gasUsed * receipt.gasPrice);
      expect(pricePaid).to.be.greaterThanOrEqual(ethers.parseEther("0.01"));

      // Buyer should own 1 ticket
      expect(await ticketNFT.balanceOf(buyer.address)).to.equal(1);

      // Contract should have received the 0.01 MATIC
      expect(contractBalanceAfter - contractBalanceBefore).to.equal(ethers.parseEther("0.01"));
    });

    it("Should reject minting with insufficient payment", async function () {
      await expect(
        ticketNFT.connect(buyer).mint(buyer.address, { value: ethers.parseEther("0.005") })
      ).to.be.revertedWith("Insufficient payment");
    });

    it("Should reject minting above the price cap", async function () {
      await expect(
        ticketNFT.connect(buyer).mint(buyer.address, { value: ethers.parseEther("0.02") })
      ).to.be.revertedWith("Price exceeds the cap");
    });
  });

  describe("Ticket usage", function () {
    beforeEach(async function () {
      await ticketNFT.connect(buyer).mint(buyer.address, {
        value: ethers.parseEther("0.01"),
      });
    });

    it("Should return true for verifyTicket before use", async function () {
      expect(await ticketNFT.verifyTicket(1)).to.equal(true);
    });

    it("Should mark a ticket as used", async function () {
      await ticketNFT.connect(owner).markUsed(1);
      expect(await ticketNFT.used(1)).to.equal(true);
    });

    it("Should return false for verifyTicket after use", async function () {
      await ticketNFT.connect(owner).markUsed(1);
      expect(await ticketNFT.verifyTicket(1)).to.equal(false);
    });

    it("Should reject marking an already-used ticket", async function () {
      await ticketNFT.connect(owner).markUsed(1);
      await expect(
        ticketNFT.connect(owner).markUsed(1)
      ).to.be.revertedWith("Ticket already used");
    });

    it("Should reject verifyTicket for non-existent token", async function () {
      await expect(
        ticketNFT.verifyTicket(999)
      ).to.be.revertedWith("Token does not exist");
    });
  });

  describe("Withdrawal", function () {
    it("Should allow owner to withdraw MATIC", async function () {
      await ticketNFT.connect(buyer).mint(buyer.address, {
        value: ethers.parseEther("0.01"),
      });
      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
      await ticketNFT.connect(owner).withdraw();
      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerBalanceAfter).to.be.greaterThan(ownerBalanceBefore);
    });

    it("Should reject non-owner withdrawal", async function () {
      await expect(
        ticketNFT.connect(scanner).withdraw()
      ).to.be.revertedWithCustomError(ticketNFT, "OwnableUnauthorizedAccount");
    });
  });

  describe("Anti-scalping", function () {
    beforeEach(async function () {
      await ticketNFT.connect(buyer).mint(buyer.address, { value: ethers.parseEther("0.01") });
    });
    it("Should block direct transfers and over-cap listings", async function () {
      await expect(ticketNFT.connect(buyer).transferFrom(buyer.address, scanner.address, 1)).to.be.revertedWith("Resell through the contract");
      await expect(ticketNFT.connect(buyer).list(1, ethers.parseEther("0.02"))).to.be.revertedWith("Price exceeds the cap");
    });
    it("Should allow resale at the cap", async function () {
      await ticketNFT.connect(buyer).list(1, ethers.parseEther("0.01"));
      await ticketNFT.connect(scanner).buyResale(1, { value: ethers.parseEther("0.01") });
      expect(await ticketNFT.tokenOfOwnerByIndex(scanner.address, 0)).to.equal(1);
    });
    it("Should cancel a listing when the owner lists at zero", async function () {
      await ticketNFT.connect(buyer).list(1, ethers.parseEther("0.008"));
      await ticketNFT.connect(buyer).list(1, 0);
      expect(await ticketNFT.listing(1)).to.equal(0);
      await expect(ticketNFT.connect(scanner).buyResale(1, { value: ethers.parseEther("0.008") }))
        .to.be.revertedWith("Wrong price");
    });
    it("Should pay the seller and transfer the ticket on resale", async function () {
      const ask = ethers.parseEther("0.008");
      await ticketNFT.connect(buyer).list(1, ask);
      const before = await ethers.provider.getBalance(buyer.address);
      await ticketNFT.connect(scanner).buyResale(1, { value: ask });
      const after = await ethers.provider.getBalance(buyer.address);
      expect(after - before).to.equal(ask);
      expect(await ticketNFT.ownerOf(1)).to.equal(scanner.address);
      expect(await ticketNFT.listing(1)).to.equal(0);
    });
    it("Should reject incorrect resale payment and preserve the listing", async function () {
      const ask = ethers.parseEther("0.008");
      await ticketNFT.connect(buyer).list(1, ask);
      await expect(ticketNFT.connect(scanner).buyResale(1, { value: ethers.parseEther("0.007") }))
        .to.be.revertedWith("Wrong price");
      expect(await ticketNFT.listing(1)).to.equal(ask);
      expect(await ticketNFT.ownerOf(1)).to.equal(buyer.address);
    });
    it("Should reject buying an already-used ticket", async function () {
      await ticketNFT.connect(buyer).list(1, ethers.parseEther("0.008"));
      await ticketNFT.connect(owner).markUsed(1);
      await expect(ticketNFT.connect(scanner).buyResale(1, { value: ethers.parseEther("0.008") }))
        .to.be.revertedWith("Ticket already used");
    });
    it("Should block safeTransferFrom as well as transferFrom", async function () {
      await expect(ticketNFT.connect(buyer)["safeTransferFrom(address,address,uint256)"](buyer.address, scanner.address, 1))
        .to.be.revertedWith("Resell through the contract");
    });
    it("Should only let the owner mark tickets used", async function () {
      await expect(ticketNFT.connect(scanner).markUsed(1)).to.be.revertedWithCustomError(ticketNFT, "OwnableUnauthorizedAccount");
    });
  });
});
