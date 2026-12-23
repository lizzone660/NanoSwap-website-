import {
  ActivityEvent,
  BurnedLpRecord,
  ChatMessage,
  DcaOrder,
  LaunchpadToken,
  LimitOrder,
  LiquidityPool,
  ProtocolSettings,
  TokenInfo,
  TreasuryPayout,
} from '../types/nanoswap';
import { OFFICIAL_BSC_TOKENS, ZERO_ADDRESS } from '../config/web3Config';

export const TOKEN_ART = {
  cyberShiba: '/src/assets/images/token_cyber_shiba_1798018519604.jpg',
  quantumPepe: '/src/assets/images/token_quantum_pepe_1798018520729.jpg',
  astroCat: '/src/assets/images/token_astro_cat_1798018519331.jpg',
  voidDragon: '/src/assets/images/token_void_dragon_1798018518558.jpg',
};

// Base official BSC token addresses — live prices, 24h change, volume, and liquidity are fetched from DexScreener + PancakeSwap Token List.
export const INITIAL_TOKENS: TokenInfo[] = [
  {
    symbol: 'BNB',
    name: 'Wrapped BNB',
    decimals: 18,
    priceUsd: 0,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: true,
    contractAddress: OFFICIAL_BSC_TOKENS.WBNB,
    accentColor: '#FFBE0B',
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    decimals: 18,
    priceUsd: 1,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: true,
    contractAddress: OFFICIAL_BSC_TOKENS.USDT,
    accentColor: '#39FF14',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 18,
    priceUsd: 1,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: true,
    contractAddress: OFFICIAL_BSC_TOKENS.USDC,
    accentColor: '#38BDF8',
  },
  {
    symbol: 'CAKE',
    name: 'PancakeSwap',
    decimals: 18,
    priceUsd: 0,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: false,
    externalRouter: 'PancakeSwap V2 Router',
    contractAddress: OFFICIAL_BSC_TOKENS.CAKE,
    accentColor: '#9D4EDD',
  },
  {
    symbol: 'ETH',
    name: 'Ethereum Token',
    decimals: 18,
    priceUsd: 0,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: false,
    externalRouter: 'PancakeSwap V2 Router',
    contractAddress: OFFICIAL_BSC_TOKENS.ETH,
    accentColor: '#60A5FA',
  },
  {
    symbol: 'BTCB',
    name: 'BTCB Token',
    decimals: 18,
    priceUsd: 0,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: false,
    externalRouter: 'PancakeSwap V2 Router',
    contractAddress: OFFICIAL_BSC_TOKENS.BTCB,
    accentColor: '#F59E0B',
  },
  {
    symbol: 'NANO',
    name: 'NanoSwap',
    decimals: 18,
    priceUsd: 0,
    change24h: 0,
    volume24hUsd: 0,
    liquidityUsd: 0,
    isNativePool: true,
    contractAddress: ZERO_ADDRESS,
    accentColor: '#00F5D4',
  },
];

// Honest empty states — populated strictly from live BSC contracts & RPC logs
export const INITIAL_LAUNCHPAD_TOKENS: LaunchpadToken[] = [];
export const INITIAL_POOLS: LiquidityPool[] = [];
export const INITIAL_BURNED_LP: BurnedLpRecord[] = [];
export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [];
export const INITIAL_TREASURY_PAYOUTS: TreasuryPayout[] = [];
export const INITIAL_ACTIVITIES: ActivityEvent[] = [];
export const INITIAL_LIMIT_ORDERS: LimitOrder[] = [];
export const INITIAL_DCA_ORDERS: DcaOrder[] = [];

export const INITIAL_PROTOCOL_SETTINGS: ProtocolSettings = {
  treasuryThresholdUsd: 25,
  promoMaxTokens: 250,
  maxFreePerWallet: 2,
  dexSwapFeeBps: 10, // 0.10% standard pairs
  stableSwapFeeBps: 0, // 0.00% USDT/USDC
  silentFlashLoanFeeBps: 2.5,
  curveFeeAfterPromoBps: 25, // 0.25% post-promo
  tokenCreationFeeUsdAfterPromo: 0, // $0.00 FREE Forever
  promoMigrationFeeUsd: 1.5, // $1.50 USDT first 250 tokens
  postPromoMigrationFeeUsd: 2.0, // $2.00 USDT token #251+
  nanoExternalTaxBps: 100,
};
