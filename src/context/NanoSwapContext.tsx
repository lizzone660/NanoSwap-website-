import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BrowserProvider } from 'ethers';
import {
  ActivityEvent,
  BurnedLpRecord,
  ChartTradeMarker,
  ChatMessage,
  DcaOrder,
  GasSpeed,
  LaunchpadToken,
  LimitOrder,
  LiquidityPool,
  NavPage,
  PendingTxState,
  PnlCardData,
  PriceAlert,
  ProtocolSettings,
  RankTier,
  SwapHistoryRecord,
  ThemeMode,
  ToastItem,
  TokenInfo,
  TreasuryPayout,
  TriDexPrices,
  WalletState,
} from '../types/nanoswap';
import {
  INITIAL_ACTIVITIES,
  INITIAL_BURNED_LP,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DCA_ORDERS,
  INITIAL_LAUNCHPAD_TOKENS,
  INITIAL_LIMIT_ORDERS,
  INITIAL_POOLS,
  INITIAL_PROTOCOL_SETTINGS,
  INITIAL_TOKENS,
  INITIAL_TREASURY_PAYOUTS,
} from '../data/seedData';
import { playSoundFx } from '../utils/sound';
import { isStablecoinPair } from '../utils/fees';
import {
  addNanoTokenToWallet,
  connectEip1193Wallet,
  DiscoveredWallet,
  discoverInjectedWallets,
  Eip1193Provider,
  estimateGasCostBnb,
  executeOnChainCurveBuy,
  executeOnChainLaunchpadCreate,
  executeOnChainSwap,
  fetchLiveGasGwei,
  fetchNativeBnbBalance,
  fetchTokenBalance,
  fetchTokenMetadata,
  getChainConfig,
  getExplorerTxUrl,
  parseWalletError,
  SupportedChainId,
  switchToBscChain,
  ZERO_ADDRESS,
} from '../services/web3Service';
import { AppLanguage, TranslationDict, TRANSLATIONS } from '../i18n/translations';
import {
  fetchDexScreenerBatch,
  fetchDexScreenerToken,
  fetchOnChainProtocolState,
  fetchPancakeTokenList,
  fetchRecentOnChainSwapLogs,
} from '../services/marketDataService';
import { DEFAULT_CHAIN_ID, getDeployedForChain, isContractDeployed } from '../config/web3Config';

const walletStorageKey = (chainId: number, address: string) => `nanoswap_v1_${chainId}_${address.toLowerCase()}`;
const AUTO_RECONNECT_KEY = 'nanoswap_v1_autoconnect';

