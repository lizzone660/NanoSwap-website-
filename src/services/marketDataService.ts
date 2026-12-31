import { Contract, formatUnits, Interface, JsonRpcProvider, parseUnits } from 'ethers';
import {
  DEFAULT_CHAIN_ID,
  getDeployedForChain,
  getRpcUrl,
  isContractDeployed,
  OFFICIAL_WBNB_USDT_POOL,
} from '../config/web3Config';
import { ActivityEvent, CandlePoint, TokenInfo } from '../types/nanoswap';
import { NANO_MIGRATION_CONTROLLER_ABI, NANO_LENS_ABI } from '../abi/v1';
import { NANO_DEX_PAIR_ABI, NANO_DEX_FACTORY_ABI } from '../abi/dex';
import { NANO_V3_SINGLETON_POOL_ABI } from '../abi/v3';

const ERC20_READ_ABI = [
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address owner) view returns (uint256)',
];

const ROUTER_READ_ABI = [
  'function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory amounts)',
];

const LAUNCHPAD_READ_ABI = [
  'function totalCreated() view returns (uint256)',
  'function PROMO_COUNT() view returns (uint256)',
];

// Uniswap V2 / PancakeSwap V2 Pair Swap(address,uint256,uint256,uint256,uint256,address) topic0
const V2_SWAP_TOPIC = '0xd78ad95fa46c994b6551d0da85fc275fe613ce37657fb8d5e3d130840159d822';

export type ChartTimeframe = '1M' | '5M' | '15M' | '1H' | '4H' | '1D' | '1W';

function mapTimeframeToGecko(tf: ChartTimeframe): { period: string; aggregate: number } {
  switch (tf) {
    case '1M':
      return { period: 'minute', aggregate: 1 };
    case '5M':
      return { period: 'minute', aggregate: 5 };
    case '15M':
      return { period: 'minute', aggregate: 15 };
    case '1H':
      return { period: 'hour', aggregate: 1 };
    case '4H':
      return { period: 'hour', aggregate: 4 };
    case '1D':
      return { period: 'day', aggregate: 1 };
    case '1W':
      return { period: 'day', aggregate: 7 };
  }
}

export async function fetchGeckoOhlcv(
  poolAddress: string,
  timeframe: ChartTimeframe,
  limit = 48
): Promise<CandlePoint[]> {
  const safePool = isContractDeployed(poolAddress) ? poolAddress : OFFICIAL_WBNB_USDT_POOL;
  const { period, aggregate } = mapTimeframeToGecko(timeframe);
  const url = `https://api.geckoterminal.com/api/v2/networks/bsc/pools/${safePool}/ohlcv/${period}?aggregate=${aggregate}&limit=${limit}`;

  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: { attributes?: { ohlcv_list?: Array<[number, number, number, number, number, number]> } };
    };
    const rows = json?.data?.attributes?.ohlcv_list;
    if (!Array.isArray(rows) || rows.length === 0) return [];

    // GeckoTerminal returns newest first; reverse to chronological order
    return [...rows].reverse().map(([ts, open, high, low, close, volume]) => {
      const d = new Date(ts * 1000);
      const time =
        timeframe === '1D' || timeframe === '1W'
          ? `${d.getUTCMonth() + 1}/${d.getUTCDate()}`
          : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      return {
        time,
        open: Number(open),
        high: Number(high),
        low: Number(low),
        close: Number(close),
        volume: Number(volume),
      };
    });
  } catch {
    return [];
  }
}

export interface DexScreenerSnapshot {
  priceUsd: number;
  change24h: number;
  volume24hUsd: number;
  liquidityUsd: number;
  pairAddress?: string;
}

export async function fetchDexScreenerToken(tokenAddress: string): Promise<DexScreenerSnapshot | null> {
  if (!isContractDeployed(tokenAddress)) return null;
  try {
    const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      pairs?: Array<{
        chainId?: string;
        priceUsd?: string;
        pairAddress?: string;
        priceChange?: { h24?: number };
        volume?: { h24?: number };
        liquidity?: { usd?: number };
      }>;
    };
    const bscPairs = (json.pairs ?? []).filter((p) => p.chainId === 'bsc');
    if (bscPairs.length === 0) return null;
    // Select deepest liquidity BSC pair
    bscPairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
    const best = bscPairs[0];
    return {
      priceUsd: Number(best.priceUsd ?? 0),
      change24h: Number(best.priceChange?.h24 ?? 0),
      volume24hUsd: Number(best.volume?.h24 ?? 0),
      liquidityUsd: Number(best.liquidity?.usd ?? 0),
      pairAddress: best.pairAddress,
    };
  } catch {
    return null;
  }
}

