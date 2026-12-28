/** ABI fragments verified against nanoswap-ecosystem @ ad9e0b85. */
export const NANO_LAUNCHPAD_ABI = [
  "function PROMO_COUNT() view returns (uint256)",
  "function totalCreated() view returns (uint256)",
  "function curveCount() view returns (uint256)",
  "function freeCreated(address) view returns (uint256)",
  "function curveFeeBpsForIndex(uint256 index) pure returns (uint16)",
  "function migrationFeeUsdE8ForIndex(uint256 index) pure returns (uint256)",
  "function minimumDevBuyWei() view returns (uint256)",
  "function minimumPromoDevBuyWei() view returns (uint256)",
  "function createToken(string name_,string symbol_,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps) payable returns (address token,address curve)",
  "function createTokenWithDexSelection(string name_,string symbol_,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps,uint8 selectedDexMask) payable returns (address token,address curve)",
  "function createTokenFor(address creator,string name_,string symbol_,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps) payable returns (address token,address curve)",
  "function pause()",
  "function unpause()",
  "event CurveCreated(address indexed creator,address indexed token,address curve,uint256 index,bool promo)",
  "event DexSelection(address indexed curve,uint8 selectedDexMask)",
  "event TokenLaunched(address indexed creator,address indexed token,address indexed curve,uint256 index,bool promo,string platformUrl)"
] as const;