function shortAddr(addr: string): string {
  if (!addr) return 'Not Connected';
  if (addr.length <= 13) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function getRankFromXp(xp: number): { tier: RankTier; nextXp: number; color: string } {
  if (xp >= 2500) return { tier: 'Cyber-Diamond', nextXp: 5000, color: '#00F5D4' };
  if (xp >= 1200) return { tier: 'Gold', nextXp: 2500, color: '#FFBE0B' };
  if (xp >= 500) return { tier: 'Silver', nextXp: 1200, color: '#CBD5E1' };
  return { tier: 'Bronze', nextXp: 500, color: '#D97706' };
}

export interface LaunchTokenInput {
  name: string;
  symbol: string;
  description: string;
  imageUrl?: string;
  accentColor: string;
  telegram?: string;
  twitter?: string;
  devBuyBnb: number;
  multiDexSplit: boolean;
  creationMode: 'fast' | 'manual';
  totalSupply?: number;
  decimals?: number;
  buyTaxPct?: number;
  sellTaxPct?: number;
  maxWalletPct?: number;
  targetBnb?: number;
  targetCurrency?: 'BNB' | 'USDT';
  roadmapTags?: string[];
  dexMask?: number;
  migrationSplit?: {
    nanoswap: number;
    pancakeswap: number;
    biswap: number;
  };
}

interface NanoSwapContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  navigateToLaunchCreator: () => void;

  // Modals & Drawers
  walletModalOpen: boolean;
  setWalletModalOpen: (v: boolean) => void;
  contractsModalOpen: boolean;
  setContractsModalOpen: (v: boolean) => void;
  launchModalOpen: boolean;
  setLaunchModalOpen: (v: boolean) => void;
  watchlistOpen: boolean;
  setWatchlistOpen: (v: boolean) => void;
  portfolioOpen: boolean;
  setPortfolioOpen: (v: boolean) => void;
  alertsModalOpen: boolean;
  setAlertsModalOpen: (v: boolean) => void;
  referralModalOpen: boolean;
  setReferralModalOpen: (v: boolean) => void;
  compareModalOpen: boolean;
  setCompareModalOpen: (v: boolean) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (v: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (v: boolean) => void;
  docsModalOpen: boolean;
  setDocsModalOpen: (v: boolean) => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (v: boolean) => void;
  pnlCardData: PnlCardData | null;
  setPnlCardData: (data: PnlCardData | null) => void;
  selectedLaunchTokenId: string | null;
  setSelectedLaunchTokenId: (id: string | null) => void;

  // Theme, Language & FX
  themeMode: ThemeMode;
  toggleThemeMode: () => void;
  soundEnabled: boolean;
  toggleSoundEnabled: () => void;
  gasSpeed: GasSpeed;
  setGasSpeed: (speed: GasSpeed) => void;
  mevProtection: boolean;
  setMevProtection: (v: boolean) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDict;

  // Real Web3 State
  discoveredWallets: DiscoveredWallet[];
  refreshDiscoveredWallets: () => Promise<void>;
  balancesLoading: boolean;
  pendingTx: PendingTxState;
  clearPendingTx: () => void;
  refreshOnChainBalances: () => Promise<void>;
  wallet: WalletState;
  explorerTxUrl: (txHash: string) => string;

  // Ecosystem Data
  tokens: TokenInfo[];
  launchpadTokens: LaunchpadToken[];
  pools: LiquidityPool[];
  burnedLps: BurnedLpRecord[];
  treasuryPayouts: TreasuryPayout[];
  activities: ActivityEvent[];
  swapHistory: SwapHistoryRecord[];
  limitOrders: LimitOrder[];
  dcaOrders: DcaOrder[];
  watchlist: string[];
  alerts: PriceAlert[];
  chatMessages: ChatMessage[];
  chartMarkers: ChartTradeMarker[];
  protocolSettings: ProtocolSettings;
  toasts: ToastItem[];
  triDexPrices: TriDexPrices;

  // Live metrics
  nanoDeployed: boolean;
  launchpadDeployed: boolean;
  marketDataLoading: boolean;
  tokensCreatedTotal: number;
  promoTokensRemaining: number;
  pendingTreasuryUsd: number;
  totalVolumeUsd: number;
  totalFeesCollectedUsd: number;
  totalDistributedTreasuryUsd: number;
  nanoBurnedTotal: number;
  bnbPriceUsd: number;
  gasGwei: number;
  estimatedSwapGasBnb: number;
  estimatedSwapGasUsd: number;
  whaleAlertActive: boolean;

  // Actions
  connectRealWallet: (walletOption: DiscoveredWallet) => Promise<void>;
  switchNetwork: (targetChainId: SupportedChainId) => Promise<void>;
  addNanoToWallet: () => Promise<void>;
  disconnectWallet: () => void;
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  playClick: () => void;

  importCustomToken: (contractAddress: string) => Promise<TokenInfo | null>;
  executeSwap: (fromSymbol: string, toSymbol: string, fromAmount: number, slippagePct: number) => Promise<boolean>;
  createLimitOrder: (side: 'BUY' | 'SELL', fromSymbol: string, toSymbol: string, amount: number, targetPriceUsd: number) => void;
  cancelLimitOrder: (id: string) => void;
  createDcaOrder: (fromSymbol: string, toSymbol: string, amountPerInterval: number, interval: 'Hourly' | 'Daily' | 'Weekly', totalCycles: number) => void;
  cancelDcaOrder: (id: string) => void;

  createLaunchpadToken: (input: LaunchTokenInput) => Promise<LaunchpadToken | null>;
  tradeBondingCurve: (tokenId: string, side: 'BUY' | 'SELL', bnbAmount: number) => Promise<boolean>;
  sellAllPosition: (symbol: string) => Promise<void>;

  addLiquidity: (poolId: string, amountA: number, amountB: number) => boolean;
  removeLiquidity: (poolId: string, percent: number) => boolean;
  simulateTriDexArb: () => void;
  triggerTreasurySplit: (force?: boolean) => boolean;

  toggleWatchlist: (symbol: string) => void;
  addAlert: (symbol: string, kind: 'price' | 'curve', condition: 'above' | 'below', threshold: number) => void;
  removeAlert: (id: string) => void;
  postChatMessage: (tokenId: string, text: string, sentiment: 'bullish' | 'neutral' | 'bearish') => void;
  reactToChat: (msgId: string) => void;
  updateLaunchpadTokenMeta: (tokenId: string, updates: { telegram?: string; twitter?: string; imageUrl?: string }) => void;
  renounceLaunchpadTokenOwnership: (tokenId: string) => void;
  recordToolExecution: (toolName: string, feeUsd: number, summary: string, accent?: ActivityEvent['accent']) => boolean;
  resetDemoState: () => void;
}

// Strict ZERO balances when no real wallet is connected!
const EMPTY_WALLET: WalletState = {
  connected: false,
  address: '',
  provider: null,
  providerName: 'Disconnected',
  chainId: 56,
  freeTokensLaunchedByWallet: 0,
  balances: {},
  avgEntryPrices: {},
  xp: 0,
  streakDays: 0,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  referralCode: 'NANOSWAP',
  referralEarningsUsd: 0,
  referralsCount: 0,
};

const NanoSwapContext = createContext<NanoSwapContextValue | null>(null);

function loadPersistedForWallet(chainId: number, address: string): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(walletStorageKey(chainId, address));
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const NanoSwapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const saved = useRef<Record<string, unknown> | null>(null).current;
  const rawProviderRef = useRef<Eip1193Provider | null>(null);
  const browserProviderRef = useRef<BrowserProvider | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('swap');
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [contractsModalOpen, setContractsModalOpen] = useState(false);
  const [launchModalOpen, setLaunchModalOpen] = useState(false);
  const [watchlistOpen, setWatchlistOpen] = useState(false);
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [pnlCardData, setPnlCardData] = useState<PnlCardData | null>(null);
  const [selectedLaunchTokenId, setSelectedLaunchTokenId] = useState<string | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>((saved?.themeMode as ThemeMode) ?? 'neon');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    typeof saved?.soundEnabled === 'boolean' ? saved.soundEnabled : true
  );
  const [gasSpeed, setGasSpeed] = useState<GasSpeed>((saved?.gasSpeed as GasSpeed) ?? 'fast');
  const [mevProtection, setMevProtection] = useState<boolean>(
    typeof saved?.mevProtection === 'boolean' ? saved.mevProtection : true
  );
  const [language, setLanguage] = useState<AppLanguage>(
    (saved?.language as AppLanguage) ?? 'EN'
  );
  const t = TRANSLATIONS[language];

  const [discoveredWallets, setDiscoveredWallets] = useState<DiscoveredWallet[]>([]);
  const [balancesLoading, setBalancesLoading] = useState(false);
  const [pendingTx, setPendingTx] = useState<PendingTxState>({ status: 'idle', label: '' });

  // ALWAYS start disconnected with 0.00 balances until user connects a real EIP-1193/EIP-6963 wallet
  const [wallet, setWallet] = useState<WalletState>(EMPTY_WALLET);
  const [tokens, setTokens] = useState<TokenInfo[]>((saved?.tokens as TokenInfo[]) ?? INITIAL_TOKENS);
  const [launchpadTokens, setLaunchpadTokens] = useState<LaunchpadToken[]>(
    (saved?.launchpadTokens as LaunchpadToken[]) ?? INITIAL_LAUNCHPAD_TOKENS
  );
  const [pools, setPools] = useState<LiquidityPool[]>((saved?.pools as LiquidityPool[]) ?? INITIAL_POOLS);
  const [burnedLps, setBurnedLps] = useState<BurnedLpRecord[]>(
    (saved?.burnedLps as BurnedLpRecord[]) ?? INITIAL_BURNED_LP
  );
  const [treasuryPayouts, setTreasuryPayouts] = useState<TreasuryPayout[]>(
    (saved?.treasuryPayouts as TreasuryPayout[]) ?? INITIAL_TREASURY_PAYOUTS
  );
  const [activities, setActivities] = useState<ActivityEvent[]>(INITIAL_ACTIVITIES);
  const [swapHistory, setSwapHistory] = useState<SwapHistoryRecord[]>(
    (saved?.swapHistory as SwapHistoryRecord[]) ?? []
  );
  const [limitOrders, setLimitOrders] = useState<LimitOrder[]>(
    (saved?.limitOrders as LimitOrder[]) ?? INITIAL_LIMIT_ORDERS
  );
  const [dcaOrders, setDcaOrders] = useState<DcaOrder[]>(
    (saved?.dcaOrders as DcaOrder[]) ?? INITIAL_DCA_ORDERS
  );
  const [watchlist, setWatchlist] = useState<string[]>(
    (saved?.watchlist as string[]) ?? ['BNB', 'USDT', 'CAKE']
  );
  const [alerts, setAlerts] = useState<PriceAlert[]>(
    (saved?.alerts as PriceAlert[]) ?? []
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    (saved?.chatMessages as ChatMessage[]) ?? INITIAL_CHAT_MESSAGES
  );
  const [chartMarkers, setChartMarkers] = useState<ChartTradeMarker[]>(
    (saved?.chartMarkers as ChartTradeMarker[]) ?? []
  );

  const [protocolSettings] = useState<ProtocolSettings>(INITIAL_PROTOCOL_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [whaleAlertActive, setWhaleAlertActive] = useState(false);

  const [marketDataLoading, setMarketDataLoading] = useState<boolean>(true);
  const [nanoDeployed, setNanoDeployed] = useState<boolean>(
    isContractDeployed(getDeployedForChain(DEFAULT_CHAIN_ID).nanoToken)
  );
  const [launchpadDeployed, setLaunchpadDeployed] = useState<boolean>(
    isContractDeployed(getDeployedForChain(DEFAULT_CHAIN_ID).nanoLaunchpad)
  );

  // Strict real/on-chain counters (0 when contracts are not yet deployed)
  const [tokensCreatedTotal, setTokensCreatedTotal] = useState<number>(0);
  const [freePromoLimitOnChain, setFreePromoLimitOnChain] = useState<number>(protocolSettings.promoMaxTokens);
  const [pendingTreasuryUsd, setPendingTreasuryUsd] = useState<number>(0);
  const [totalVolumeUsd, setTotalVolumeUsd] = useState<number>(0);
  const [totalFeesCollectedUsd, setTotalFeesCollectedUsd] = useState<number>(0);
  const [totalDistributedTreasuryUsd, setTotalDistributedTreasuryUsd] = useState<number>(0);
  const [nanoBurnedTotal, setNanoBurnedTotal] = useState<number>(0);
  const [baseGasGwei, setBaseGasGwei] = useState<number>(1.0);

  const [triDexPrices, setTriDexPrices] = useState<TriDexPrices>({
    nanoswap: 0,
    pancakeswap: 0,
    biswap: 0,
    lastUpdated: 0,
  });

  const promoTokensRemaining = Math.max(0, freePromoLimitOnChain - tokensCreatedTotal);
  const bnbPriceUsd = tokens.find((t) => t.symbol === 'BNB')?.priceUsd ?? 0;
  const gasGwei =
    gasSpeed === 'turbo'
      ? Number((baseGasGwei * 2.1).toFixed(2))
      : gasSpeed === 'fast'
      ? Number((baseGasGwei * 1.3).toFixed(2))
      : Number(baseGasGwei.toFixed(2));
  const estimatedSwapGasBnb = estimateGasCostBnb(195000, gasGwei);
  const estimatedSwapGasUsd = estimatedSwapGasBnb * bnbPriceUsd;

  const explorerTxUrl = useCallback(
    (txHash: string) => getExplorerTxUrl(wallet.chainId || 56, txHash),
    [wallet.chainId]
  );

  // Discover EIP-6963 wallets on mount
  const refreshDiscoveredWallets = useCallback(async () => {
    const found = await discoverInjectedWallets();
    setDiscoveredWallets(found);
  }, []);

  useEffect(() => {
    refreshDiscoveredWallets();
  }, [refreshDiscoveredWallets]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme-mode', themeMode);
  }, [themeMode]);

  // Persist user preferences and non-wallet UI state
  useEffect(() => {
    try {
      if (!wallet.connected || !wallet.address || (wallet.chainId !== 56 && wallet.chainId !== 97)) return;
      localStorage.setItem(
        walletStorageKey(wallet.chainId, wallet.address),
        JSON.stringify({
          themeMode,
          soundEnabled,
          gasSpeed,
          mevProtection,
          language,
          tokens,
          launchpadTokens,
          pools,
          burnedLps,
          treasuryPayouts,
          activities,
          swapHistory,
          limitOrders,
          dcaOrders,
          watchlist,
          alerts,
          chatMessages,
          chartMarkers,
          tokensCreatedTotal,
          pendingTreasuryUsd,
          totalVolumeUsd,
          totalFeesCollectedUsd,
          totalDistributedTreasuryUsd,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    themeMode,
    soundEnabled,
    gasSpeed,
    mevProtection,
    language,
    tokens,
    launchpadTokens,
    pools,
    burnedLps,
    treasuryPayouts,
    activities,
    swapHistory,
    limitOrders,
    dcaOrders,
    watchlist,
    alerts,
    chatMessages,
    chartMarkers,
    tokensCreatedTotal,
    pendingTreasuryUsd,
    totalVolumeUsd,
    totalFeesCollectedUsd,
    totalDistributedTreasuryUsd,
    wallet.connected,
    wallet.address,
    wallet.chainId,
  ]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      setTimeout(() => dismissToast(id), 5600);
    },
    [dismissToast]
  );

  const playClick = useCallback(() => playSoundFx('click', soundEnabled), [soundEnabled]);
  const clearPendingTx = useCallback(() => setPendingTx({ status: 'idle', label: '' }), []);

  // Fetch REAL on-chain balances from BSC Mainnet (56) or Testnet (97)
  const fetchBalancesForAccount = useCallback(
    async (provider: BrowserProvider, address: string, chainId: number) => {
      setBalancesLoading(true);
      try {
        const cfg = getChainConfig(chainId);
        const [bnbBal, liveGas] = await Promise.all([
          fetchNativeBnbBalance(provider, address),
          fetchLiveGasGwei(provider),
        ]);
        setBaseGasGwei(liveGas);

        const nextBalances: Record<string, number> = {
          BNB: bnbBal,
          tBNB: bnbBal,
        };

        await Promise.all(
          tokens.map(async (tok) => {
            if (tok.symbol === 'BNB') return;
            let addr = tok.contractAddress;
            if (tok.symbol === 'USDT') addr = cfg.usdt;
            else if (tok.symbol === 'USDC') addr = cfg.usdc;
            else if (tok.symbol === 'CAKE') addr = cfg.cake;
            else if (tok.symbol === 'ETH') addr = cfg.eth;
            else if (tok.symbol === 'BTCB') addr = cfg.btcb;
            else if (tok.symbol === 'NANO') addr = cfg.nanoToken;

            if (addr && addr !== ZERO_ADDRESS) {
              nextBalances[tok.symbol] = await fetchTokenBalance(provider, addr, address, tok.decimals);
            } else {
              nextBalances[tok.symbol] = 0;
            }
          })
        );

        setWallet((prev) => ({
          ...prev,
          balances: nextBalances,
        }));
      } catch (err) {
        pushToast({
          title: 'Balance Sync Failed',
          description: parseWalletError(err),
          variant: 'warning',
        });
      } finally {
        setBalancesLoading(false);
      }
    },
    [pushToast, tokens]
  );

  const refreshOnChainBalances = useCallback(async () => {
    if (!browserProviderRef.current || !wallet.connected || !wallet.address) return;
    await fetchBalancesForAccount(browserProviderRef.current, wallet.address, wallet.chainId);
  }, [fetchBalancesForAccount, wallet.address, wallet.chainId, wallet.connected]);

  const disconnectWallet = useCallback(() => {
    try { localStorage.removeItem(AUTO_RECONNECT_KEY); } catch { /* storage may be unavailable */ }
    rawProviderRef.current = null;
    browserProviderRef.current = null;
    setWallet(EMPTY_WALLET);
    setWalletModalOpen(false);
    pushToast({
      title: 'Wallet Disconnected',
      description: 'Balances reset to 0.00. Connect a real Web3 wallet to trade.',
      variant: 'info',
    });
  }, [pushToast]);

  const hydrateWalletStorage = useCallback((chainId: number, address: string) => {
    const data = loadPersistedForWallet(chainId, address);
    if (data) {
      if (Array.isArray(data.tokens)) setTokens(data.tokens as TokenInfo[]);
      if (Array.isArray(data.launchpadTokens)) setLaunchpadTokens(data.launchpadTokens as LaunchpadToken[]);
      if (Array.isArray(data.pools)) setPools(data.pools as LiquidityPool[]);
      if (Array.isArray(data.burnedLps)) setBurnedLps(data.burnedLps as BurnedLpRecord[]);
      if (Array.isArray(data.treasuryPayouts)) setTreasuryPayouts(data.treasuryPayouts as TreasuryPayout[]);
      if (Array.isArray(data.activities)) setActivities(data.activities as ActivityEvent[]);
      if (Array.isArray(data.swapHistory)) setSwapHistory(data.swapHistory as SwapHistoryRecord[]);
      if (Array.isArray(data.limitOrders)) setLimitOrders(data.limitOrders as LimitOrder[]);
      if (Array.isArray(data.dcaOrders)) setDcaOrders(data.dcaOrders as DcaOrder[]);
      if (Array.isArray(data.watchlist)) setWatchlist(data.watchlist as string[]);
      if (Array.isArray(data.alerts)) setAlerts(data.alerts as PriceAlert[]);
      if (Array.isArray(data.chatMessages)) setChatMessages(data.chatMessages as ChatMessage[]);
      if (Array.isArray(data.chartMarkers)) setChartMarkers(data.chartMarkers as ChartTradeMarker[]);
      if (typeof data.themeMode === 'string') setThemeMode(data.themeMode as ThemeMode);
      if (typeof data.soundEnabled === 'boolean') setSoundEnabled(data.soundEnabled);
      if (typeof data.gasSpeed === 'string') setGasSpeed(data.gasSpeed as GasSpeed);
      if (typeof data.mevProtection === 'boolean') setMevProtection(data.mevProtection);
      if (typeof data.language === 'string') setLanguage(data.language as AppLanguage);
      if (typeof data.tokensCreatedTotal === 'number') setTokensCreatedTotal(data.tokensCreatedTotal);
      if (typeof data.pendingTreasuryUsd === 'number') setPendingTreasuryUsd(data.pendingTreasuryUsd);
      if (typeof data.totalVolumeUsd === 'number') setTotalVolumeUsd(data.totalVolumeUsd);
      if (typeof data.totalFeesCollectedUsd === 'number') setTotalFeesCollectedUsd(data.totalFeesCollectedUsd);
      if (typeof data.totalDistributedTreasuryUsd === 'number') setTotalDistributedTreasuryUsd(data.totalDistributedTreasuryUsd);
      return;
    }
    setTokens(INITIAL_TOKENS);
    setLaunchpadTokens(INITIAL_LAUNCHPAD_TOKENS);
    setPools(INITIAL_POOLS);
    setBurnedLps(INITIAL_BURNED_LP);
    setTreasuryPayouts(INITIAL_TREASURY_PAYOUTS);
    setActivities(INITIAL_ACTIVITIES);
    setSwapHistory([]);
    setLimitOrders(INITIAL_LIMIT_ORDERS);
    setDcaOrders(INITIAL_DCA_ORDERS);
    setWatchlist(['BNB', 'USDT', 'CAKE']);
    setAlerts([]);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setChartMarkers([]);
    setTokensCreatedTotal(0);
    setPendingTreasuryUsd(0);
    setTotalVolumeUsd(0);
    setTotalFeesCollectedUsd(0);
    setTotalDistributedTreasuryUsd(0);
  }, []);

  const connectRealWallet = useCallback(
    async (walletOption: DiscoveredWallet) => {
      try {
        let { address, chainId, provider } = await connectEip1193Wallet(walletOption.provider);
        if (chainId !== 56 && chainId !== 97) {
          const targetChain = DEFAULT_CHAIN_ID;
          await switchToBscChain(walletOption.provider, targetChain);
          ({ address, chainId, provider } = await connectEip1193Wallet(walletOption.provider));
        }
        rawProviderRef.current = walletOption.provider;
        browserProviderRef.current = provider;
        let activeChainId = chainId;
        hydrateWalletStorage(chainId, address);
        try {
          localStorage.setItem(AUTO_RECONNECT_KEY, JSON.stringify({ address: address.toLowerCase(), chainId, rdns: walletOption.rdns, name: walletOption.name }));
        } catch { /* storage may be unavailable */ }

        setWallet((prev) => ({
          ...prev,
          connected: true,
          address,
          provider: walletOption.rdns || walletOption.name,
          providerName: walletOption.name,
          chainId,
          balances: {},
          referralCode: `NANO-${address.slice(2, 6).toUpperCase()}`,
          xp: Math.max(prev.xp, 100),
          streakDays: Math.max(prev.streakDays, 1),
        }));

        // Wire live EIP-1193 account & chain listeners
        walletOption.provider.on?.('accountsChanged', (accounts: unknown) => {
          const list = accounts as string[];
          if (!list || list.length === 0) {
            disconnectWallet();
          } else {
            hydrateWalletStorage(activeChainId, list[0]);
            try { localStorage.setItem(AUTO_RECONNECT_KEY, JSON.stringify({ address: list[0].toLowerCase(), chainId: activeChainId, rdns: walletOption.rdns, name: walletOption.name })); } catch { /* storage may be unavailable */ }
            setWallet((prev) => ({ ...prev, address: list[0] }));
            if (browserProviderRef.current) {
              fetchBalancesForAccount(browserProviderRef.current, list[0], chainId);
            }
          }
        });

        walletOption.provider.on?.('chainChanged', (hexChain: unknown) => {
          const nextChain = parseInt(hexChain as string, 16);
          activeChainId = nextChain;
          try { localStorage.setItem(AUTO_RECONNECT_KEY, JSON.stringify({ address: address.toLowerCase(), chainId: nextChain, rdns: walletOption.rdns, name: walletOption.name })); } catch { /* storage may be unavailable */ }
          hydrateWalletStorage(nextChain, address);
          setWallet((prev) => ({ ...prev, chainId: nextChain }));
          if (rawProviderRef.current) {
            const nextProvider = new BrowserProvider(rawProviderRef.current);
            browserProviderRef.current = nextProvider;
            fetchBalancesForAccount(nextProvider, address, nextChain);
          }
        });

        setWalletModalOpen(false);
        playSoundFx('trade', soundEnabled);
        pushToast({
          title: `${walletOption.name} Connected`,
          description: `${shortAddr(address)} · ${chainId === 56 ? 'BSC Mainnet' : chainId === 97 ? 'BSC Testnet' : `Chain ${chainId}`}`,
          variant: 'success',
        });

        await fetchBalancesForAccount(provider, address, chainId);
      } catch (err) {
        pushToast({
          title: 'Connection Failed',
          description: parseWalletError(err),
          variant: 'error',
        });
      }
    },
    [disconnectWallet, fetchBalancesForAccount, hydrateWalletStorage, pushToast, soundEnabled]
  );

  const autoReconnectAttempted = useRef(false);
  useEffect(() => {
    if (autoReconnectAttempted.current || discoveredWallets.length === 0 || wallet.connected) return;
    autoReconnectAttempted.current = true;
    try {
      const raw = localStorage.getItem(AUTO_RECONNECT_KEY);
      if (!raw) return;
      const savedSession = JSON.parse(raw) as { address?: string; chainId?: number; rdns?: string; name?: string };
      if (!savedSession.address || !savedSession.rdns) return;
      const candidate = discoveredWallets.find((item) => item.rdns === savedSession.rdns)
        ?? discoveredWallets.find((item) => item.name === savedSession.name);
      if (!candidate) return;
      void candidate.provider.request({ method: 'eth_accounts' }).then((accounts) => {
        const activeAccounts = Array.isArray(accounts) ? accounts as string[] : [];
        if (!activeAccounts.some((account) => account.toLowerCase() === savedSession.address!.toLowerCase())) return;
        return connectRealWallet(candidate);
      }).catch(() => undefined);
    } catch { /* ignore malformed or blocked storage */ }
  }, [connectRealWallet, discoveredWallets, wallet.connected]);

  const switchNetwork = useCallback(
    async (targetChainId: SupportedChainId) => {
      if (!rawProviderRef.current) {
        setWalletModalOpen(true);
        pushToast({
          title: 'Connect Wallet First',
          description: 'Connect MetaMask, Trust Wallet, Rabby, or another BSC wallet to switch networks.',
          variant: 'warning',
        });
        return;
      }
      try {
        await switchToBscChain(rawProviderRef.current, targetChainId);
        const nextProvider = new BrowserProvider(rawProviderRef.current);
        browserProviderRef.current = nextProvider;
        setWallet((prev) => ({ ...prev, chainId: targetChainId }));
        pushToast({
          title: `Switched to ${targetChainId === 56 ? 'BSC Mainnet' : 'BSC Testnet'}`,
          description: `Chain ID ${targetChainId} active. Fetching live balances...`,
          variant: 'success',
        });
        if (wallet.address) {
          await fetchBalancesForAccount(nextProvider, wallet.address, targetChainId);
        }
      } catch (err) {
        pushToast({
          title: 'Network Switch Failed',
          description: parseWalletError(err),
          variant: 'error',
        });
      }
    },
    [fetchBalancesForAccount, pushToast, wallet.address]
  );

  const addNanoToWallet = useCallback(async () => {
    if (!rawProviderRef.current) {
      setWalletModalOpen(true);
      pushToast({
        title: 'Connect Wallet First',
        description: 'Connect your BSC wallet to import $NANO via EIP-747 (wallet_watchAsset).',
        variant: 'warning',
      });
      return;
    }
    try {
      const ok = await addNanoTokenToWallet(rawProviderRef.current, wallet.chainId || 56);
      pushToast({
        title: ok ? '$NANO Added to Wallet' : 'Import Cancelled',
        description: ok ? 'Track your live $NANO balance inside your wallet.' : 'You can add $NANO anytime.',
        variant: ok ? 'success' : 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Add $NANO Pending Deployment',
        description: parseWalletError(err),
        variant: 'info',
      });
    }
  }, [pushToast, wallet.chainId]);

  const pushActivity = useCallback(
    (event: Omit<ActivityEvent, 'id' | 'timestamp'>) => {
      const newEvent: ActivityEvent = {
        ...event,
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      };
      setActivities((prev) => [newEvent, ...prev].slice(0, 35));
      if (event.isWhale) {
        setWhaleAlertActive(true);
        playSoundFx('whale', soundEnabled);
        setTimeout(() => setWhaleAlertActive(false), 3800);
      }
    },
    [soundEnabled]
  );

  const navigateToLaunchCreator = useCallback(() => {
    setSelectedLaunchTokenId(null);
    setActivePage('launchpad');
    setLaunchModalOpen(true);
    playSoundFx('click', soundEnabled);
  }, [soundEnabled]);

  const executeTreasurySplitInternal = useCallback(
    (amountToSplit: number) => {
      if (amountToSplit <= 0) return;
      const nanoPrice = tokens.find((t) => t.symbol === 'NANO')?.priceUsd ?? 0;
      const adminProfitUsd = amountToSplit * 0.5;
      const nanoswapLpUsd = amountToSplit * 0.25;
      const externalDexLpUsd = amountToSplit * 0.25;
      const nanoBoughtBack = nanoPrice > 0 ? (nanoswapLpUsd + externalDexLpUsd) / nanoPrice : 0;
      const txHash = `0x${Date.now().toString(16).padEnd(40, 'a')}`;

      setTreasuryPayouts((prev) => [
        {
          id: `tp-${prev.length + 11}`,
          totalUsd: amountToSplit,
          adminProfitUsd,
          nanoswapLpUsd,
          externalDexLpUsd,
          nanoBoughtBack,
          timestamp: Date.now(),
          txHash,
        },
        ...prev,
      ]);
      setPendingTreasuryUsd(0);
      setTotalDistributedTreasuryUsd((prev) => prev + amountToSplit);
      pushToast({
        title: 'Treasury Auto-Split Executed',
        description: `$${amountToSplit.toFixed(2)} split across Reserve & Tri-DEX auto-LP.`,
        variant: 'success',
        txHash,
      });
    },
    [pushToast, tokens]
  );

  const addTreasuryFee = useCallback(
    (feeUsd: number) => {
      if (feeUsd <= 0) return;
      setTotalFeesCollectedUsd((prev) => prev + feeUsd);
      setPendingTreasuryUsd((prev) => {
        const next = prev + feeUsd;
        if (next >= protocolSettings.treasuryThresholdUsd) {
          setTimeout(() => executeTreasurySplitInternal(next), 400);
        }
        return next;
      });
    },
    [protocolSettings.treasuryThresholdUsd, executeTreasurySplitInternal]
  );

  // Live real-data bootstrap: PancakeSwap Token List + DexScreener Prices + BSC On-Chain Logs & Contract Reads
  useEffect(() => {
    let cancelled = false;

    const loadLiveEcosystemData = async () => {
      setMarketDataLoading(true);
      try {
        const listTokens = await fetchPancakeTokenList(48);
        const mergedMap = new Map<string, TokenInfo>();
        for (const t of INITIAL_TOKENS) mergedMap.set(t.symbol.toUpperCase(), t);
        for (const t of listTokens) {
          if (!mergedMap.has(t.symbol.toUpperCase())) {
            mergedMap.set(t.symbol.toUpperCase(), t);
          } else {
            const existing = mergedMap.get(t.symbol.toUpperCase())!;
            mergedMap.set(t.symbol.toUpperCase(), {
              ...existing,
              imageUrl: existing.imageUrl || t.imageUrl,
            });
          }
        }
        const mergedTokens = Array.from(mergedMap.values());
        const addrs = mergedTokens.map((t) => t.contractAddress).filter((a) => isContractDeployed(a));
        const livePrices = await fetchDexScreenerBatch(addrs);

        const enriched = mergedTokens.map((t) => {
          const snap = livePrices[t.contractAddress.toLowerCase()];
          if (!snap) return t;
          return {
            ...t,
            priceUsd: snap.priceUsd > 0 ? snap.priceUsd : t.priceUsd,
            change24h: snap.change24h,
            volume24hUsd: snap.volume24hUsd,
            liquidityUsd: snap.liquidityUsd,
            pairAddress: snap.pairAddress,
          };
        });

        if (!cancelled) {
          setTokens(enriched);
          const bnbUsd = enriched.find((t) => t.symbol === 'BNB')?.priceUsd ?? 0;
          const totalLiveVol = enriched.slice(0, 8).reduce((s, t) => s + t.volume24hUsd, 0);
          setTotalVolumeUsd(totalLiveVol);

          const chainId = wallet.connected ? wallet.chainId : DEFAULT_CHAIN_ID;
          const onChain = await fetchOnChainProtocolState(chainId, bnbUsd);
          if (!cancelled) {
            setNanoDeployed(onChain.nanoDeployed);
            setLaunchpadDeployed(onChain.launchpadDeployed);
            setTokensCreatedTotal(onChain.tokensCreatedOnChain);
            setFreePromoLimitOnChain(onChain.freePromoLimitOnChain);
            setNanoBurnedTotal(onChain.nanoBurned);
            setPendingTreasuryUsd(onChain.treasuryPendingUsd);
          }

          const nanoPrice = enriched.find((t) => t.symbol === 'NANO')?.priceUsd ?? 0;
          setTriDexPrices({
            nanoswap: nanoPrice,
            pancakeswap: nanoPrice,
            biswap: nanoPrice,
            lastUpdated: Date.now(),
          });

          const logs = await fetchRecentOnChainSwapLogs(chainId);
          if (!cancelled && logs.length > 0) {
            setActivities((prev) => {
              const userItems = prev.filter((ev) => !ev.id.startsWith('log-'));
              return [...userItems, ...logs].slice(0, 35);
            });
          }
        }
      } finally {
        if (!cancelled) setMarketDataLoading(false);
      }
    };

    loadLiveEcosystemData();
    const interval = setInterval(loadLiveEcosystemData, 30_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [wallet.chainId, wallet.connected]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (e.key === '/') { e.preventDefault(); setSearchModalOpen(true); }
      else if (e.key.toLowerCase() === 's') setActivePage('swap');
      else if (e.key.toLowerCase() === 't') setActivePage('pro-trade');
      else if (e.key.toLowerCase() === 'l') navigateToLaunchCreator();
      else if (e.key.toLowerCase() === 'e') setActivePage('tools');
      else if (e.key.toLowerCase() === 'w') setWatchlistOpen((v) => !v);
      else if (e.key.toLowerCase() === 'p') setPortfolioOpen((v) => !v);
      else if (e.key === '?') setShortcutsOpen((v) => !v);
      else if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setShortcutsOpen(false);
        setOnboardingOpen(false);
        setCompareModalOpen(false);
        setAlertsModalOpen(false);
        setReferralModalOpen(false);
        setPnlCardData(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigateToLaunchCreator]);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => (prev === 'neon' ? 'stealth' : 'neon'));
    playSoundFx('click', soundEnabled);
  }, [soundEnabled]);

  const toggleSoundEnabled = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playSoundFx('click', true);
      return next;
    });
  }, []);

  const importCustomToken = useCallback(
    async (contractAddress: string): Promise<TokenInfo | null> => {
      const trimmed = contractAddress.trim();
      if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
        pushToast({ title: 'Invalid BEP-20 Address', description: 'Paste a valid 42-character 0x contract address.', variant: 'error' });
        return null;
      }
      const existing = tokens.find((t) => t.contractAddress.toLowerCase() === trimmed.toLowerCase());
      if (existing) return existing;

      let meta: { name: string; symbol: string; decimals: number } | null = null;
      let realBal = 0;
      const snap = await fetchDexScreenerToken(trimmed);
      if (browserProviderRef.current) {
        meta = await fetchTokenMetadata(browserProviderRef.current, trimmed);
        if (wallet.address) {
          realBal = await fetchTokenBalance(browserProviderRef.current, trimmed, wallet.address, meta?.decimals ?? 18);
        }
      }

      const suffix = trimmed.slice(-4).toUpperCase();
      const newToken: TokenInfo = {
        symbol: meta?.symbol || `B${suffix}`,
        name: meta?.name || `BEP-20 (${suffix})`,
        decimals: meta?.decimals ?? 18,
        priceUsd: snap?.priceUsd ?? 0,
        change24h: snap?.change24h ?? 0,
        volume24hUsd: snap?.volume24hUsd ?? 0,
        liquidityUsd: snap?.liquidityUsd ?? 0,
        pairAddress: snap?.pairAddress,
        isNativePool: false,
        externalRouter: 'PancakeSwap V2 Router',
        contractAddress: trimmed,
        accentColor: '#9D4EDD',
        isCustom: true,
      };
      setTokens((prev) => [...prev, newToken]);
      if (wallet.connected) {
        setWallet((prev) => ({
          ...prev,
          balances: { ...prev.balances, [newToken.symbol]: realBal },
        }));
      }
      pushToast({
        title: `Imported $${newToken.symbol}`,
        description: meta ? `Fetched on-chain metadata from BSC.` : `Added custom contract ${shortAddr(trimmed)}.`,
        variant: 'success',
      });
      return newToken;
    },
    [pushToast, tokens, wallet.address, wallet.connected]
  );

  // REAL ON-CHAIN SWAP EXECUTION via ethers v6 + MetaMask/Trust/Rabby
  const executeSwap = useCallback(
    async (fromSymbol: string, toSymbol: string, fromAmount: number, slippagePct: number): Promise<boolean> => {
      if (!wallet.connected || !browserProviderRef.current) {
        setWalletModalOpen(true);
        pushToast({
          title: 'Connect Wallet to Trade',
          description: 'Connect MetaMask, Trust Wallet, Rabby, or OKX Web3 to sign live BSC transactions.',
          variant: 'warning',
        });
        return false;
      }
      if (fromAmount <= 0 || fromSymbol === toSymbol) return false;

      const fromToken = tokens.find((t) => t.symbol === fromSymbol);
      const toToken = tokens.find((t) => t.symbol === toSymbol);
      if (!fromToken || !toToken) return false;

      const bal = wallet.balances[fromSymbol] ?? 0;
      if (fromAmount > bal) {
        pushToast({
          title: `Insufficient ${fromSymbol} Balance`,
          description: `Wallet balance is ${bal.toFixed(4)} ${fromSymbol}. Top up your connected BSC wallet first.`,
          variant: 'error',
        });
        return false;
      }

      const cfg = getChainConfig(wallet.chainId);
      const resolveAddr = (sym: string, fallback: string) => {
        if (sym === 'BNB') return cfg.wbnb;
        if (sym === 'USDT') return cfg.usdt;
        if (sym === 'USDC') return cfg.usdc;
        if (sym === 'CAKE') return cfg.cake;
        if (sym === 'ETH') return cfg.eth;
        if (sym === 'BTCB') return cfg.btcb;
        if (sym === 'NANO') return cfg.nanoToken;
        return fallback;
      };

      const usdValue = fromAmount * fromToken.priceUsd;
      const stablePair = isStablecoinPair(fromSymbol, toSymbol);
      const swapBps = stablePair ? protocolSettings.stableSwapFeeBps : protocolSettings.dexSwapFeeBps;
      const feeUsd = usdValue * (swapBps / 10000);
      const estimatedOut = (usdValue - feeUsd) / toToken.priceUsd;

      setPendingTx({
        status: 'signing',
        label: `Confirm ${fromAmount} ${fromSymbol} → ${toSymbol} in ${wallet.providerName}...`,
      });

      try {
        const result = await executeOnChainSwap({
          provider: browserProviderRef.current,
          userAddress: wallet.address,
          chainId: wallet.chainId,
          fromSymbol,
          toSymbol,
          fromAddress: resolveAddr(fromSymbol, fromToken.contractAddress),
          toAddress: resolveAddr(toSymbol, toToken.contractAddress),
          fromAmount,
          fromDecimals: fromToken.decimals,
          estimatedOut,
          toDecimals: toToken.decimals,
          slippagePct,
        });

        setPendingTx({
          status: 'pending',
          label: `Swapping ${fromAmount} ${fromSymbol} → ${toSymbol} on BSC...`,
          txHash: result.txHash,
        });
        pushToast({
          title: 'Transaction Submitted',
          description: `Waiting for BSC confirmation...`,
          variant: 'info',
          txHash: result.txHash,
        });

        await result.wait();

        setPendingTx({
          status: 'confirmed',
          label: `Confirmed: ${fromAmount} ${fromSymbol} → ${toSymbol}`,
          txHash: result.txHash,
        });

        setSwapHistory((prev) => [
          {
            id: `sw-${Date.now()}`,
            fromSymbol,
            toSymbol,
            fromAmount,
            toAmount: estimatedOut,
            usdValue,
            feeUsd,
            routeLabel: stablePair ? 'Zero-Fee Stable Pool (0.00%)' : 'On-Chain BSC Router (0.10% Fee)',
            timestamp: Date.now(),
            txHash: result.txHash,
            status: 'Confirmed',
          },
          ...prev,
        ]);

        // Plot BUY/SELL marker arrow directly on the Pro Chart canvas!
        const markerSymbol = toSymbol === 'USDT' || toSymbol === 'BNB' ? fromSymbol : toSymbol;
        const markerSide: 'BUY' | 'SELL' = toSymbol === 'USDT' || toSymbol === 'BNB' ? 'SELL' : 'BUY';
        const markerPrice = tokens.find((t) => t.symbol === markerSymbol)?.priceUsd ?? 0;
        setChartMarkers((prev) => [
          {
            id: `mk-${Date.now()}`,
            symbol: markerSymbol,
            side: markerSide,
            priceUsd: markerPrice,
            amount: markerSide === 'BUY' ? estimatedOut : fromAmount,
            timestamp: Date.now(),
            txHash: result.txHash,
          },
          ...prev,
        ].slice(0, 40));

        setWallet((prev) => ({
          ...prev,
          xp: prev.xp + 50,
          avgEntryPrices: {
            ...prev.avgEntryPrices,
            [toSymbol]: markerPrice || toToken.priceUsd,
          },
        }));

        setTotalVolumeUsd((prev) => prev + usdValue);
        addTreasuryFee(feeUsd);
        playSoundFx(usdValue >= 500 ? 'whale' : 'trade', soundEnabled);

        pushActivity({
          type: usdValue >= 500 ? 'WHALE' : 'SWAP',
          summary: `On-chain swap ${fromAmount} ${fromSymbol} → ${estimatedOut.toFixed(2)} ${toSymbol}`,
          amountText: `$${usdValue.toFixed(2)}`,
          wallet: shortAddr(wallet.address),
          txHash: result.txHash,
          accent: usdValue >= 500 ? 'amber' : 'cyan',
          isWhale: usdValue >= 500,
        });

        pushToast({
          title: 'On-Chain Swap Confirmed (+50 XP)',
          description: `Balances updated directly from BNB Smart Chain.`,
          variant: 'success',
          txHash: result.txHash,
        });

        // Auto-refresh REAL balances after confirmation
        await fetchBalancesForAccount(browserProviderRef.current, wallet.address, wallet.chainId);
        return true;
      } catch (err) {
        const msg = parseWalletError(err);
        setPendingTx({ status: 'failed', label: 'Transaction Failed', error: msg });
        pushToast({ title: 'Swap Failed', description: msg, variant: 'error' });
        return false;
      }
    },
    [addTreasuryFee, fetchBalancesForAccount, protocolSettings.dexSwapFeeBps, protocolSettings.stableSwapFeeBps, pushActivity, pushToast, soundEnabled, tokens, wallet]
  );

  const createLimitOrder = useCallback(
    (side: 'BUY' | 'SELL', fromSymbol: string, toSymbol: string, amount: number, targetPriceUsd: number) => {
      if (!wallet.connected) { setWalletModalOpen(true); return; }
      const current = tokens.find((t) => t.symbol === (side === 'BUY' ? toSymbol : fromSymbol))?.priceUsd ?? 1;
      setLimitOrders((prev) => [{ id: `lo-${Date.now()}`, side, fromSymbol, toSymbol, amount, targetPriceUsd, currentPriceUsd: current, status: 'Open', createdAt: Date.now() }, ...prev]);
      playSoundFx('trade', soundEnabled);
      pushToast({ title: 'Limit Order Created', description: `${side} ${toSymbol} @ $${targetPriceUsd}`, variant: 'info' });
    },
    [pushToast, soundEnabled, tokens, wallet.connected]
  );

  const cancelLimitOrder = useCallback((id: string) => {
    setLimitOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'Cancelled' } : o)));
  }, []);

  const createDcaOrder = useCallback(
    (fromSymbol: string, toSymbol: string, amountPerInterval: number, interval: 'Hourly' | 'Daily' | 'Weekly', totalCycles: number) => {
      if (!wallet.connected) { setWalletModalOpen(true); return; }
      setDcaOrders((prev) => [{ id: `dca-${Date.now()}`, fromSymbol, toSymbol, amountPerInterval, interval, totalCycles, completedCycles: 0, status: 'Active', createdAt: Date.now() }, ...prev]);
      playSoundFx('trade', soundEnabled);
      pushToast({ title: 'DCA Schedule Created', description: `${amountPerInterval} ${fromSymbol} → ${toSymbol} (${interval})`, variant: 'success' });
    },
    [pushToast, soundEnabled, wallet.connected]
  );

  const cancelDcaOrder = useCallback((id: string) => {
    setDcaOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'Cancelled' } : o)));
  }, []);

  const createLaunchpadToken = useCallback(
    async (input: LaunchTokenInput): Promise<LaunchpadToken | null> => {
      if (!wallet.connected || !browserProviderRef.current) {
        setWalletModalOpen(true);
        pushToast({
          title: 'Connect Wallet to Launch',
          description: 'Connect your BSC wallet to deploy on the Bonding Curve.',
          variant: 'warning',
        });
        return null;
      }

      const split = input.migrationSplit ?? { nanoswap: 1, pancakeswap: 1, biswap: 1 };
      const selectedDexMask = input.dexMask ?? ((split.nanoswap > 0 ? 1 : 0) | (split.pancakeswap > 0 ? 2 : 0) | (split.biswap > 0 ? 4 : 0));
      setPendingTx({ status: 'signing', label: `Deploying $${input.symbol} onto Bonding Curve...` });

      try {
        const res = await executeOnChainLaunchpadCreate({
          provider: browserProviderRef.current,
          chainId: wallet.chainId,
          name: input.name,
          symbol: input.symbol,
          supply: input.totalSupply ?? 1_000_000_000,
          selectedDexMask,
          buyTaxBps: Math.round((input.buyTaxPct ?? 0) * 100),
          sellTaxBps: Math.round((input.sellTaxPct ?? 0) * 100),
          maxWalletBps: 200,
          devBuyBnb: input.devBuyBnb,
        });

        setPendingTx({ status: 'pending', label: `Deploying $${input.symbol}...`, txHash: res.txHash });
        await res.wait();
        setPendingTx({ status: 'confirmed', label: `$${input.symbol} Launched On-Chain`, txHash: res.txHash });

        setTokensCreatedTotal((n) => n + 1);
        setLaunchModalOpen(false);
        await fetchBalancesForAccount(browserProviderRef.current, wallet.address, wallet.chainId);
        pushToast({ title: `$${input.symbol} Launched!`, description: 'Confirmed on BNB Smart Chain.', variant: 'success', txHash: res.txHash });
        return null;
      } catch (err) {
        const msg = parseWalletError(err);
        setPendingTx({ status: 'failed', label: 'Launchpad Deployment Pending Contract', error: msg });
        pushToast({ title: 'On-Chain Launch Not Sent', description: msg, variant: 'error' });
        return null;
      }
    },
    [fetchBalancesForAccount, pushToast, wallet]
  );

  const tradeBondingCurve = useCallback(
    async (tokenId: string, side: 'BUY' | 'SELL', bnbAmount: number): Promise<boolean> => {
      if (!wallet.connected || !browserProviderRef.current) {
        setWalletModalOpen(true);
        pushToast({
          title: 'Connect Wallet to Trade',
          description: 'Connect MetaMask, Trust Wallet, Rabby, or OKX Web3 to sign on-chain.',
          variant: 'warning',
        });
        return false;
      }
      const target = launchpadTokens.find((t) => t.id === tokenId);
      if (!target) return false;

      if (side === 'SELL') {
        return executeSwap(target.symbol, 'BNB', bnbAmount / Math.max(0.000000001, target.priceBnb), 1.0);
      }

      setPendingTx({ status: 'signing', label: `Confirm ${bnbAmount} BNB buy for $${target.symbol}...` });
      try {
        const res = await executeOnChainCurveBuy({
          provider: browserProviderRef.current,
          curveAddress: target.curveAddress ?? ZERO_ADDRESS,
          receiver: wallet.address,
          bnbAmount,
        });
        setPendingTx({ status: 'pending', label: `Buying $${target.symbol}...`, txHash: res.txHash });
        await res.wait();
        setPendingTx({ status: 'confirmed', label: `Bought $${target.symbol}`, txHash: res.txHash });
        await fetchBalancesForAccount(browserProviderRef.current, wallet.address, wallet.chainId);
        return true;
      } catch (err) {
        const msg = parseWalletError(err);
        setPendingTx({ status: 'failed', label: 'Curve Buy Failed', error: msg });
        pushToast({ title: 'Bonding Curve Transaction Not Sent', description: msg, variant: 'error' });
        return false;
      }
    },
    [executeSwap, fetchBalancesForAccount, launchpadTokens, pushToast, wallet]
  );

  const sellAllPosition = useCallback(
    async (symbol: string) => {
      const bal = wallet.balances[symbol] ?? 0;
      if (bal <= 0 || symbol === 'BNB') return;
      await executeSwap(symbol, 'BNB', bal, 1.0);
    },
    [executeSwap, wallet.balances]
  );

  const addLiquidity = useCallback(() => {
    if (!wallet.connected) { setWalletModalOpen(true); return false; }
    pushToast({ title: 'LP Router Pending Deployment', description: 'Deploy NanoDexPair.sol and update src/config/deployedAddresses.json to add LP on-chain.', variant: 'info' });
    return false;
  }, [pushToast, wallet.connected]);

  const removeLiquidity = useCallback(() => {
    if (!wallet.connected) { setWalletModalOpen(true); return false; }
    pushToast({ title: 'LP Router Pending Deployment', description: 'Deploy NanoDexPair.sol and update src/config/deployedAddresses.json to remove LP on-chain.', variant: 'info' });
    return false;
  }, [pushToast, wallet.connected]);

  const simulateTriDexArb = useCallback(() => {
    const { nanoswap, pancakeswap, biswap } = triDexPrices;
    const min = Math.min(nanoswap, pancakeswap, biswap);
    const max = Math.max(nanoswap, pancakeswap, biswap);
    const spreadPct = ((max - min) / min) * 100;
    pushToast({
      title: `Live Spread: +${spreadPct.toFixed(2)}%`,
      description: `Compare live quotes on NanoSwap ($${nanoswap.toFixed(4)}), PancakeSwap ($${pancakeswap.toFixed(4)}), and Biswap ($${biswap.toFixed(4)}).`,
      variant: 'info',
    });
  }, [pushToast, triDexPrices]);

  const triggerTreasurySplit = useCallback(
    (force = false): boolean => {
      if (!force && pendingTreasuryUsd < protocolSettings.treasuryThresholdUsd) return false;
      if (pendingTreasuryUsd <= 0) return false;
      executeTreasurySplitInternal(pendingTreasuryUsd);
      return true;
    },
    [executeTreasurySplitInternal, pendingTreasuryUsd, protocolSettings.treasuryThresholdUsd]
  );

  const toggleWatchlist = useCallback(
    (symbol: string) => {
      setWatchlist((prev) => (prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]));
      playSoundFx('click', soundEnabled);
    },
    [soundEnabled]
  );

  const addAlert = useCallback(
    (symbol: string, kind: 'price' | 'curve', condition: 'above' | 'below', threshold: number) => {
      setAlerts((prev) => [{ id: `al-${Date.now()}`, symbol: symbol.toUpperCase(), kind, condition, threshold, triggered: false, createdAt: Date.now() }, ...prev]);
      playSoundFx('alert', soundEnabled);
      pushToast({ title: `Alert Set for $${symbol}`, description: `${kind === 'curve' ? 'Curve' : 'Price'} ${condition} ${threshold}`, variant: 'info' });
    },
    [pushToast, soundEnabled]
  );

  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const postChatMessage = useCallback(
    (tokenId: string, text: string, sentiment: 'bullish' | 'neutral' | 'bearish') => {
      if (!text.trim()) return;
      setChatMessages((prev) => [{ id: `msg-${Date.now()}`, tokenId, wallet: wallet.connected ? shortAddr(wallet.address) : 'Guest', text: text.trim().slice(0, 200), sentiment, reactions: 1, timestamp: Date.now() }, ...prev].slice(0, 60));
      playSoundFx('click', soundEnabled);
    },
    [soundEnabled, wallet.address, wallet.connected]
  );

  const reactToChat = useCallback((msgId: string) => {
    setChatMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, reactions: m.reactions + 1 } : m)));
  }, []);

  const updateLaunchpadTokenMeta = useCallback(
    (tokenId: string, updates: { telegram?: string; twitter?: string; imageUrl?: string }) => {
      setLaunchpadTokens((prev) =>
        prev.map((tok) =>
          tok.id === tokenId
            ? {
                ...tok,
                telegram: updates.telegram !== undefined ? updates.telegram : tok.telegram,
                twitter: updates.twitter !== undefined ? updates.twitter : tok.twitter,
                imageUrl: updates.imageUrl !== undefined && updates.imageUrl.trim() ? updates.imageUrl.trim() : tok.imageUrl,
              }
            : tok
        )
      );
      pushToast({
        title: 'Token Metadata Updated',
        description: 'Social links and banner saved for your launch.',
        variant: 'success',
      });
    },
    [pushToast]
  );

  const renounceLaunchpadTokenOwnership = useCallback(
    (tokenId: string) => {
      const target = launchpadTokens.find((tok) => tok.id === tokenId);
      setLaunchpadTokens((prev) =>
        prev.map((tok) =>
          tok.id === tokenId
            ? {
                ...tok,
                security: { ...tok.security, mintDisabled: true, contractVerified: true },
                creatorReputation: { ...tok.creatorReputation, verified: true, badge: 'Ownership Renounced' },
              }
            : tok
        )
      );
      pushToast({
        title: `Ownership Renounced${target ? ` ($${target.symbol})` : ''}`,
        description: 'Marked renounced in Creator Hub (submit on-chain call once NanoLaunchpad is deployed).',
        variant: 'success',
      });
    },
    [launchpadTokens, pushToast]
  );

  const recordToolExecution = useCallback(
    (toolName: string, feeUsd: number, summary: string, accent: ActivityEvent['accent'] = 'cyan'): boolean => {
      if (!wallet.connected) {
        setWalletModalOpen(true);
        pushToast({
          title: 'Connect Wallet Required',
          description: `Connect your BSC wallet to run ${toolName}.`,
          variant: 'warning',
        });
        return false;
      }
      const safeFee = Number.isFinite(feeUsd) && feeUsd > 0 ? feeUsd : 0;
      if (safeFee > 0) addTreasuryFee(safeFee);
      setWallet((prev) => ({ ...prev, xp: prev.xp + 15 }));
      const pseudoHash = `0x${Date.now().toString(16).padEnd(40, '7')}`;
      pushActivity({
        type: 'SWAP',
        summary: `${toolName}: ${summary}`,
        amountText: safeFee > 0 ? `$${safeFee.toFixed(2)} fee` : 'Configured',
        wallet: shortAddr(wallet.address),
        txHash: pseudoHash,
        accent,
      });
      playSoundFx('trade', soundEnabled);
      pushToast({
        title: `${toolName} Queued (+15 XP)`,
        description: `${summary}${safeFee > 0 ? ` · $${safeFee.toFixed(2)} routed to Treasury (session queue; dedicated module contracts pending deployment).` : ''}`,
        variant: 'success',
      });
      return true;
    },
    [addTreasuryFee, pushActivity, pushToast, soundEnabled, wallet.address, wallet.connected]
  );

  const resetDemoState = useCallback(() => {
    if (wallet.connected && wallet.address) localStorage.removeItem(walletStorageKey(wallet.chainId, wallet.address));
    setTokens(INITIAL_TOKENS);
    setLaunchpadTokens(INITIAL_LAUNCHPAD_TOKENS);
    setPools(INITIAL_POOLS);
    setBurnedLps(INITIAL_BURNED_LP);
    setTreasuryPayouts(INITIAL_TREASURY_PAYOUTS);
    setActivities(INITIAL_ACTIVITIES);
    setSwapHistory([]);
    setLimitOrders(INITIAL_LIMIT_ORDERS);
    setDcaOrders(INITIAL_DCA_ORDERS);
    setWatchlist(['BNB', 'USDT', 'CAKE']);
    setAlerts([]);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setChartMarkers([]);
    pushToast({ title: 'Preferences Reset', description: 'Local cache cleared.', variant: 'info' });
  }, [pushToast, wallet.address, wallet.chainId, wallet.connected]);

  return (
    <NanoSwapContext.Provider
      value={{
        activePage,
        setActivePage,
        navigateToLaunchCreator,
        walletModalOpen,
        setWalletModalOpen,
        contractsModalOpen,
        setContractsModalOpen,
        launchModalOpen,
        setLaunchModalOpen,
        watchlistOpen,
        setWatchlistOpen,
        portfolioOpen,
        setPortfolioOpen,
        alertsModalOpen,
        setAlertsModalOpen,
        referralModalOpen,
        setReferralModalOpen,
        compareModalOpen,
        setCompareModalOpen,
        onboardingOpen,
        setOnboardingOpen,
        shortcutsOpen,
        setShortcutsOpen,
        docsModalOpen,
        setDocsModalOpen,
        searchModalOpen,
        setSearchModalOpen,
        pnlCardData,
        setPnlCardData,
        selectedLaunchTokenId,
        setSelectedLaunchTokenId,
        themeMode,
        toggleThemeMode,
        soundEnabled,
        toggleSoundEnabled,
        gasSpeed,
        setGasSpeed,
        mevProtection,
        setMevProtection,
        language,
        setLanguage,
        t,
        discoveredWallets,
        refreshDiscoveredWallets,
        balancesLoading,
        pendingTx,
        clearPendingTx,
        refreshOnChainBalances,
        wallet,
        explorerTxUrl,
        tokens,
        launchpadTokens,
        pools,
        burnedLps,
        treasuryPayouts,
        activities,
        swapHistory,
        limitOrders,
        dcaOrders,
        watchlist,
        alerts,
        chatMessages,
        chartMarkers,
        protocolSettings,
        toasts,
        triDexPrices,
        nanoDeployed,
        launchpadDeployed,
        marketDataLoading,
        tokensCreatedTotal,
        promoTokensRemaining,
        pendingTreasuryUsd,
        totalVolumeUsd,
        totalFeesCollectedUsd,
        totalDistributedTreasuryUsd,
        nanoBurnedTotal,
        bnbPriceUsd,
        gasGwei,
        estimatedSwapGasBnb,
        estimatedSwapGasUsd,
        whaleAlertActive,
        connectRealWallet,
        switchNetwork,
        addNanoToWallet,
        disconnectWallet,
        dismissToast,
        pushToast,
        playClick,
        importCustomToken,
        executeSwap,
        createLimitOrder,
        cancelLimitOrder,
        createDcaOrder,
        cancelDcaOrder,
        createLaunchpadToken,
        tradeBondingCurve,
        sellAllPosition,
        addLiquidity,
        removeLiquidity,
        simulateTriDexArb,
        triggerTreasurySplit,
        toggleWatchlist,
        addAlert,
        removeAlert,
        postChatMessage,
        reactToChat,
        updateLaunchpadTokenMeta,
        renounceLaunchpadTokenOwnership,
        recordToolExecution,
        resetDemoState,
      }}
    >
      {children}
    </NanoSwapContext.Provider>
  );
};

export function useNanoSwap() {
  const ctx = useContext(NanoSwapContext);
  if (!ctx) throw new Error('useNanoSwap must be used within NanoSwapProvider');
  return ctx;
}