export async function fetchDexScreenerBatch(addresses: string[]): Promise<Record<string, DexScreenerSnapshot>> {
  const valid = addresses.filter((a) => isContractDeployed(a));
  if (valid.length === 0) return {};
  const map: Record<string, DexScreenerSnapshot> = {};

  // DexScreener supports up to 30 comma-separated addresses per request
  for (let i = 0; i < valid.length; i += 25) {
    const chunk = valid.slice(i, i + 25);
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${chunk.join(',')}`);
      if (!res.ok) continue;
      const json = (await res.json()) as {
        pairs?: Array<{
          chainId?: string;
          baseToken?: { address?: string };
          priceUsd?: string;
          pairAddress?: string;
          priceChange?: { h24?: number };
          volume?: { h24?: number };
          liquidity?: { usd?: number };
        }>;
      };
      for (const pair of json.pairs ?? []) {
        if (pair.chainId !== 'bsc' || !pair.baseToken?.address) continue;
        const key = pair.baseToken.address.toLowerCase();
        const liq = Number(pair.liquidity?.usd ?? 0);
        if (!map[key] || liq > map[key].liquidityUsd) {
          map[key] = {
            priceUsd: Number(pair.priceUsd ?? 0),
            change24h: Number(pair.priceChange?.h24 ?? 0),
            volume24hUsd: Number(pair.volume?.h24 ?? 0),
            liquidityUsd: liq,
            pairAddress: pair.pairAddress,
          };
        }
      }
    } catch {
      // continue on transient network errors
    }
  }
  return map;
}

export interface PancakeTokenEntry {
  chainId: number;
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

export async function fetchPancakeTokenList(limit = 60): Promise<TokenInfo[]> {
  try {
    const res = await fetch('https://tokens.pancakeswap.finance/pancakeswap-extended.json');
    if (!res.ok) return [];
    const json = (await res.json()) as { tokens?: PancakeTokenEntry[] };
    const bscTokens = (json.tokens ?? []).filter((t) => t.chainId === 56 && isContractDeployed(t.address));

    const preferredSymbols = ['WBNB', 'USDT', 'USDC', 'CAKE', 'ETH', 'BTCB', 'BUSD', 'DAI', 'DOT', 'LINK', 'ADA', 'XRP', 'DOGE', 'SOL', 'UNI', 'AVAX', 'LTC'];
    const sorted = [...bscTokens].sort((a, b) => {
      const ia = preferredSymbols.indexOf(a.symbol.toUpperCase());
      const ib = preferredSymbols.indexOf(b.symbol.toUpperCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.symbol.localeCompare(b.symbol);
    });

    const accentPalette = ['#00F5D4', '#FFBE0B', '#39FF14', '#9D4EDD', '#38BDF8', '#F472B6'];
    return sorted.slice(0, limit).map((tok, idx) => ({
      symbol: tok.symbol.toUpperCase() === 'WBNB' ? 'BNB' : tok.symbol.toUpperCase(),
      name: tok.name,
      decimals: tok.decimals,
      priceUsd: tok.symbol.toUpperCase() === 'USDT' || tok.symbol.toUpperCase() === 'USDC' ? 1 : 0,
      change24h: 0,
      volume24hUsd: 0,
      liquidityUsd: 0,
      isNativePool: tok.symbol.toUpperCase() === 'USDT' || tok.symbol.toUpperCase() === 'USDC',
      externalRouter: 'PancakeSwap V2 Router',
      contractAddress: tok.address,
      accentColor: accentPalette[idx % accentPalette.length],
      imageUrl: tok.logoURI,
    }));
  } catch {
    return [];
  }
}

export interface LiveOnChainProtocolState {
  nanoDeployed: boolean;
  launchpadDeployed: boolean;
  nanoTotalSupply: number;
  nanoBurned: number;
  tokensCreatedOnChain: number;
  freePromoLimitOnChain: number;
  treasuryPendingUsd: number;
  treasuryBnb: number;
  treasuryUsdt: number;
}

export async function fetchOnChainProtocolState(
  chainId: number = DEFAULT_CHAIN_ID,
  bnbPriceUsd = 0
): Promise<LiveOnChainProtocolState> {
  const cfg = getDeployedForChain(chainId);
  const nanoDeployed = isContractDeployed(cfg.nanoToken);
  const launchpadDeployed = isContractDeployed(cfg.nanoLaunchpad);

  const result: LiveOnChainProtocolState = {
    nanoDeployed,
    launchpadDeployed,
    nanoTotalSupply: 0,
    nanoBurned: 0,
    tokensCreatedOnChain: 0,
    freePromoLimitOnChain: 200,
    treasuryPendingUsd: 0,
    treasuryBnb: 0,
    treasuryUsdt: 0,
  };

  if (!nanoDeployed && !launchpadDeployed) {
    return result;
  }

  try {
    const provider = new JsonRpcProvider(getRpcUrl(chainId));

    if (nanoDeployed) {
      const nano = new Contract(cfg.nanoToken, ERC20_READ_ABI, provider);
      const rawSupply = (await nano.totalSupply()) as bigint;
      const supply = Number(formatUnits(rawSupply, 18));
      result.nanoTotalSupply = supply;
      result.nanoBurned = Math.max(0, 1_000_000_000 - supply);
    }

    if (launchpadDeployed) {
      const lp = new Contract(cfg.nanoLaunchpad, LAUNCHPAD_READ_ABI, provider);
      const [created, promoLimit] = await Promise.all([
        lp.totalCreated() as Promise<bigint>,
        lp.PROMO_COUNT() as Promise<bigint>,
      ]);
      result.tokensCreatedOnChain = Number(created);
      result.freePromoLimitOnChain = Number(promoLimit);

      const bnbRaw = await provider.getBalance(cfg.nanoLaunchpad);
      result.treasuryBnb = Number(formatUnits(bnbRaw, 18));
      if (isContractDeployed(cfg.usdt)) {
        const usdt = new Contract(cfg.usdt, ERC20_READ_ABI, provider);
        const usdtRaw = (await usdt.balanceOf(cfg.nanoLaunchpad)) as bigint;
        result.treasuryUsdt = Number(formatUnits(usdtRaw, 18));
      }
      result.treasuryPendingUsd = result.treasuryUsdt + result.treasuryBnb * bnbPriceUsd;
    }
  } catch {
    // RPC timeout or unimplemented getter — return safe honest defaults
  }

  return result;
}

export async function fetchRealOnChainQuote(params: {
  chainId: number;
  fromAddress: string;
  toAddress: string;
  fromAmount: number;
  fromDecimals: number;
  toDecimals: number;
}): Promise<number | null> {
  if (params.fromAmount <= 0) return 0;
  const cfg = getDeployedForChain(params.chainId);
  const routerCandidates = [cfg.nanoRouter, cfg.nanoDexRouter, cfg.pancakeRouter, cfg.fallbackDexRouter].filter((a): a is string => isContractDeployed(a));
  if (routerCandidates.length === 0 || !isContractDeployed(params.fromAddress) || !isContractDeployed(params.toAddress)) return null;

  try {
    const provider = new JsonRpcProvider(getRpcUrl(params.chainId));
    const amountIn = parseUnits(params.fromAmount.toFixed(Math.min(params.fromDecimals, 8)), params.fromDecimals);
    const wbnb = cfg.wbnb.toLowerCase();
    const path =
      params.fromAddress.toLowerCase() === wbnb || params.toAddress.toLowerCase() === wbnb
        ? [params.fromAddress, params.toAddress]
        : [params.fromAddress, cfg.wbnb, params.toAddress];
    for (const routerAddr of routerCandidates) {
      try {
        const router = new Contract(routerAddr, ROUTER_READ_ABI, provider);
        const amounts = (await router.getAmountsOut(amountIn, path)) as bigint[];
        return Number(formatUnits(amounts[amounts.length - 1], params.toDecimals));
      } catch { /* try the next configured read-only router */ }
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchRecentOnChainSwapLogs(
  chainId: number = DEFAULT_CHAIN_ID,
  poolAddress: string = OFFICIAL_WBNB_USDT_POOL
): Promise<ActivityEvent[]> {
  if (chainId === 97) return [];
  try {
    const provider = new JsonRpcProvider(getRpcUrl(chainId));
    const latestBlock = await provider.getBlockNumber();
    const fromBlock = Math.max(0, latestBlock - 900);
    const logs = await provider.getLogs({
      address: poolAddress,
      topics: [V2_SWAP_TOPIC],
      fromBlock,
      toBlock: latestBlock,
    });

    return logs
      .slice(-12)
      .reverse()
      .map((log, idx) => {
        const senderTopic = log.topics[1] || '';
        const senderShort =
          senderTopic.length >= 42 ? `0x${senderTopic.slice(26, 30)}...${senderTopic.slice(-4)}` : 'On-Chain';
        return {
          id: `log-${log.transactionHash}-${idx}`,
          type: 'SWAP',
          summary: `BSC Swap confirmed in block #${log.blockNumber}`,
          amountText: 'On-Chain',
          wallet: senderShort,
          timestamp: Date.now() - idx * 3000,
          txHash: log.transactionHash,
          accent: idx % 2 === 0 ? 'cyan' : 'green',
        };
      });
  } catch {
    return [];
  }
}


