/** ABI fragments verified against nanoswap-ecosystem @ ad9e0b85. */
export const NANO_LAUNCHPAD_ABI = [
  "function PROMO_COUNT() view returns (uint256)",
  "function totalCreated() view returns (uint256)",
  "function curveCount() view returns (uint256)",
  "function tokenDeployer() view returns (address)",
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

/** NanoCurveToken fee and DEX-pair registry ABI; synced to NanoBondingCurve.sol. */
export const NANO_CURVE_TOKEN_ABI = [
  "function protocolTaxBps() view returns (uint16)",
  "function buyTaxBps() view returns (uint16)",
  "function sellTaxBps() view returns (uint16)",
  "function activeDexPairCount() view returns (uint8)",
  "function primaryDexPair() view returns (address)",
  "function registeredWbnb() view returns (address)",
  "function isDexPair(address pair) view returns (bool)",
  "function setTaxExempt(address account,bool exempt)",
  "function setWalletExempt(address account,bool exempt)",
  "event DexPairRegistered(address indexed pair,address indexed wbnb,uint8 indexed dexIndex,bool primary)",
  "event TradingTaxCollected(address indexed pair,address indexed trader,uint256 protocolTax,uint256 creatorTax,address treasuryRecipient,address creatorRecipient)"
] as const;
