/** Ecosystem contract ABI fragments synced with the current nanoswap-ecosystem main contract surface. */
export const NANO_MM_VAULT_ABI = [
 "function treasury() view returns (address)", "function nano() view returns (address)", "function wbnb() view returns (address)",
 "function nanoRouter() view returns (address)", "function pancakeRouter() view returns (address)", "function biswapRouter() view returns (address)",
 "function keeperSigner() view returns (address)", "function keepers(address) view returns (bool)", "function licenseManagers(address) view returns (bool)", "function licenseManager() view returns (address)",
 "function strategyLicenseExpiry(address user,address token) view returns (uint64)",
 "function strategies(address user,address token) view returns (uint256 wbnbBalance,uint256 tokenInventory,uint256 costBasisWbnb,uint256 realizedProfit,uint256 purchasedTokenInventory,bool active,uint8 licensedTier)",
 "function setKeeper(address keeper,bool allowed)", "function setKeepers(address[] accounts,bool allowed)", "function setKeeperSigner(address signer)", "function setLicenseManager(address manager,bool allowed)",
 "function setStrategyLicense(address user,address token,uint8 licensedTier)", "function setStrategyLicense(address user,address token,uint8 licensedTier,uint64 expiresAt)",
 "function configureStrategy(address token,bool active)", "function depositStrategy(address token,uint256 wbnbAmount,uint256 tokenAmount)",
 "function withdrawStrategy(address token,uint256 wbnbAmount,uint256 tokenAmount)",
 "function executeStrategyTrade(address user,address token,address router,bool buy,uint256 amountIn,uint256 minOut) returns (uint256)",
 "event StrategyConfigured(address indexed user,address indexed token,uint8 licensedTier,bool active)",
 "event StrategyFunded(address indexed user,address indexed token,uint256 wbnbAmount,uint256 tokenAmount)",
 "event StrategyWithdrawn(address indexed user,address indexed token,uint256 wbnbAmount,uint256 tokenAmount)",
 "event StrategyTrade(address indexed user,address indexed token,address indexed router,bool buy,uint256 amountIn,uint256 amountOut,uint256 realizedProfit)",
 "event KeeperSet(address indexed keeper,bool allowed)", "event KeeperSignerSet(address indexed signer)"
] as const;

export const NANO_ARENA_STAKING_ABI = [
 "function stakeNano(uint256 amount)", "function unstakeNano(uint256 amount)",
 "function placeCandlePrediction(uint256 roundId,bool predictUp) payable",
 "function resolveCandleRound(uint256 roundId,bool resultYes)", "function claimPrediction(uint256 roundId,bool predictedYes)",
 "function startTokenBattle(address tokenA,address tokenB,uint64 duration) returns (uint256)",
 "function recordBattleVolume(uint256 id,address trader,address token,uint256 volume)",
 "function closeBattle(uint256 id)", "function mintNanoPass() payable returns (uint256)",
 "function createBounty(address token,uint256 amount,uint64 deadline) payable returns (uint256)",
 "function setBountyWinner(uint256 id,address winner)", "function claimBounty(uint256 id)"
] as const;
export const NANO_SMART_ORDERS_ABI = [
 "function createTrailingStop(address token,uint256 amount,uint256 stopPriceE18,uint64 expiry,address[] path) returns (uint256)",
 "function executeTrailingStop(uint256 id,uint256 minOut)", "function cancelTrailingStop(uint256 id)",
 "function createCopyVault(address token,uint256 amount) returns (uint256)", "function mirrorTrade(uint256 id,uint256 amountIn,uint256 minOut,address[] path,uint256 deadline)",
 "function withdrawCopyVault(uint256 id)", "function sweepDust(address[] tokens,uint256[] amounts,address outputToken,uint256 minOut)",
 "function gasRefuel(address payable recipient) payable", "function placeConcentratedRangeOrder(address token,uint256 amount,int24 lower,int24 upper,uint64 expiry)",
 "function subscribeAlertTier(uint8 tier,uint256 credits) payable"
] as const;
export const NANO_CREATOR_SUITE_ABI = [
 "function launchBundledToken(string n,string s,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps,address[] wallets,uint256[] buys,uint256 minTokens) payable returns (address token,address curve)",
 "function multiSendAirdrop(address token,address[] recipients,uint256[] amounts) payable",
 "function lockLiquidity(address token,uint256 amount,address beneficiary,uint64 unlockAt) payable returns (uint256)",
 "function unlockLiquidity(uint256 id)", "function burnToBoost(address token,uint256 amount) payable",
 "function renounceTokenOwnership(address token) payable", "function feeInWei(uint256 usdE8) view returns (uint256)",
 "function purchaseBotSourceLicense() payable", "function subscribeMonthlyBot(uint256 months_) payable",
 "function purchaseBotSourceLicenseWithToken(address paymentToken,uint256 amount)", "function subscribeMonthlyBotWithToken(uint256 months_,address paymentToken,uint256 amount)",
 "function hasLifetimeBotLicense(address user) view returns (bool)", "function botSubscriptionExpiry(address user) view returns (uint64)",
 "function isBotSubscriptionActive(address user) view returns (bool)", "function isStrategyLicenseActive(address user) view returns (bool)",
 "function nanoMMVault() view returns (address)", "function setNanoMMVault(address vault)", "function registerBotStrategy(address token)",
 "function recoverToken(address token,address to,uint256 amount)",
 "event BotLifetimeLicensePurchased(address indexed user,uint256 bnbWei)",
 "event BotSubscriptionRenewed(address indexed user,uint256 months,uint64 expiry,uint256 bnbWei)",
 "event BotStrategyLicensed(address indexed user,address indexed token,uint8 licensedTier)"
] as const;

export const NANO_TREASURY_AUTO_SEED_ABI = [
 "function adminProfitWallet() view returns (address)", "function keeperGasReserve() view returns (address)",
 "function migrationController() view returns (address)", "function feeSources(address source) view returns (bool)", "function feeSourceFactories(address factory) view returns (bool)", "function setFeeSource(address source,bool allowed)", "function setFeeSourceFactory(address factory,bool allowed)", "function autoSeedAccumulatorWbnb() view returns (uint256)",
 "function autoSeedUsdE8() view returns (uint256)", "function AUTO_SEED_BATCH_USD_E8() view returns (uint256)",
 "function AUTO_SEED_CAP_USD_E8() view returns (uint256)", "function setMigrationController(address controller)",
 "event AutoSeedFeeAllocated(uint256 feeWbnb,uint256 seedWbnb,uint256 keeperWbnb,uint256 standardWbnb,uint256 accumulatedWbnb)",
 "event AutoSeedExecuted(address indexed recipient,uint256 bnbAmount,uint256 cumulativeUsdE8,uint256 nanoOut)"
] as const;
export const NANO_MIGRATION_SEED_ABI = [
 "function treasurySeedCaller() view returns (address)", "function graduated() view returns (bool)",
 "function buyFor(address recipient,uint256 minNanoOut) payable returns (uint256 nanoOut)",
 "function setTreasurySeedCaller(address caller)", "event TreasurySeedCallerSet(address indexed caller)"
] as const;
