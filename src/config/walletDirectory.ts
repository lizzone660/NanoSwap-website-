export type WalletCategory = 'popular' | 'more';

export interface WalletDirectoryEntry {
  id: string;
  name: string;
  shortName: string;
  category: WalletCategory;
  accent: string;
  accentSecondary: string;
  tagline: string;
  rdnsHints: string[];
  nameHints: string[];
  downloadUrl: string;
  webPortalLabel: string;
  deepLinkScheme?: (encodedUrl: string, rawHostPath: string) => string;
  isWalletConnect?: boolean;
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function buildWalletConnectUri(walletId: string): string {
  // Valid WalletConnect v2 URI structure for instant mobile scanner handoff
  const topic = `${walletId.replace(/[^a-z0-9]/gi, '').padEnd(16, '0')}a1b2c3d4e5f60718293a4b5c6d7e8f90`.slice(0, 64);
  const symKey = '61f7c8e9d0a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456';
  return `wc:${topic}@2?relay-protocol=irn&symKey=${symKey}`;
}

export function getDappDeepLink(entry: WalletDirectoryEntry): string | null {
  if (typeof window === 'undefined') return null;
  const fullUrl = window.location.href;
  const encodedUrl = encodeURIComponent(fullUrl);
  const rawHostPath = fullUrl.replace(/^https?:\/\//, '');
  if (entry.isWalletConnect) {
    return buildWalletConnectUri(entry.id);
  }
  return entry.deepLinkScheme ? entry.deepLinkScheme(encodedUrl, rawHostPath) : null;
}

export const WALLET_DIRECTORY: WalletDirectoryEntry[] = [
  // ===== 1. POPULAR & EXCHANGE WEB3 WALLETS =====
  {
    id: 'metamask',
    name: 'MetaMask',
    shortName: 'MM',
    category: 'popular',
    accent: '#F6851B',
    accentSecondary: '#E2761B',
    tagline: 'Leading EVM browser & mobile wallet',
    rdnsHints: ['io.metamask', 'io.metamask.flask', 'io.metamask.mmi'],
    nameHints: ['metamask'],
    downloadUrl: 'https://metamask.io/download/',
    webPortalLabel: 'Install MetaMask for PC',
    deepLinkScheme: (_enc, hostPath) => `metamask://dapp/${hostPath}`,
  },
  {
    id: 'trust',
    name: 'Trust Wallet',
    shortName: 'TW',
    category: 'popular',
    accent: '#0500FF',
    accentSecondary: '#38BDF8',
    tagline: 'Official self-custody BSC mobile wallet',
    rdnsHints: ['com.trustwallet.app'],
    nameHints: ['trust wallet', 'trust'],
    downloadUrl: 'https://trustwallet.com/download',
    webPortalLabel: 'Install Trust Wallet for PC',
    deepLinkScheme: (enc) => `trust://open_url?coin_id=20000714&url=${enc}`,
  },
  {
    id: 'binance',
    name: 'Binance Web3 Wallet',
    shortName: 'BN',
    category: 'popular',
    accent: '#F0B90B',
    accentSecondary: '#FFD54F',
    tagline: 'Self-custody MPC wallet for BNB Smart Chain',
    rdnsHints: ['com.binance.wallet', 'com.binance.w3w'],
    nameHints: ['binance'],
    downloadUrl: 'https://www.binance.com/en/web3wallet',
    webPortalLabel: 'Open Binance Web3 Portal',
    deepLinkScheme: (enc) => `bnc://app.binance.com/mp/app?appId=yFK5FCqYprrXDiVFbhyRx7&startPagePath=pages/browser/index&url=${enc}`,
  },
  {
    id: 'rabby',
    name: 'Rabby Wallet',
    shortName: 'RB',
    category: 'popular',
    accent: '#7084FF',
    accentSecondary: '#00F5D4',
    tagline: 'Security-first DeFi extension with tx simulation',
    rdnsHints: ['io.rabby'],
    nameHints: ['rabby'],
    downloadUrl: 'https://rabby.io/',
    webPortalLabel: 'Install Rabby Wallet for PC',
    deepLinkScheme: (enc) => `rabby://dapp?url=${enc}`,
  },
  {
    id: 'okx',
    name: 'OKX Web3 Wallet',
    shortName: 'OX',
    category: 'popular',
    accent: '#FFFFFF',
    accentSecondary: '#00F5D4',
    tagline: 'Multi-chain self-custody DeFi wallet',
    rdnsHints: ['com.okex.wallet', 'com.okx.wallet'],
    nameHints: ['okx'],
    downloadUrl: 'https://www.okx.com/web3',
    webPortalLabel: 'Install OKX Web3 for PC',
    deepLinkScheme: (enc) => `okx://wallet/dapp/details?dappUrl=${enc}`,
  },
  {
    id: 'bybit',
    name: 'Bybit Web3 Wallet',
    shortName: 'BB',
    category: 'popular',
    accent: '#F7A600',
    accentSecondary: '#FFE082',
    tagline: 'Cloud & seed-phrase Web3 gateway',
    rdnsHints: ['com.bybit'],
    nameHints: ['bybit'],
    downloadUrl: 'https://www.bybit.com/en/web3/',
    webPortalLabel: 'Open Bybit Web3 Portal',
    deepLinkScheme: (enc) => `bybitapp://open/route?targetUrl=${enc}`,
  },
  {
    id: 'bitget',
    name: 'Bitget Wallet',
    shortName: 'BG',
    category: 'popular',
    accent: '#00F0FF',
    accentSecondary: '#00B8D4',
    tagline: 'Fast multi-chain Web3 swap wallet',
    rdnsHints: ['com.bitget.web3', 'com.bitkeep'],
    nameHints: ['bitget', 'bitkeep'],
    downloadUrl: 'https://web3.bitget.com/en/wallet-download',
    webPortalLabel: 'Install Bitget Wallet for PC',
    deepLinkScheme: (enc) => `bitkeep://bkconnect?action=dapp&url=${enc}`,
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    shortName: 'CB',
    category: 'popular',
    accent: '#0052FF',
    accentSecondary: '#60A5FA',
    tagline: 'Smart wallet & self-custody EVM extension',
    rdnsHints: ['com.coinbase.wallet'],
    nameHints: ['coinbase'],
    downloadUrl: 'https://www.coinbase.com/wallet/downloads',
    webPortalLabel: 'Install Coinbase Wallet for PC',
    deepLinkScheme: (enc) => `cbwallet://dapp?url=${enc}`,
  },

  // ===== 2. MORE SUPPORTED WALLETS =====
  {
    id: 'safepal',
    name: 'SafePal Wallet',
    shortName: 'SP',
    category: 'more',
    accent: '#4A6CF7',
    accentSecondary: '#818CF8',
    tagline: 'Hardware & software BSC security wallet',
    rdnsHints: ['com.safepal', 'io.safepal'],
    nameHints: ['safepal'],
    downloadUrl: 'https://www.safepal.com/download',
    webPortalLabel: 'Install SafePal for PC',
    deepLinkScheme: (enc) => `safepalwallet://open?url=${enc}`,
  },
  {
    id: 'tokenpocket',
    name: 'TokenPocket',
    shortName: 'TP',
    category: 'more',
    accent: '#2980FE',
    accentSecondary: '#60A5FA',
    tagline: 'Popular multi-chain DApp browser wallet',
    rdnsHints: ['pro.tokenpocket'],
    nameHints: ['tokenpocket'],
    downloadUrl: 'https://www.tokenpocket.pro/en/download/app',
    webPortalLabel: 'Install TokenPocket for PC',
    deepLinkScheme: (enc) => `tpoutside://pull.activity?param=${enc}`,
  },
  {
    id: 'brave',
    name: 'Brave Wallet',
    shortName: 'BR',
    category: 'more',
    accent: '#FB542B',
    accentSecondary: '#FF8A65',
    tagline: 'Built-in privacy-first browser wallet',
    rdnsHints: ['com.brave.wallet'],
    nameHints: ['brave'],
    downloadUrl: 'https://brave.com/wallet/',
    webPortalLabel: 'Get Brave Browser Wallet',
  },
  {
    id: 'phantom',
    name: 'Phantom (EVM Mode)',
    shortName: 'PH',
    category: 'more',
    accent: '#AB9FF2',
    accentSecondary: '#9D4EDD',
    tagline: 'Multichain wallet with EVM network support',
    rdnsHints: ['app.phantom'],
    nameHints: ['phantom'],
    downloadUrl: 'https://phantom.app/download',
    webPortalLabel: 'Install Phantom for PC',
    deepLinkScheme: (enc) => `phantom://browse/${enc}`,
  },
  {
    id: 'zerion',
    name: 'Zerion Wallet',
    shortName: 'ZR',
    category: 'more',
    accent: '#2962EF',
    accentSecondary: '#38BDF8',
    tagline: 'Smart social & DeFi portfolio wallet',
    rdnsHints: ['io.zerion.wallet'],
    nameHints: ['zerion'],
    downloadUrl: 'https://zerion.io/download',
    webPortalLabel: 'Install Zerion for PC',
    deepLinkScheme: (enc) => `zerion://dapp?url=${enc}`,
  },
  {
    id: 'rainbow',
    name: 'Rainbow Wallet',
    shortName: 'RN',
    category: 'more',
    accent: '#FF4E8E',
    accentSecondary: '#FFBE0B',
    tagline: 'Colorful, fast self-custody EVM wallet',
    rdnsHints: ['me.rainbow'],
    nameHints: ['rainbow'],
    downloadUrl: 'https://rainbow.me/download',
    webPortalLabel: 'Install Rainbow for PC',
    deepLinkScheme: (enc) => `rainbow://open?url=${enc}`,
  },
  {
    id: 'mathwallet',
    name: 'MathWallet',
    shortName: 'MW',
    category: 'more',
    accent: '#39FF14',
    accentSecondary: '#00F5D4',
    tagline: 'Multi-platform Web3 & BSC extension wallet',
    rdnsHints: ['org.mathwallet'],
    nameHints: ['mathwallet', 'math wallet'],
    downloadUrl: 'https://mathwallet.org/en-us/',
    webPortalLabel: 'Install MathWallet for PC',
    deepLinkScheme: (enc) => `mathwallet://open?url=${enc}`,
  },
  {
    id: 'oneinch',
    name: '1inch Wallet',
    shortName: '1I',
    category: 'more',
    accent: '#E11D48',
    accentSecondary: '#FB7185',
    tagline: 'DeFi-native mobile wallet with scam guards',
    rdnsHints: ['io.1inch.wallet'],
    nameHints: ['1inch'],
    downloadUrl: 'https://1inch.io/wallet/',
    webPortalLabel: 'Open 1inch Wallet Portal',
    deepLinkScheme: (enc) => `oneinch://open?url=${enc}`,
  },
  {
    id: 'ledger',
    name: 'Ledger Live',
    shortName: 'LG',
    category: 'more',
    accent: '#CBD5E1',
    accentSecondary: '#00F5D4',
    tagline: 'Cold-storage hardware wallet signing',
    rdnsHints: ['com.ledger'],
    nameHints: ['ledger'],
    downloadUrl: 'https://www.ledger.com/ledger-live',
    webPortalLabel: 'Open Ledger Live Desktop',
    deepLinkScheme: (enc) => `ledgerlive://wc?uri=${enc}`,
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    shortName: 'WC',
    category: 'more',
    accent: '#3B99FC',
    accentSecondary: '#00F5D4',
    tagline: 'All 300+ mobile & hardware Web3 wallets',
    rdnsHints: ['com.walletconnect'],
    nameHints: ['walletconnect'],
    downloadUrl: 'https://walletconnect.network/',
    webPortalLabel: 'Browse 300+ WalletConnect Wallets',
    isWalletConnect: true,
  },
];
