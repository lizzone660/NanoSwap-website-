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
  const env = import.meta.env as Record<string, string | undefined>;
  const envRpc = (env.VITE_RPC_URL || env.VITE_BSC_RPC_URL)?.trim();
  if (envRpc && chainId === DEFAULT_CHAIN_ID) return envRpc;
  return chainId === 97 ? DEFAULT_RPCS[97] : DEFAULT_RPCS[56];
}

export function getDeployedForChain(chainId: number = DEFAULT_CHAIN_ID) {
  const base = chainId === 97 ? deployedAddresses['97'] : deployedAddresses['56'];
  const env = import.meta.env as Record<string, string | undefined>;
  const useEnv = chainId === DEFAULT_CHAIN_ID;
  const pick = (key: string, fallback: string) => (useEnv && env[key]?.trim()) || fallback;
  return {
    ...base,
    nanoToken: pick('VITE_NANO_TOKEN_ADDRESS', base.nanoToken),
    nanoMigrationController: pick('VITE_NANO_MIGRATION_CONTROLLER_ADDRESS', base.nanoMigrationController ?? ZERO_ADDRESS),
    nanoLens: pick('VITE_NANO_LENS_ADDRESS', base.nanoLens ?? (base as any).ecosystem?.lens ?? ZERO_ADDRESS),
    nanoLaunchpad: pick('VITE_NANO_LAUNCHPAD_ADDRESS', base.nanoLaunchpad),
    nanoDexRouter: pick('VITE_NANO_DEX_ROUTER_ADDRESS', base.nanoDexRouter ?? ZERO_ADDRESS),
    nanoDexFactory: pick('VITE_NANO_DEX_FACTORY_ADDRESS', base.nanoDexFactory ?? ZERO_ADDRESS),
    v3: { ...base.v3, singletonPool: pick('VITE_NANO_V3_SINGLETON_POOL_ADDRESS', base.v3?.singletonPool ?? ZERO_ADDRESS) },
    nanoMMVault: pick('VITE_NANO_MM_VAULT_ADDRESS', base.nanoMMVault ?? ZERO_ADDRESS),
    nanoArenaStaking: pick('VITE_NANO_ARENA_STAKING_ADDRESS', base.nanoArenaStaking ?? ZERO_ADDRESS),
    nanoSmartOrders: pick('VITE_NANO_SMART_ORDERS_ADDRESS', base.nanoSmartOrders ?? ZERO_ADDRESS),
    nanoCreatorSuite: pick('VITE_NANO_CREATOR_SUITE_ADDRESS', base.nanoCreatorSuite ?? ZERO_ADDRESS),
    v2: {
      ...base.v2,
      deFiVaultsV2: pick('VITE_NANO_DEFI_V2_ADDRESS', base.v2?.deFiVaultsV2 ?? ZERO_ADDRESS),
      socialFiV2: pick('VITE_NANO_SOCIALFI_V2_ADDRESS', base.v2?.socialFiV2 ?? ZERO_ADDRESS),
      commerceB2BV2: pick('VITE_NANO_COMMERCE_B2B_V2_ADDRESS', base.v2?.commerceB2BV2 ?? ZERO_ADDRESS),
    },
  };
}

export function isContractDeployed(address?: string): boolean {
  if (!address) return false;
  return address.toLowerCase() !== ZERO_ADDRESS.toLowerCase() && /^0x[a-fA-F0-9]{40}$/.test(address);
}

export const DEPLOYED_CONTRACTS = getDeployedForChain(DEFAULT_CHAIN_ID);
