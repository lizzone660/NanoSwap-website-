import { BrowserProvider, Contract, formatUnits, parseUnits, isAddress } from 'ethers';
import deployedAddresses from '../config/deployedAddresses.json';
import { WalletDirectoryEntry } from '../config/walletDirectory';
import { NANO_LAUNCHPAD_ABI } from '../abi/launchpad';
import { NANO_BONDING_CURVE_ABI } from '../abi/bondingCurve';
import { NANO_DEX_ROUTER_ABI, ERC20_ABI } from '../abi/dex';

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

export type SupportedChainId = 56 | 97;

export interface ChainConfig {
  chainName: string;
  explorerUrl: string;
  rpcUrl: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  wbnb: string;
  usdt: string;
  usdc: string;
  cake: string;
  eth: string;
  btcb: string;
  nanoToken: string;
  nanoRouter: string;
  nanoDexRouter?: string;
  nanoDexFactory?: string;
  v2?: { defiVaultsV2: string; socialFiV2: string; commerceB2BV2: string };
  nanoLaunchpad: string;
  fallbackDexRouter: string;
}

export const CHAINS: Record<SupportedChainId, ChainConfig> = deployedAddresses as unknown as Record<
  SupportedChainId,
  ChainConfig
>;

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
  isMetaMask?: boolean;
  isTrust?: boolean;
  isTrustWallet?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isBinance?: boolean;
  isBitKeep?: boolean;
  isBitget?: boolean;
  isBybit?: boolean;
  isBraveWallet?: boolean;
  isSafePal?: boolean;
  isTokenPocket?: boolean;
  isPhantom?: boolean;
  isZerion?: boolean;
  isRainbow?: boolean;
  isMathWallet?: boolean;
  isOneInchIOSWallet?: boolean;
}

export interface DiscoveredWallet {
  uuid: string;
  name: string;
  rdns: string;
  icon?: string;
  provider: Eip1193Provider;
}



const ROUTER_ABI = NANO_DEX_ROUTER_ABI;



declare global {
  interface Window {
    ethereum?: Eip1193Provider & { providers?: Eip1193Provider[] };
    BinanceChain?: Eip1193Provider;
    okxwallet?: Eip1193Provider;
    trustwallet?: Eip1193Provider;
    bitkeep?: { ethereum?: Eip1193Provider };
    safepalProvider?: Eip1193Provider;
    bybitWallet?: Eip1193Provider;
    phantom?: { ethereum?: Eip1193Provider };
    rabby?: Eip1193Provider;
    coinbaseWallet?: Eip1193Provider;
  }
}

export function getChainConfig(chainId: number): ChainConfig {
  return chainId === 97 ? CHAINS[97] : CHAINS[56];
}

export function getExplorerTxUrl(chainId: number, txHash: string): string {
  return `${getChainConfig(chainId).explorerUrl}/tx/${txHash}`;
}

export function getExplorerAddressUrl(chainId: number, address: string): string {
  return `${getChainConfig(chainId).explorerUrl}/address/${address}`;
}

function classifyProvider(p: Eip1193Provider): Array<{ name: string; rdns: string; p: Eip1193Provider }> {
  const out: Array<{ name: string; rdns: string; p: Eip1193Provider }> = [];
  if (p.isRabby) out.push({ name: 'Rabby Wallet', rdns: 'io.rabby', p });
  if (p.isTrust || p.isTrustWallet) out.push({ name: 'Trust Wallet', rdns: 'com.trustwallet.app', p });
  if (p.isBinance) out.push({ name: 'Binance Web3 Wallet', rdns: 'com.binance.wallet', p });
  if (p.isOkxWallet || p.isOKExWallet) out.push({ name: 'OKX Web3 Wallet', rdns: 'com.okex.wallet', p });
  if (p.isBybit) out.push({ name: 'Bybit Web3 Wallet', rdns: 'com.bybit', p });
  if (p.isBitKeep || p.isBitget) out.push({ name: 'Bitget Wallet', rdns: 'com.bitget.web3', p });
  if (p.isCoinbaseWallet) out.push({ name: 'Coinbase Wallet', rdns: 'com.coinbase.wallet', p });
  if (p.isSafePal) out.push({ name: 'SafePal Wallet', rdns: 'com.safepal', p });
  if (p.isTokenPocket) out.push({ name: 'TokenPocket', rdns: 'pro.tokenpocket', p });
  if (p.isBraveWallet) out.push({ name: 'Brave Wallet', rdns: 'com.brave.wallet', p });
  if (p.isPhantom) out.push({ name: 'Phantom (EVM Mode)', rdns: 'app.phantom', p });
  if (p.isZerion) out.push({ name: 'Zerion Wallet', rdns: 'io.zerion.wallet', p });
  if (p.isRainbow) out.push({ name: 'Rainbow Wallet', rdns: 'me.rainbow', p });
  if (p.isMathWallet) out.push({ name: 'MathWallet', rdns: 'org.mathwallet', p });
  if (p.isOneInchIOSWallet) out.push({ name: '1inch Wallet', rdns: 'io.1inch.wallet', p });
  // Only classify as MetaMask if it isn't a clone masquerading with isMetaMask
  if (
    p.isMetaMask &&
    !p.isRabby &&
    !p.isBraveWallet &&
    !p.isTrust &&
    !p.isOkxWallet &&
    !p.isBitKeep &&
    !p.isTokenPocket &&
    !p.isSafePal &&
    !p.isPhantom
  ) {
    out.push({ name: 'MetaMask', rdns: 'io.metamask', p });
  }
  return out;
}