export function hasConfiguredNanoMarket(chainId: number = DEFAULT_CHAIN_ID): boolean {
  const cfg = getDeployedForChain(chainId);
  return isContractDeployed(cfg.nanoMigrationController) || isContractDeployed(cfg.nanoToken) ||
    isContractDeployed(cfg.nanoDexFactory) || isContractDeployed(cfg.nanoLens) || isContractDeployed(cfg.v3?.singletonPool) ||
    [cfg.nanoRouter, cfg.nanoDexRouter].some(isContractDeployed);
}

export interface OnChainTokenPrice {
  priceUsd: number;
  source: 'nano-lens' | 'nano-migration-controller' | 'on-chain-router' | 'nano-v2-reserves' | 'nano-v3-reserves';
}

const MIGRATION_EVENTS = new Interface([
  'event Bought(address indexed buyer,uint256 bnbIn,uint256 nanoOut,uint256 fee)',
  'event Sold(address indexed seller,uint256 nanoIn,uint256 bnbOut,uint256 fee)',
]);
const V2_PAIR_EVENTS = new Interface([
  'event Swap(address indexed sender,uint256 amount0In,uint256 amount1In,uint256 amount0Out,uint256 amount1Out,address indexed to)',
]);
const NANO_PAIR_EVENTS = new Interface(NANO_DEX_PAIR_ABI);
const V3_POOL_EVENTS = new Interface(NANO_V3_SINGLETON_POOL_ABI);
const ONCHAIN_CANDLE_CACHE = new Map<string, { expiresAt: number; candles: CandlePoint[] }>();
const MIGRATION_READ_ABI = [
  'function quoteBuy(uint256 bnbAmount) view returns (uint256)',
  'function quoteSell(uint256 nanoAmount) view returns (uint256)',
];
const NANO_TOKEN_PAIR_ABI = ['function nanoSwapPair() view returns (address)'];
const V2_PAIR_READ_ABI = [
  'function token0() view returns (address)',
  'function token1() view returns (address)',
  'function getReserves() view returns (uint112 reserve0,uint112 reserve1,uint32 blockTimestampLast)',
];

