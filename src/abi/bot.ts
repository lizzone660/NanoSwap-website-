/** Bot licensing and isolated customer strategy ABIs. */
export const NANO_CREATOR_SUITE_BOT_ABI = [
 "function feeInWei(uint256 usdE8) view returns (uint256)",
 "function purchaseBotSourceLicense() payable",
 "function subscribeMonthlyBot(uint256 months_) payable",
 "function purchaseBotSourceLicenseWithToken(address paymentToken,uint256 amount)",
 "function subscribeMonthlyBotWithToken(uint256 months_,address paymentToken,uint256 amount)",
 "function hasLifetimeBotLicense(address user) view returns (bool)",
 "function botSubscriptionExpiry(address user) view returns (uint64)",
 "function isBotSubscriptionActive(address user) view returns (bool)",
 "function registerBotStrategy(address token)",
 "function nanoMMVault() view returns (address)",
 "event BotLifetimeLicensePurchased(address indexed user,uint256 bnbWei)",
 "event BotSubscriptionRenewed(address indexed user,uint256 months,uint64 expiry,uint256 bnbWei)",
 "event BotStrategyLicensed(address indexed user,address indexed token,uint8 licensedTier)"
] as const;
export const NANO_MM_VAULT_BOT_ABI = [
 "function strategies(address user,address token) view returns (uint256 wbnbBalance,uint256 tokenInventory,uint256 costBasisWbnb,uint256 realizedProfit,uint256 purchasedTokenInventory,bool active,uint8 licensedTier)",
 "function configureStrategy(address token,bool active)",
 "function depositStrategy(address token,uint256 wbnbAmount,uint256 tokenAmount)",
 "function withdrawStrategy(address token,uint256 wbnbAmount,uint256 tokenAmount)",
 "event StrategyConfigured(address indexed user,address indexed token,uint8 licensedTier,bool active)",
 "event StrategyFunded(address indexed user,address indexed token,uint256 wbnbAmount,uint256 tokenAmount)",
 "event StrategyWithdrawn(address indexed user,address indexed token,uint256 wbnbAmount,uint256 tokenAmount)",
 "event StrategyTrade(address indexed user,address indexed token,address indexed router,bool buy,uint256 amountIn,uint256 amountOut,uint256 realizedProfit)"
] as const;
export const BOT_ERC20_ABI = [
 "function name() view returns (string)", "function symbol() view returns (string)",
 "function decimals() view returns (uint8)", "function balanceOf(address owner) view returns (uint256)",
 "function allowance(address owner,address spender) view returns (uint256)", "function approve(address spender,uint256 amount) returns (bool)"
] as const;
export const WBNB_WRAPPER_ABI = [
 "function deposit() payable", "function withdraw(uint256 amount)",
 "function balanceOf(address owner) view returns (uint256)", "function approve(address spender,uint256 amount) returns (bool)"
] as const;
