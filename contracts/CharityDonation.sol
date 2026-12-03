// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CharityDonation {
    address public owner;
    uint256 public campaignCount;

    struct Campaign {
        uint256 id;
        string title;
        string description;
        uint256 target;
        uint256 collected;
        address payable beneficiary;
        bool active;
    }

    struct Donation {
        address donor;
        uint256 amount;
        uint256 timestamp;
    }

    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => Donation[]) private donations;
    mapping(uint256 => uint256) public withdrawn;

    event CampaignCreated(uint256 indexed campaignId, string title, uint256 target, address beneficiary);
    event DonationReceived(uint256 indexed campaignId, address indexed donor, uint256 amount, uint256 timestamp);
    event FundsWithdrawn(uint256 indexed campaignId, address indexed beneficiary, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function createCampaign(
        string calldata title,
        string calldata description,
        uint256 target,
        address payable beneficiary
    ) external onlyOwner returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(target > 0, "Target must be greater than zero");
        require(beneficiary != address(0), "Invalid beneficiary");

        campaignCount++;
        campaigns[campaignCount] = Campaign(
            campaignCount,
            title,
            description,
            target,
            0,
            beneficiary,
            true
        );

        emit CampaignCreated(campaignCount, title, target, beneficiary);
        return campaignCount;
    }

    function donate(uint256 campaignId) external payable {
        Campaign storage campaign = campaigns[campaignId];
        require(campaign.id != 0, "Campaign not found");
        require(campaign.active, "Campaign inactive");
        require(msg.value > 0, "Donation must be greater than zero");

        campaign.collected += msg.value;
        donations[campaignId].push(Donation(msg.sender, msg.value, block.timestamp));

        emit DonationReceived(campaignId, msg.sender, msg.value, block.timestamp);
    }

    function withdraw(uint256 campaignId, uint256 amount) external {
        Campaign storage campaign = campaigns[campaignId];
        require(campaign.id != 0, "Campaign not found");
        require(msg.sender == campaign.beneficiary, "Only beneficiary");
        require(amount > 0, "Amount must be greater than zero");
        require(amount <= campaign.collected - withdrawn[campaignId], "Insufficient campaign balance");

        (bool success, ) = campaign.beneficiary.call{value: amount}("");
        require(success, "Transfer failed");
        withdrawn[campaignId] += amount;

        emit FundsWithdrawn(campaignId, campaign.beneficiary, amount);
    }

    function getCampaign(uint256 campaignId) external view returns (Campaign memory) {
        return campaigns[campaignId];
    }

    function getDonations(uint256 campaignId) external view returns (Donation[] memory) {
        return donations[campaignId];
    }

    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