/**
 * Discover installed browser & mobile Web3 wallets via EIP-6963 + comprehensive window globals
 */
export function discoverInjectedWallets(): Promise<DiscoveredWallet[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve([]);
      return;
    }

    const map = new Map<string, DiscoveredWallet>();
    const add = (wallet: DiscoveredWallet) => {
      const key = wallet.rdns || wallet.name.toLowerCase();
      const existing = map.get(key);
      if (!existing || existing.provider !== wallet.provider) map.set(key, wallet);
    };

    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<{
        info: { uuid: string; name: string; rdns: string; icon?: string };
        provider: Eip1193Provider;
      }>).detail;
      if (!detail?.provider?.request || !detail.info?.name) return;
      add({
        uuid: detail.info.uuid || detail.info.name,
        name: detail.info.name,
        rdns: detail.info.rdns || '',
        icon: detail.info.icon,
        provider: detail.provider,
      });
    };

    // Subscribe before requesting announcements; EIP-6963 providers answer asynchronously.
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    const collectLegacyProviders = () => {
      const candidates: Array<{ name: string; rdns: string; p: Eip1193Provider }> = [];
      const ethereum = window.ethereum;
      if (ethereum?.providers?.length) {
        for (const provider of ethereum.providers) {
          const classified = classifyProvider(provider);
          candidates.push(...(classified.length ? classified : [{
            name: 'Injected Web3 Wallet', rdns: 'eip1193.injected', p: provider,
          }]));
        }
      } else if (ethereum?.request) {
        const classified = classifyProvider(ethereum);
        candidates.push(...(classified.length ? classified : [{
          name: 'Injected Web3 Wallet', rdns: 'eip1193.injected', p: ethereum,
        }]));
      }
      if (window.rabby) candidates.push({ name: 'Rabby Wallet', rdns: 'io.rabby', p: window.rabby });
      if (window.coinbaseWallet) candidates.push({ name: 'Coinbase Wallet', rdns: 'com.coinbase.wallet', p: window.coinbaseWallet });
      if (window.trustwallet) candidates.push({ name: 'Trust Wallet', rdns: 'com.trustwallet.app', p: window.trustwallet });
      if (window.okxwallet) candidates.push({ name: 'OKX Web3 Wallet', rdns: 'com.okx.wallet', p: window.okxwallet });
      if (window.BinanceChain) candidates.push({ name: 'Binance Web3 Wallet', rdns: 'com.binance.wallet', p: window.BinanceChain });
      if (window.bitkeep?.ethereum) candidates.push({ name: 'Bitget Wallet', rdns: 'com.bitget.web3', p: window.bitkeep.ethereum });
      if (window.safepalProvider) candidates.push({ name: 'SafePal Wallet', rdns: 'com.safepal', p: window.safepalProvider });
      if (window.bybitWallet) candidates.push({ name: 'Bybit Web3 Wallet', rdns: 'com.bybit', p: window.bybitWallet });
      if (window.phantom?.ethereum) candidates.push({ name: 'Phantom (EVM Mode)', rdns: 'app.phantom', p: window.phantom.ethereum });

      for (const candidate of candidates) {
        add({ uuid: candidate.rdns, name: candidate.name, rdns: candidate.rdns, provider: candidate.p });
      }
    };

    // Legacy injected providers are usable immediately; the short EIP-6963 window
    // only allows extensions that announce after the request event to be included.
    collectLegacyProviders();
    window.setTimeout(() => {
      collectLegacyProviders();
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      resolve(Array.from(map.values()));
    }, 250);
  });
}