async function readNanoReservePrice(chainId: number): Promise<{ priceBnb: number; source: OnChainTokenPrice['source'] } | null> {
  const cfg = getDeployedForChain(chainId);
  if (!isContractDeployed(cfg.nanoToken)) return null;
  const provider = new JsonRpcProvider(getRpcUrl(chainId));
  const nano = new Contract(cfg.nanoToken, NANO_TOKEN_PAIR_ABI, provider);
  const pairs = new Set<string>();
  if (isContractDeployed(cfg.nanoDexFactory)) {
    try {
      const factory = new Contract(cfg.nanoDexFactory, NANO_DEX_FACTORY_ABI, provider);
      const pair = await factory.getPair(cfg.nanoToken, cfg.wbnb) as string;
      if (isContractDeployed(pair)) pairs.add(pair.toLowerCase());
    } catch { /* factory may not expose a V2 pair for this asset */ }
  }
  try {
    const pair = await nano.nanoSwapPair() as string;
    if (isContractDeployed(pair)) pairs.add(pair.toLowerCase());
  } catch { /* canonical token may not expose a V2 pair before migration */ }

  for (const address of pairs) {
    try {
      const pair = new Contract(address, V2_PAIR_READ_ABI, provider);
      const [token0, token1, reserves] = await Promise.all([pair.token0() as Promise<string>, pair.token1() as Promise<string>, pair.getReserves()]);
      const r0 = Number(formatUnits(reserves.reserve0, 18));
      const r1 = Number(formatUnits(reserves.reserve1, 18));
      if (r0 <= 0 || r1 <= 0) continue;
      if (token0.toLowerCase() === cfg.wbnb.toLowerCase() && token1.toLowerCase() === cfg.nanoToken.toLowerCase()) return { priceBnb: r0 / r1, source: 'nano-v2-reserves' };
      if (token1.toLowerCase() === cfg.wbnb.toLowerCase() && token0.toLowerCase() === cfg.nanoToken.toLowerCase()) return { priceBnb: r1 / r0, source: 'nano-v2-reserves' };
    } catch { /* continue to V3 / migration-controller sources */ }
  }

  const v3Address = cfg.v3?.singletonPool;
  if (isContractDeployed(v3Address)) {
    try {
      const v3 = new Contract(v3Address, NANO_V3_SINGLETON_POOL_ABI, provider);
      const nextPoolId = Number(await v3.nextPoolId());
      for (let id = 0; id < Math.min(nextPoolId, 500); id++) {
        const pool = await v3.pools(id);
        if (String(pool.token).toLowerCase() !== cfg.nanoToken.toLowerCase() || !pool.enabled) continue;
        const wbnbReserve = Number(formatUnits(pool.wbnbReserve, 18));
        const nanoReserve = Number(formatUnits(pool.tokenReserve, 18));
        if (wbnbReserve > 0 && nanoReserve > 0) return { priceBnb: wbnbReserve / nanoReserve, source: 'nano-v3-reserves' };
      }
    } catch { /* optional V3 deployment */ }
  }
  return null;
}

