export type NavPage = 'swap' | 'pro-trade' | 'launchpad' | 'pools' | 'treasury' | 'tools' | 'market-making-bot';

export type WalletProviderId = string;

export type GasSpeed = 'standard' | 'fast' | 'turbo';
export type ThemeMode = 'neon' | 'stealth';

export type RankTier = 'Bronze' | 'Silver' | 'Gold' | 'Cyber-Diamond';

export interface ChartTradeMarker {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  priceUsd: number;
  amount: number;
  timestamp: number;
  txHash?: string;
}

export interface PendingTxState {
  status: 'idle' | 'signing' | 'pending' | 'confirmed' | 'failed';
  label: string;
  txHash?: string;
  error?: string;
}

export interface WalletState {
  connected: boolean;
  address: string;
  provider: WalletProviderId | null;
  providerName: string;
  chainId: number;
  freeTokensLaunchedByWallet: number;
  balances: Record<string, number>;
  avgEntryPrices: Record<string, number>;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  referralCode: string;
  referralEarningsUsd: number;
  referralsCount: number;
}

export interface TokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  priceUsd: number;
  change24h: number;
  volume24hUsd: number;
  liquidityUsd: number;
  isNativePool: boolean;
  externalRouter?: string;
  contractAddress: string;
  pairAddress?: string;
  accentColor: string;
  imageUrl?: string;
  isCustom?: boolean;
}

export interface HolderEntry {
  label: string;
  address: string;
  percentage: number;
  isCurve?: boolean;
  isDev?: boolean;
}

export interface SecurityCheck {
  contractVerified: boolean;
  mintDisabled: boolean;
  lpAutoBurn: boolean;
  honeypotSafe: boolean;
}

export interface CreatorReputation {
  badge: string;
  graduatedCount: number;
  devHoldingPct: number;
  verified: boolean;
}

export interface ChatMessage {
  id: string;
  tokenId: string;
  wallet: string;
  text: string;
  sentiment: 'bullish' | 'neutral' | 'bearish';
  reactions: number;
  timestamp: number;
}

export interface LaunchpadToken {
  curveAddress?: string;
  tokenAddress?: string;
  id: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl?: string;
  accentColor: string;
  creator: string;
  creatorReputation: CreatorReputation;
  createdAt: number;
  marketCapUsd: number;
  priceUsd: number;
  priceBnb: number;
  change24h: number;
  volume24hUsd: number;
  holders: number;
  raisedBnb: number;
  targetBnb: number;
  targetCurrency?: 'BNB' | 'USDT';
  progress: number;
  isPromo: boolean;
  promoIndex: number;
  migrated: boolean;
  multiDexSplit: boolean;
  creationMode: 'fast' | 'manual';
  totalSupply?: number;
  decimals?: number;
  buyTaxPct?: number;
  sellTaxPct?: number;
  maxWalletPct?: number;
  roadmapTags?: string[];
  migrationSplit: {
    nanoswap: number;
    pancakeswap: number;
    biswap: number;
  };
  security: SecurityCheck;
  telegram?: string;
  twitter?: string;
  holdersList: HolderEntry[];
  recentTrades: Array<{
    id: string;
    side: 'BUY' | 'SELL' | 'MIGRATE';
    wallet: string;
    bnbAmount: number;
    tokenAmount: number;
    feeBnb: number;
    timestamp: number;
    txHash: string;
    isBot?: boolean;
    isWhale?: boolean;
  }>;
}

export interface LiquidityPool {
  id: string;
  tokenA: string;
  tokenB: string;
  tvlUsd: number;
  volume24hUsd: number;
  feeRate: number;
  apr: number;
  reserveA: number;
  reserveB: number;
  userLpTokens: number;
  totalLpTokens: number;
  isExternalTriDex?: boolean;
  dexDistribution?: {
    nanoswap: number;
    pancakeswap: number;
    biswap: number;
  };
}

export interface BurnedLpRecord {
  id: string;
  symbol: string;
  name: string;
  pair: string;
  burnedPercent: number;
  burnedValueUsd: number;
  burnTxHash: string;
  timestamp: number;
  dexSplit: string;
}

export interface TreasuryPayout {
  id: string;
  totalUsd: number;
  adminProfitUsd: number;
  nanoswapLpUsd: number;
  externalDexLpUsd: number;
  nanoBoughtBack: number;
  timestamp: number;
  txHash: string;
}

export interface ActivityEvent {
  id: string;
  type: 'SWAP' | 'LAUNCH' | 'CURVE_BUY' | 'CURVE_SELL' | 'MIGRATION' | 'ARB' | 'TREASURY' | 'LIQUIDITY' | 'WHALE' | 'LIMIT' | 'DCA';
  summary: string;
  amountText: string;
  wallet: string;
  timestamp: number;
  txHash: string;
  accent: 'cyan' | 'green' | 'violet' | 'amber' | 'crimson';
  isBot?: boolean;
  isWhale?: boolean;
}

export interface SwapHistoryRecord {
  id: string;
  fromSymbol: string;
  toSymbol: string;
  fromAmount: number;
  toAmount: number;
  usdValue: number;
  feeUsd: number;
  routeLabel: string;
  timestamp: number;
  txHash: string;
  status: 'Confirmed';
}

export interface LimitOrder {
  id: string;
  side: 'BUY' | 'SELL';
  fromSymbol: string;
  toSymbol: string;
  amount: number;
  targetPriceUsd: number;
  currentPriceUsd: number;
  status: 'Open' | 'Filled' | 'Cancelled';
  createdAt: number;
}

export interface DcaOrder {
  id: string;
  fromSymbol: string;
  toSymbol: string;
  amountPerInterval: number;
  interval: 'Hourly' | 'Daily' | 'Weekly';
  totalCycles: number;
  completedCycles: number;
  status: 'Active' | 'Paused' | 'Cancelled';
  createdAt: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  kind: 'price' | 'curve';
  condition: 'above' | 'below';
  threshold: number;
  triggered: boolean;
  createdAt: number;
}

export interface PnlCardData {
  symbol: string;
  name: string;
  entryPrice: number;
  currentPrice: number;
  gainPct: number;
  profitUsd: number;
  profitBnb: number;
  imageUrl?: string;
}

export interface ProtocolSettings {
  treasuryThresholdUsd: number;
  promoMaxTokens: number;
  maxFreePerWallet: number;
  dexSwapFeeBps: number;
  stableSwapFeeBps: number;
  silentFlashLoanFeeBps: number;
  curveFeeAfterPromoBps: number;
  tokenCreationFeeUsdAfterPromo: number;
  promoMigrationFeeUsd: number;
  postPromoMigrationFeeUsd: number;
  nanoExternalTaxBps: number;
}

export interface CandlePoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ToastItem {
  id: string;
  title: string;
  description: string;
  variant: 'success' | 'info' | 'warning' | 'error' | 'whale';
  txHash?: string;
}

export interface TriDexPrices {
  nanoswap: number;
  pancakeswap: number;
  biswap: number;
  lastUpdated: number;
}