export interface DappMetadata {
  name: string;
  description: string;
  url: string;
  icons: string[];
}

export function getDappMetadata(): DappMetadata {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nanoswap.app';
  return {
    name: 'NanoSwap',
    description: 'Non-custodial decentralized trading and token launchpad on BNB Smart Chain.',
    url: origin,
    icons: [new URL('/favicon.svg', origin).toString()],
  };
}

export function getWalletConnectProjectId(): string | null {
  const candidate = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim();
  return candidate && /^[a-f0-9]{32}$/i.test(candidate) ? candidate : null;
}

export function matchDiscoveredWallet(
  entry: WalletDirectoryEntry,
  discovered: DiscoveredWallet[]
): DiscoveredWallet | undefined {
  if (entry.isWalletConnect) return undefined;
  return discovered.find((d) => {
    const rdns = d.rdns.toLowerCase();
    const name = d.name.toLowerCase();
    if (entry.rdnsHints.some((h) => rdns === h.toLowerCase() || rdns.includes(h.toLowerCase()))) return true;
    if (entry.nameHints.some((h) => name.includes(h.toLowerCase()))) return true;
    return false;
  });
}

export async function connectEip1193Wallet(
  rawProvider: Eip1193Provider
): Promise<{ address: string; chainId: number; provider: BrowserProvider }> {
  const accounts = (await rawProvider.request({ method: 'eth_requestAccounts' })) as string[];
  if (!accounts || !accounts[0]) {
    throw new Error('No account returned by wallet.');
  }
  const chainHex = (await rawProvider.request({ method: 'eth_chainId' })) as string;
  const chainId = parseInt(chainHex, 16);
  const provider = new BrowserProvider(rawProvider);
  return {
    address: accounts[0],
    chainId,
    provider,
  };
}

export async function switchToBscChain(
  rawProvider: Eip1193Provider,
  targetChainId: SupportedChainId
): Promise<boolean> {
  const hexChain = `0x${targetChainId.toString(16)}`;
  const cfg = getChainConfig(targetChainId);
  try {
    await rawProvider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: hexChain }],
    });
    return true;
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await rawProvider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: hexChain,
            chainName: cfg.chainName,
            rpcUrls: [cfg.rpcUrl],
            blockExplorerUrls: [cfg.explorerUrl],
            nativeCurrency: cfg.nativeCurrency,
          },
        ],
      });
      return true;
    }
    throw err;
  }
}

export async function addNanoTokenToWallet(
  rawProvider: Eip1193Provider,
  chainId: number
): Promise<boolean> {
  const cfg = getChainConfig(chainId);
  const tokenAddress =
    cfg.nanoToken && cfg.nanoToken !== ZERO_ADDRESS
      ? cfg.nanoToken
      : cfg.usdt;
  const isPlaceholder = !cfg.nanoToken || cfg.nanoToken === ZERO_ADDRESS;
  if (isPlaceholder) {
    throw new Error('$NANO contract address is pending mainnet deployment in src/config/deployedAddresses.json.');
  }
  const added = (await rawProvider.request({
    method: 'wallet_watchAsset',
    params: {
      type: 'ERC20',
      options: {
        address: tokenAddress,
        symbol: 'NANO',
        decimals: 18,
      },
    },
  })) as boolean;
  return Boolean(added);
}

export async function fetchNativeBnbBalance(provider: BrowserProvider, address: string): Promise<number> {
  const raw = await provider.getBalance(address);
  return Number(formatUnits(raw, 18));
}

export async function fetchTokenBalance(
  provider: BrowserProvider,
  tokenAddress: string,
  ownerAddress: string,
  decimals = 18
): Promise<number> {
  if (!tokenAddress || tokenAddress === ZERO_ADDRESS || !isAddress(tokenAddress)) return 0;
  try {
    const contract = new Contract(tokenAddress, ERC20_ABI, provider);
    const raw = (await contract.balanceOf(ownerAddress)) as bigint;
    return Number(formatUnits(raw, decimals));
  } catch {
    return 0;
  }
}