export async function fetchOnChainTokenPrices(
  tokens: TokenInfo[],
  chainId: number = DEFAULT_CHAIN_ID,
): Promise<Record<string, OnChainTokenPrice>> {
  const cfg = getDeployedForChain(chainId);
  const provider = new JsonRpcProvider(getRpcUrl(chainId));
  const result: Record<string, OnChainTokenPrice> = {};
  const wbnb = tokens.find((t) => t.symbol.toUpperCase() === 'BNB' || t.contractAddress.toLowerCase() === cfg.wbnb.toLowerCase());
  const usdt = tokens.find((t) => t.symbol.toUpperCase() === 'USDT');
  let bnbUsd = 0;
  if (wbnb && usdt && [cfg.nanoRouter, cfg.nanoDexRouter, cfg.pancakeRouter, cfg.fallbackDexRouter].some(isContractDeployed)) {
    const quoted = await fetchRealOnChainQuote({ chainId, fromAddress: cfg.wbnb, toAddress: usdt.contractAddress, fromAmount: 1, fromDecimals: 18, toDecimals: usdt.decimals });
    if (quoted && quoted > 0) bnbUsd = quoted;
  }

  const controllerConfigured = isContractDeployed(cfg.nanoMigrationController);
  const routerConfigured = [cfg.nanoRouter, cfg.nanoDexRouter, cfg.pancakeRouter, cfg.fallbackDexRouter].some(isContractDeployed);
  if (!controllerConfigured && !routerConfigured && !isContractDeployed(cfg.v3?.singletonPool) && !isContractDeployed(cfg.nanoLens)) return result;

  let nanoPriceBnb: number | null = null;
  let nanoSource: OnChainTokenPrice['source'] = 'nano-migration-controller';
  if (isContractDeployed(cfg.nanoLens)) {
    try {
      const lens = new Contract(cfg.nanoLens, NANO_LENS_ABI, provider);
      const pairAddresses = new Set<string>();
      if (isContractDeployed(cfg.nanoToken)) {
        try {
          const nano = new Contract(cfg.nanoToken, NANO_TOKEN_PAIR_ABI, provider);
          const pair = await nano.nanoSwapPair() as string;
          if (isContractDeployed(pair)) pairAddresses.add(pair);
        } catch { /* no NanoSwap pair yet */ }
        if (isContractDeployed(cfg.nanoDexFactory)) {
          try {
            const factory = new Contract(cfg.nanoDexFactory, NANO_DEX_FACTORY_ABI, provider);
            const pair = await factory.getPair(cfg.nanoToken, cfg.wbnb) as string;
            if (isContractDeployed(pair)) pairAddresses.add(pair);
          } catch { /* no factory pair yet */ }
        }
      }
      const snapshot = await lens.snapshot([...pairAddresses].slice(0, 30), cfg.wbnb, parseUnits('1', 18));
      const lensData = snapshot[0];
      const nanoOutPerBnb = [lensData.nanoSwapPrice, lensData.pancakePrice, lensData.biswapPrice]
        .map((value: bigint) => Number(formatUnits(value, 18))).find((value: number) => value > 0) ?? 0;
      if (nanoOutPerBnb > 0) { nanoPriceBnb = 1 / nanoOutPerBnb; nanoSource = 'nano-lens'; }
    } catch { /* Lens is optional; fall through to controller and reserve reads */ }
  }
  if (nanoPriceBnb === null && controllerConfigured && isContractDeployed(cfg.nanoToken)) {
    try {
      const controller = new Contract(cfg.nanoMigrationController, MIGRATION_READ_ABI, provider);
      const raw = await controller.quoteSell(parseUnits('1', 18)) as bigint;
      const value = Number(formatUnits(raw, 18));
      if (value > 0) nanoPriceBnb = value;
    } catch { /* fall through to pair reserves */ }
  }
  if (nanoPriceBnb === null) {
    const reserve = await readNanoReservePrice(chainId);
    if (reserve) { nanoPriceBnb = reserve.priceBnb; nanoSource = reserve.source; }
  }

  await Promise.all(tokens.map(async (token) => {
    const address = token.symbol.toUpperCase() === 'NANO' ? cfg.nanoToken : token.contractAddress;
    if (!isContractDeployed(address)) return;
    try {
      let priceBnb: number | null = null;
      let source: OnChainTokenPrice['source'] = 'on-chain-router';
      if (isContractDeployed(cfg.nanoToken) && address.toLowerCase() === cfg.nanoToken.toLowerCase() && nanoPriceBnb !== null) {
        priceBnb = nanoPriceBnb;
        source = nanoSource;
      } else if (address.toLowerCase() === cfg.wbnb.toLowerCase()) {
        priceBnb = 1;
      } else {
        const quoted = await fetchRealOnChainQuote({ chainId, fromAddress: address, toAddress: cfg.wbnb, fromAmount: 1, fromDecimals: token.decimals, toDecimals: 18 });
        if (quoted !== null && quoted > 0) priceBnb = quoted;
      }
      if (priceBnb !== null && priceBnb > 0 && bnbUsd > 0) {
        const quote = { priceUsd: priceBnb * bnbUsd, source };
        result[address.toLowerCase()] = quote;
        result[token.symbol.toUpperCase()] = quote;
      }
    } catch { /* no on-chain route for this token */ }
  }));
  return result;
}

