import deployedAddresses from './deployedAddresses.json';

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

// Official PancakeSwap V2 WBNB/USDT Pool on BSC Mainnet (used as default live chart pool when $NANO is not yet deployed)
export const OFFICIAL_WBNB_USDT_POOL = '0x16b9a82891338f9ba80e2d6970fdda79d1eb0dae';

// Official BSC Mainnet token addresses used for live DexScreener pricing & token list defaults
export const OFFICIAL_BSC_TOKENS = {
  WBNB: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
  USDT: '0x55d398326f99059fF775485246999027B3197955',
  USDC: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
  CAKE: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82',
  ETH: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
  BTCB: '0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c',
} as const;

export type SupportedChainId = 56 | 97;

const envChainRaw = Number(import.meta.env.VITE_CHAIN_ID);
export const DEFAULT_CHAIN_ID: SupportedChainId = envChainRaw === 97 ? 97 : 56;

const DEFAULT_RPCS: Record<SupportedChainId, string> = {
  56: 'https://bsc-dataseed.binance.org/',
  97: 'https://data-seed-prebsc-1-s1.binance.org:8545/',
};

export function getRpcUrl(chainId: number = DEFAULT_CHAIN_ID): string {
  const envRpc = (import.meta.env.VITE_BSC_RPC_URL as string | undefined)?.trim();
  if (envRpc && chainId === DEFAULT_CHAIN_ID) return envRpc;
  return chainId === 97 ? DEFAULT_RPCS[97] : DEFAULT_RPCS[56];
}

export function getDeployedForChain(chainId: number = DEFAULT_CHAIN_ID) {
  return chainId === 97 ? deployedAddresses['97'] : deployedAddresses['56'];
}

export function isContractDeployed(address?: string): boolean {
  if (!address) return false;
  return address.toLowerCase() !== ZERO_ADDRESS.toLowerCase() && /^0x[a-fA-F0-9]{40}$/.test(address);
}

export const DEPLOYED_CONTRACTS = getDeployedForChain(DEFAULT_CHAIN_ID);
