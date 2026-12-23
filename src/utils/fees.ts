export const STABLECOIN_SYMBOLS = new Set(['USDT', 'USDC', 'BUSD', 'FDUSD', 'DAI']);

export function isStablecoinPair(symbolA: string, symbolB: string): boolean {
  const a = symbolA.toUpperCase();
  const b = symbolB.toUpperCase();
  return a !== b && STABLECOIN_SYMBOLS.has(a) && STABLECOIN_SYMBOLS.has(b);
}

export const NANOSWAP_FEES = {
  tokenCreationUsd: 0, // FREE Forever
  curvePromoPct: 0, // First 250 tokens
  curveStandardPct: 0.25, // Token #251+
  graduationPromoUsd: 1.5, // First 250 tokens ($1.50 USDT)
  graduationStandardUsd: 2.0, // Token #251+ ($2.00 USDT)
  swapStablePct: 0, // USDT/USDC (matching Lighter)
  swapStandardPct: 0.1, // Standard pairs (60% cheaper than PancakeSwap's 0.25%)
} as const;

export interface CompetitorFeeProfile {
  id: 'nanoswap' | 'pancakeswap' | 'uniswap' | 'moonshot' | 'pumpfun';
  name: string;
  accent: string;
  swapFeePct: number;
  stableSwapFeePct: number;
  tokenCreationUsd: number;
  curveFeePct: number | null;
  graduationFeeUsd: number | null;
  note: string;
}

export const COMPETITOR_FEES: CompetitorFeeProfile[] = [
  {
    id: 'nanoswap',
    name: 'NanoSwap',
    accent: '#00F5D4',
    swapFeePct: 0.1,
    stableSwapFeePct: 0,
    tokenCreationUsd: 0,
    curveFeePct: 0.25,
    graduationFeeUsd: 2.0,
    note: '$0.00 forever · 0.00% promo curve · $1.50 promo grad',
  },
  {
    id: 'pancakeswap',
    name: 'PancakeSwap',
    accent: '#FFBE0B',
    swapFeePct: 0.25,
    stableSwapFeePct: 0.01,
    tokenCreationUsd: 0,
    curveFeePct: null,
    graduationFeeUsd: null,
    note: 'Standard BSC V2 pool fee (0.25%)',
  },
  {
    id: 'uniswap',
    name: 'Uniswap',
    accent: '#F472B6',
    swapFeePct: 0.3,
    stableSwapFeePct: 0.01,
    tokenCreationUsd: 0,
    curveFeePct: null,
    graduationFeeUsd: null,
    note: 'Standard AMM pool tier (0.30%)',
  },
  {
    id: 'moonshot',
    name: 'Moonshot',
    accent: '#C77DFF',
    swapFeePct: 0.5,
    stableSwapFeePct: 0.5,
    tokenCreationUsd: 0,
    curveFeePct: 0.5,
    graduationFeeUsd: 400,
    note: '0.50% curve fee · ~$400 EVM migration fee',
  },
  {
    id: 'pumpfun',
    name: 'Pump.fun',
    accent: '#FB7185',
    swapFeePct: 1.25,
    stableSwapFeePct: 1.25,
    tokenCreationUsd: 0,
    curveFeePct: 1.25,
    graduationFeeUsd: 3.0,
    note: '1.25% curve fee · ~$3.00 migration fee',
  },
];
