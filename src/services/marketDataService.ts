import { Contract, formatUnits, JsonRpcProvider, parseUnits } from 'ethers';
import {
  DEFAULT_CHAIN_ID,
  getDeployedForChain,
  getRpcUrl,
  isContractDeployed,
  OFFICIAL_WBNB_USDT_POOL,
} from '../config/web3Config';
import { ActivityEvent, CandlePoint, TokenInfo } from '../types/nanoswap';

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
  const routerAddr = isContractDeployed(cfg.nanoRouter) ? cfg.nanoRouter : cfg.fallbackDexRouter;
  if (!isContractDeployed(routerAddr) || !isContractDeployed(params.fromAddress) || !isContractDeployed(params.toAddress)) {
    return null;
  }

  try {
    const provider = new JsonRpcProvider(getRpcUrl(params.chainId));
    const router = new Contract(routerAddr, ROUTER_READ_ABI, provider);
    const amountIn = parseUnits(params.fromAmount.toFixed(Math.min(params.fromDecimals, 8)), params.fromDecimals);
    const wbnb = cfg.wbnb.toLowerCase();
    const path =
      params.fromAddress.toLowerCase() === wbnb || params.toAddress.toLowerCase() === wbnb
        ? [params.fromAddress, params.toAddress]
        : [params.fromAddress, cfg.wbnb, params.toAddress];
    const amounts = (await router.getAmountsOut(amountIn, path)) as bigint[];
    return Number(formatUnits(amounts[amounts.length - 1], params.toDecimals));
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