export async function fetchTokenMetadata(
  provider: BrowserProvider,
  tokenAddress: string
): Promise<{ name: string; symbol: string; decimals: number } | null> {
  if (!isAddress(tokenAddress)) return null;
  try {
    const contract = new Contract(tokenAddress, ERC20_ABI, provider);
    const [name, symbol, decimals] = await Promise.all([
      contract.name() as Promise<string>,
      contract.symbol() as Promise<string>,
      contract.decimals() as Promise<bigint>,
    ]);
    return { name, symbol, decimals: Number(decimals) };
  } catch {
    return null;
  }
}

export async function fetchLiveGasGwei(provider: BrowserProvider): Promise<number> {
  try {
    const feeData = await provider.getFeeData();
    const gp = feeData.gasPrice ?? 1_000_000_000n;
    return Number(Number(formatUnits(gp, 'gwei')).toFixed(2));
  } catch {
    return 1.0;
  }
}

export function estimateGasCostBnb(gasUnits: number, gasGwei: number): number {
  return (gasUnits * gasGwei * 1e-9);
}

export function parseWalletError(err: unknown): string {
  const e = err as { code?: string | number; shortMessage?: string; message?: string };
  if (e?.code === 4001 || e?.code === 'ACTION_REJECTED' || e?.code === '4001') {
    return 'Transaction rejected in your wallet.';
  }
  if (e?.code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(e?.message || '')) {
    return 'Insufficient BNB balance to cover amount and gas fee.';
  }
  if (e?.code === 'CALL_EXCEPTION') {
    return e.shortMessage || 'Smart contract call reverted on-chain. Check token balance, liquidity, or slippage.';
  }
  if (e?.code === -32602 || e?.code === '-32602') return 'The wallet rejected the network request. Update your wallet and try again.';
  if (/user rejected|user denied|request rejected/i.test(e?.message || '')) return 'Connection was cancelled in your wallet. You can try again when ready.';
  if (/no ethereum|provider not found|wallet not found/i.test(e?.message || '')) return 'No compatible wallet was detected. Open NanoSwap inside your wallet browser or install a browser wallet.';
  return e?.shortMessage || e?.message || 'Wallet connection failed. Check your wallet and try again.';
}

export interface SwapExecutionParams {
  provider: BrowserProvider;
  userAddress: string;
  chainId: number;
  fromSymbol: string;
  toSymbol: string;
  fromAddress: string;
  toAddress: string;
  fromAmount: number;
  fromDecimals: number;
  estimatedOut: number;
  toDecimals: number;
  slippagePct: number;
}

export async function executeOnChainSwap(params: SwapExecutionParams): Promise<{ txHash: string; wait: () => Promise<unknown> }> {
  const cfg = getChainConfig(params.chainId);
  const signer = await params.provider.getSigner();
  const routerAddress = cfg.nanoDexRouter && cfg.nanoDexRouter !== ZERO_ADDRESS ? cfg.nanoDexRouter : cfg.nanoRouter;
  if (!routerAddress || routerAddress === ZERO_ADDRESS) throw new Error('NanoDexRouter is not deployed/configured for this chain.');
  const router = new Contract(routerAddress, ROUTER_ABI, signer);
  const deadline = Math.floor(Date.now() / 1000) + 60 * 15;

  const isFromBnb = params.fromSymbol === 'BNB' || params.fromSymbol === 'tBNB';
  const isToBnb = params.toSymbol === 'BNB' || params.toSymbol === 'tBNB';

  const safeFromAddr = isFromBnb ? cfg.wbnb : params.fromAddress;
  const safeToAddr = isToBnb ? cfg.wbnb : params.toAddress;

  if (!safeFromAddr || safeFromAddr === ZERO_ADDRESS || !safeToAddr || safeToAddr === ZERO_ADDRESS) {
    throw new Error('This token contract is not yet deployed on the active BSC network.');
  }

  const amountIn = parseUnits(params.fromAmount.toFixed(Math.min(params.fromDecimals, 8)), params.fromDecimals);
  const minOutFloat = Math.max(0, params.estimatedOut * (1 - params.slippagePct / 100));
  const amountOutMin = parseUnits(minOutFloat.toFixed(Math.min(params.toDecimals, 6)), params.toDecimals);

  const path =
    isFromBnb || isToBnb || safeFromAddr.toLowerCase() === cfg.wbnb.toLowerCase() || safeToAddr.toLowerCase() === cfg.wbnb.toLowerCase()
      ? [safeFromAddr, safeToAddr]
      : [safeFromAddr, cfg.wbnb, safeToAddr];

  if (isFromBnb) {
    const tx = await router.swapExactETHForTokens(
      amountOutMin,
      path,
      params.userAddress,
      deadline,
      { value: amountIn }
    );
    return { txHash: tx.hash as string, wait: () => tx.wait() };
  }

  // Approve BEP-20 allowance if required
  const erc20 = new Contract(safeFromAddr, ERC20_ABI, signer);
  const allowance = (await erc20.allowance(params.userAddress, routerAddress)) as bigint;
  if (allowance < amountIn) {
    const approveTx = await erc20.approve(routerAddress, amountIn);
    await approveTx.wait();
  }

  if (isToBnb) {
    const tx = await router.swapExactTokensForETH(
      amountIn,
      amountOutMin,
      path,
      params.userAddress,
      deadline
    );
    return { txHash: tx.hash as string, wait: () => tx.wait() };
  }

  const tx = await router.swapExactTokensForTokens(
    amountIn,
    amountOutMin,
    path,
    params.userAddress,
    deadline
  );
  return { txHash: tx.hash as string, wait: () => tx.wait() };
}