export async function fetchOnChainNanoCandles(
  chainId: number,
  timeframe: ChartTimeframe,
  limit = 48,
  symbol = 'NANO',
): Promise<CandlePoint[] | null> {
  if (symbol.toUpperCase() !== 'NANO') return null;
  const cacheKey = `${chainId}:${timeframe}:${symbol.toUpperCase()}:${limit}`;
  const cached = ONCHAIN_CANDLE_CACHE.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.candles;
  const cfg = getDeployedForChain(chainId);
  const controllerAddress = cfg.nanoMigrationController;
  const v3Address = cfg.v3?.singletonPool;
  const hasOnChainSource = isContractDeployed(controllerAddress) || isContractDeployed(v3Address) || isContractDeployed(cfg.nanoToken);
  if (!hasOnChainSource) return null; // null explicitly means pre-deployment external chart fallback is allowed.

  const provider = new JsonRpcProvider(getRpcUrl(chainId));
  const latest = await provider.getBlockNumber();
  const historyBlocks: Record<ChartTimeframe, number> = { '1M': 1500, '5M': 3000, '15M': 6000, '1H': 12000, '4H': 30000, '1D': 60000, '1W': 200000 };
  const fromBlock = Math.max(0, latest - historyBlocks[timeframe]);
  const addresses = new Set<string>();
  if (isContractDeployed(controllerAddress)) addresses.add(controllerAddress.toLowerCase());
  const nanoV3PoolIds = new Set<number>();
  if (isContractDeployed(v3Address)) {
    addresses.add(v3Address.toLowerCase());
    if (isContractDeployed(cfg.nanoToken)) {
      try {
        const v3 = new Contract(v3Address, NANO_V3_SINGLETON_POOL_ABI, provider);
        const count = Number(await v3.nextPoolId());
        for (let id = 0; id < Math.min(count, 1000); id++) {
          const pool = await v3.pools(id);
          if (String(pool.token).toLowerCase() === cfg.nanoToken.toLowerCase() && pool.enabled) nanoV3PoolIds.add(id);
        }
      } catch { /* V3 pool enumeration is optional */ }
    }
  }
  if (isContractDeployed(cfg.nanoToken)) {
    try {
      const nano = new Contract(cfg.nanoToken, NANO_TOKEN_PAIR_ABI, provider);
      const pair = await nano.nanoSwapPair() as string;
      if (isContractDeployed(pair)) addresses.add(pair.toLowerCase());
    } catch { /* pair may not exist yet */ }
    if (isContractDeployed(cfg.nanoDexFactory)) {
      try {
        const factory = new Contract(cfg.nanoDexFactory, NANO_DEX_FACTORY_ABI, provider);
        const pair = await factory.getPair(cfg.nanoToken, cfg.wbnb) as string;
        if (isContractDeployed(pair)) addresses.add(pair.toLowerCase());
      } catch { /* no V2 pool */ }
    }
  }
  if (addresses.size === 0) { ONCHAIN_CANDLE_CACHE.set(cacheKey, { expiresAt: Date.now() + 25_000, candles: [] }); return []; }

  const logs = [] as Awaited<ReturnType<typeof provider.getLogs>>;
  const addressList = [...addresses];
  for (let start = fromBlock; start <= latest; start += 5000) {
    const end = Math.min(latest, start + 4999);
    try { logs.push(...await provider.getLogs({ address: addressList, fromBlock: start, toBlock: end })); }
    catch { /* providers can reject empty or over-wide address queries; keep other chunks */ }
  }
  if (logs.length === 0) { ONCHAIN_CANDLE_CACHE.set(cacheKey, { expiresAt: Date.now() + 25_000, candles: [] }); return []; }

  const events: Array<{ timestamp: number; price: number; volume: number }> = [];
  const pairToken0Cache = new Map<string, string>();
  const blockTimes = new Map<number, number>();
  for (const log of logs) {
    let parsed: ReturnType<Interface['parseLog']> = null;
    let price = 0;
    let volume = 0;
    try {
      if (log.address.toLowerCase() === String(controllerAddress).toLowerCase()) {
        parsed = MIGRATION_EVENTS.parseLog({ topics: [...log.topics], data: log.data });
        if (parsed?.name === 'Bought') {
          const bnbIn = Number(formatUnits(parsed.args.bnbIn, 18));
          const nanoOut = Number(formatUnits(parsed.args.nanoOut, 18));
          if (nanoOut > 0) { price = bnbIn / nanoOut; volume = bnbIn; }
        } else if (parsed?.name === 'Sold') {
          const nanoIn = Number(formatUnits(parsed.args.nanoIn, 18));
          const bnbOut = Number(formatUnits(parsed.args.bnbOut, 18));
          if (nanoIn > 0) { price = bnbOut / nanoIn; volume = bnbOut; }
        }
      } else if (log.address.toLowerCase() === String(v3Address).toLowerCase()) {
        parsed = V3_POOL_EVENTS.parseLog({ topics: [...log.topics], data: log.data });
        if (parsed?.name === 'Swap' && nanoV3PoolIds.has(Number(parsed.args.poolId))) {
          const amountIn = Number(formatUnits(parsed.args.amountIn, 18));
          const amountOut = Number(formatUnits(parsed.args.amountOut, 18));
          if (amountIn > 0 && amountOut > 0) {
            price = parsed.args.wbnbForToken ? amountIn / amountOut : amountOut / amountIn;
            volume = parsed.args.wbnbForToken ? amountIn : amountOut;
          }
        }
      } else {
        try {
          parsed = NANO_PAIR_EVENTS.parseLog({ topics: [...log.topics], data: log.data });
          if (parsed?.name === 'Swap') {
            const amountIn = Number(formatUnits(parsed.args.amountIn, 18));
            const amountOut = Number(formatUnits(parsed.args.amountOut, 18));
            const input = String(parsed.args.input).toLowerCase();
            if (amountIn > 0 && amountOut > 0) {
              price = input === cfg.wbnb.toLowerCase() ? amountIn / amountOut : amountOut / amountIn;
              volume = input === cfg.wbnb.toLowerCase() ? amountIn : amountOut;
            }
          }
        } catch {
          parsed = V2_PAIR_EVENTS.parseLog({ topics: [...log.topics], data: log.data });
          if (parsed?.name === 'Swap') {
            const a0in = Number(formatUnits(parsed.args.amount0In, 18));
            const a1in = Number(formatUnits(parsed.args.amount1In, 18));
            const a0out = Number(formatUnits(parsed.args.amount0Out, 18));
            const a1out = Number(formatUnits(parsed.args.amount1Out, 18));
            // The canonical NANO pair token0/token1 ordering is read once below and cached by address.
            let token0 = pairToken0Cache.get(log.address.toLowerCase());
            if (!token0) {
              const pair = new Contract(log.address, V2_PAIR_READ_ABI, provider);
              token0 = String(await pair.token0()).toLowerCase();
              pairToken0Cache.set(log.address.toLowerCase(), token0);
            }
            const wbnbIn = token0 === cfg.wbnb.toLowerCase() ? a0in : a1in;
            const wbnbOut = token0 === cfg.wbnb.toLowerCase() ? a0out : a1out;
            const nanoIn = token0 === cfg.wbnb.toLowerCase() ? a1in : a0in;
            const nanoOut = token0 === cfg.wbnb.toLowerCase() ? a1out : a0out;
            if (wbnbIn > 0 && nanoOut > 0) { price = wbnbIn / nanoOut; volume = wbnbIn; }
            else if (nanoIn > 0 && wbnbOut > 0) { price = wbnbOut / nanoIn; volume = wbnbOut; }
          }
        }
      }
      if (price > 0 && Number.isFinite(price)) {
        let timestamp = blockTimes.get(log.blockNumber);
        if (!timestamp) {
          const block = await provider.getBlock(log.blockNumber);
          timestamp = block?.timestamp ?? 0;
          blockTimes.set(log.blockNumber, timestamp);
        }
        if (timestamp > 0) events.push({ timestamp, price, volume });
      }
    } catch { /* ignore unrelated logs from configured contracts */ }
  }
  if (events.length === 0) { ONCHAIN_CANDLE_CACHE.set(cacheKey, { expiresAt: Date.now() + 25_000, candles: [] }); return []; }
  const bnbUsd = await fetchRealOnChainQuote({ chainId, fromAddress: cfg.wbnb, toAddress: cfg.usdt, fromAmount: 1, fromDecimals: 18, toDecimals: 18 });
  if (!bnbUsd || bnbUsd <= 0) { ONCHAIN_CANDLE_CACHE.set(cacheKey, { expiresAt: Date.now() + 10_000, candles: [] }); return []; }
  for (const event of events) { event.price *= bnbUsd; event.volume *= bnbUsd; }
  events.sort((a, b) => a.timestamp - b.timestamp);
  const seconds = ({ '1M': 60, '5M': 300, '15M': 900, '1H': 3600, '4H': 14400, '1D': 86400, '1W': 604800 } as const)[timeframe];
  const buckets = new Map<number, { open: number; high: number; low: number; close: number; volume: number }>();
  for (const event of events) {
    const bucket = Math.floor(event.timestamp / seconds) * seconds;
    const current = buckets.get(bucket);
    if (!current) buckets.set(bucket, { open: event.price, high: event.price, low: event.price, close: event.price, volume: event.volume });
    else { current.high = Math.max(current.high, event.price); current.low = Math.min(current.low, event.price); current.close = event.price; current.volume += event.volume; }
  }
  const candles = [...buckets.entries()].sort((a, b) => a[0] - b[0]).slice(-limit).map(([ts, c]) => ({
    time: timeframe === '1D' || timeframe === '1W' ? new Date(ts * 1000).toLocaleDateString() : new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...c,
  }));
  ONCHAIN_CANDLE_CACHE.set(cacheKey, { expiresAt: Date.now() + 25_000, candles });
  return candles;
}
