// Replace these values after deploying CharityDonation.sol.
export const CONTRACT_ADDRESS = 'PASTE_DEPLOYED_CONTRACT_ADDRESS_HERE';

export const CONTRACT_ABI = [
  'function campaignCount() view returns (uint256)',
  'function getCampaign(uint256) view returns (uint256 id,string title,string description,uint256 target,uint256 collected,address beneficiary,bool active)',
  'function donate(uint256 campaignId) payable',
  'function getDonations(uint256 campaignId) view returns (tuple(address donor,uint256 amount,uint256 timestamp)[])'
];
