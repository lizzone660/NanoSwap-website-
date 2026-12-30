/** Ecosystem contract ABI fragments synced with the current nanoswap-ecosystem main contract surface. */
export const NANO_MM_VAULT_ABI = [
 "function treasury() view returns (address)", "function nano() view returns (address)",
 "function keeperSigner() view returns (address)", "function keepers(address) view returns (bool)",
 "function keeperNonces(address) view returns (uint256)",
 "function tokenWbnbReserves(address) view returns (uint256)", "function tokenAssetReserves(address) view returns (uint256)",
 "function totalAllocatedWbnb() view returns (uint256)",
 "function allocateTokenReserve(address token,uint256 wbnbAmount)",
 "function executeTokenHeartbeatOrArbitrage(address token,address buyRouter,address sellRouter,uint256 wbnbIn,uint256 minProfitOut) returns (uint256)", "function nanoRouter() view returns (address)",
 "function pancakeRouter() view returns (address)", "function biswapRouter() view returns (address)",
 "function executeSignedRebalance(address k,address r,address ti,address to,uint256 a,uint256 m,uint256 d,uint256 nonce,bytes sig) returns (uint256)",
 "function executeSignedTriDexArbitrage(address k,address tokenA,address tokenB,uint256 amountIn,uint256 minProfit,uint256 deadline,uint256 nonce,bytes sig) returns (uint256)",
 "event KeeperSet(address indexed keeper,bool allowed)", "event KeeperSignerSet(address indexed signer)",
 "event TokenReserveAllocated(address indexed token,uint256 wbnbAmount,uint256 totalTokenReserve)",
 "event TokenHeartbeatOrArbitrage(address indexed keeper,address indexed token,address indexed buyRouter,address sellRouter,uint256 wbnbIn,uint256 assetOut,uint256 wbnbOut,uint256 profit,uint256 remainingWbnbReserve,uint256 remainingAssetReserve)",
 "event TriDexArbitrageExecuted(address indexed keeper,address indexed buyRouter,address indexed sellRouter,address tokenA,address tokenB,uint256 amountIn,uint256 amountOut,uint256 profit)"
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
 "function createTokenFor(address creator,string name_,string symbol_,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps) payable returns (address token,address curve)",
 "function launchBundledToken(string n,string s,uint256 supply,uint16 buyTax,uint16 sellTax,uint16 maxWalletBps,address[] wallets,uint256[] buys,uint256 minTokens) payable returns (address token,address curve)",
 "function multiSendAirdrop(address token,address[] recipients,uint256[] amounts) payable",
 "function lockLiquidity(address token,uint256 amount,address beneficiary,uint64 unlockAt) payable returns (uint256)",
 "function unlockLiquidity(uint256 id)", "function burnToBoost(address token,uint256 amount) payable",
 "function renounceTokenOwnership(address token) payable", "function purchaseBotSourceLicense() payable",
 "function subscribeMonthlyBot(uint256 months_) payable", "function isBotSubscriptionActive(address user) view returns (bool)",
 "function purchaseBotSourceLicense() payable", "function subscribeMonthlyBot(uint256 months_) payable",
 "function recoverToken(address token,address to,uint256 amount)"
] as const;