export async function executeOnChainLaunchpadCreate(params: {
  provider: BrowserProvider; chainId: number; name: string; symbol: string; supply: number;
  selectedDexMask: number; buyTaxBps: number; sellTaxBps: number; maxWalletBps: number; devBuyBnb: number;
}): Promise<{ txHash: string; wait: () => Promise<unknown> }> {
  const cfg = getChainConfig(params.chainId);
  if (!cfg.nanoLaunchpad || cfg.nanoLaunchpad === ZERO_ADDRESS) throw new Error('NanoLaunchpad address is not configured.');
  const launchpad = new Contract(cfg.nanoLaunchpad, NANO_LAUNCHPAD_ABI, await params.provider.getSigner());
  const tx = await launchpad.createTokenWithDexSelection(
    params.name, params.symbol, parseUnits(String(params.supply), 18),
    params.buyTaxBps, params.sellTaxBps, params.maxWalletBps, params.selectedDexMask,
    { value: parseUnits(params.devBuyBnb.toFixed(6), 18) }
  );
  return { txHash: tx.hash as string, wait: () => tx.wait() };
}

export async function executeOnChainCurveBuy(params: {
  provider: BrowserProvider; curveAddress: string; receiver: string; bnbAmount: number; minTokensOut?: bigint;
}): Promise<{ txHash: string; wait: () => Promise<unknown> }> {
  if (!isAddress(params.curveAddress) || params.curveAddress === ZERO_ADDRESS) throw new Error('A valid NanoBondingCurve address is required.');
  const curve = new Contract(params.curveAddress, NANO_BONDING_CURVE_ABI, await params.provider.getSigner());
  const amount = parseUnits(params.bnbAmount.toFixed(6), 18);
  const quote = await curve.quoteBuy(amount) as bigint;
  const minOut = params.minTokensOut ?? quote * 98n / 100n;
  const tx = await curve.buyFor(params.receiver, minOut, { value: amount });
  return { txHash: tx.hash as string, wait: () => tx.wait() };
}

export async function executeOnChainCurveSell(params: {
  provider: BrowserProvider; curveAddress: string; tokenAddress: string; userAddress: string; tokenAmount: bigint;
}): Promise<{ txHash: string; wait: () => Promise<unknown> }> {
  if (!isAddress(params.curveAddress) || !isAddress(params.tokenAddress)) throw new Error('Valid curve and token addresses are required.');
  const signer = await params.provider.getSigner();
  const token = new Contract(params.tokenAddress, ERC20_ABI, signer);
  const allowance = await token.allowance(params.userAddress, params.curveAddress) as bigint;
  if (allowance < params.tokenAmount) { const approval = await token.approve(params.curveAddress, params.tokenAmount); await approval.wait(); }
  const curve = new Contract(params.curveAddress, NANO_BONDING_CURVE_ABI, signer);
  const quote = await curve.quoteSell(params.tokenAmount) as bigint;
  const tx = await curve.sell(params.tokenAmount, quote * 98n / 100n);
  return { txHash: tx.hash as string, wait: () => tx.wait() };
}
