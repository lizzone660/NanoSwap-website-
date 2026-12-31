import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BrowserProvider, Contract, JsonRpcProvider, formatUnits, parseUnits } from 'ethers';
import { Activity, ArrowUpRight, CheckCircle2, CircleAlert, Coins, Cpu, ShieldCheck, Wallet } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import type { Eip1193Provider } from '../services/web3Service';
import { invokeV2Module, signGaslessSwap } from '../services/protocolService';
import { getDeployedForChain, getRpcUrl, isContractDeployed, ZERO_ADDRESS } from '../config/web3Config';
import { ERC20_ABI } from '../abi/dex';
import { NANO_CURVE_TOKEN_ABI, NANO_LAUNCHPAD_ABI } from '../abi/launchpad';
import { NANO_MM_VAULT_ABI } from '../abi/ecosystem';
import { fetchDexScreenerBatch } from '../services/marketDataService';
import { NANO_BONDING_CURVE_ABI } from '../abi/bondingCurve';

export type ProtocolHubTab = 'launchpad' | 'defi' | 'socialfi' | 'commerce' | 'telemetry';

interface LiveDiscoveryToken { id: string; tokenAddress: string; curveAddress: string; creator: string; name: string; symbol: string; migrated: boolean; volume24hUsd: number; liquidityUsd: number; priceUsd: number; progress: number; }

type ContractKey = 'nanoLaunchpad' | 'nanoDexRouter' | 'nanoDexFactory' | 'nanoMMVault' | 'nanoArenaStaking' | 'nanoSmartOrders' | 'nanoCreatorSuite' | 'deFiVaultsV2' | 'socialFiV2' | 'commerceB2BV2';

const MODULES = {
  defi: [
    ['MEV rebate swap', '50% beneficiary / 50% treasury', 'submitMevBid'],
    ['EIP-712 gasless swap', '0.25% relayer fee · nonce protected', 'executeGaslessSwap'],
    ['LP auto-compounding', '3% fee on both compounded assets', 'compoundLpRewards'],
    ['Oracle lending', '40% max LTV · 65% liquidation threshold', 'depositCollateral · borrow · repay · withdrawCollateral · liquidate'],
    ['Covered calls', '0.50% options fee · escrowed collateral', 'writeCoveredCall · purchaseCoveredCall · exerciseCoveredCall'],
  ],
  socialfi: [
    ['Social launch', '$2 USD registration fee', 'createSocialLaunch'],
    ['Trading tournaments', '$5 entry · 10% protocol fee', 'createTournament · joinTournament · closeTournament'],
    ['Signal rooms', '15% subscription fee', 'createSignalRoom · subscribeSignalRoom'],
    ['Bilateral OTC escrow', '0.50% on quote and token legs', 'openOtcEscrow · releaseOtcEscrow'],
    ['Payroll streaming', '0.25% stream fee', 'createPaymentStream · withdrawStream'],
  ],
  commerce: [
    ['Embeddable swap widget', '0.05% routing fee', 'widgetSwap'],
    ['Affiliate dashboard', '0.50%–1.50% payout rate', 'payAffiliate'],
    ['Merchant auto-swap', '0.50% fee · merchant allowlist', 'setMerchant · merchantAutoSwap'],
    ['Reputation SBT', '$2 USD · soulbound credential', 'mintReputationSbt · ownerOf'],
    ['White-label licensing', '$200–$1,000 USD · 30–365 days', 'purchaseWhiteLabel'],
  ],
} as const;

const ZERO = ZERO_ADDRESS;
const addressFor = (chain: Record<string, any>, key: ContractKey): string => {
  const direct = chain[key];
  if (typeof direct === 'string') return direct;
  if (key === 'deFiVaultsV2') return chain.v2?.deFiVaultsV2 ?? ZERO;
  if (key === 'socialFiV2') return chain.v2?.socialFiV2 ?? ZERO;
  if (key === 'commerceB2BV2') return chain.v2?.commerceB2BV2 ?? ZERO;
  return ZERO;
};

function Metric({ label, value, accent = 'cyan' }: { label: string; value: string; accent?: 'cyan' | 'green' | 'amber' }) {
  const color = accent === 'green' ? 'text-[#39FF14]' : accent === 'amber' ? 'text-[#FFBE0B]' : 'text-[#00F5D4]';
  return <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2"><div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div><div className={`mt-1 font-mono-num text-sm font-semibold ${color}`}>{value}</div></div>;
}

type V2ContractKey = 'deFiVaultsV2' | 'socialFiV2' | 'commerceB2BV2';

function ModuleCard({ name, fee, methods, chain, contractKey }: {
  name: string; fee: string; methods: string; chain: Record<string, any>; contractKey: V2ContractKey;
}) {
  const { wallet, pushToast } = useNanoSwap();
  const [expanded, setExpanded] = useState(false);
  const [method, setMethod] = useState(methods.split(' · ')[0]);
  const [argsJson, setArgsJson] = useState('[]');
  const [valueBnb, setValueBnb] = useState('0');
  const [approvalAmount, setApprovalAmount] = useState('10');
  const [gasless, setGasless] = useState({ router: '', tokenIn: '', tokenOut: '', amountIn: '', minOut: '', deadline: String(Math.floor(Date.now() / 1000) + 600) });
  const [sending, setSending] = useState(false);
  const address = addressFor(chain, contractKey);
  const configured = isContractDeployed(address);
  const methodsList = methods.split(' · ');
  const approveStablecoin = async () => {
    if (!wallet.connected || !configured || !isContractDeployed(String(chain.usdt ?? ZERO))) return;
    setSending(true);
    try {
      const injected = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
      if (!injected) throw new Error('No injected EVM wallet detected.');
      const provider = new BrowserProvider(injected as any);
      const token = new Contract(chain.usdt, ERC20_ABI, await provider.getSigner());
      const decimals = Number(await token.decimals());
      const amount = parseUnits(approvalAmount, decimals);
      const tx = await token.approve(address, amount);
      await tx.wait();
      pushToast({ title: 'Stablecoin approval confirmed', description: `Approved ${approvalAmount} USDT for this V2 module only.`, variant: 'success', txHash: tx.hash });
    } catch (error) {
      pushToast({ title: 'Approval failed', description: error instanceof Error ? error.message : 'Approval transaction failed', variant: 'error' });
    } finally { setSending(false); }
  };
  const createGaslessSignature = async () => {
    if (!wallet.connected || !configured) return;
    setSending(true);
    try {
      const injected = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
      if (!injected) throw new Error('No injected EVM wallet detected.');
      const provider = new BrowserProvider(injected as any);
      const result = await signGaslessSwap(provider, wallet.chainId, {
        ...gasless,
        deadline: Number(gasless.deadline),
      });
      setArgsJson(JSON.stringify(result.args));
      setMethod('executeGaslessSwap');
      pushToast({ title: 'EIP-712 signature created', description: `Nonce ${result.nonce} signed for the NanoDeFiVaultsV2 domain.`, variant: 'success' });
    } catch (error) {
      pushToast({ title: 'Gasless signature failed', description: error instanceof Error ? error.message : 'Typed-data signing failed', variant: 'error' });
    } finally { setSending(false); }
  };
  const execute = async () => {
    if (!wallet.connected || !configured) return;
    setSending(true);
    try {
      const injected = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
      if (!injected) throw new Error('No injected EVM wallet detected.');
      const provider = new BrowserProvider(injected as any);
      const args = JSON.parse(argsJson) as unknown[];
      if (!Array.isArray(args)) throw new Error('Arguments must be a JSON array.');
      const tx = await invokeV2Module(provider, wallet.chainId, contractKey, method, args, Number(valueBnb) > 0 ? parseUnits(valueBnb, 18) : undefined);
      await tx.wait();
      pushToast({ title: `${name} confirmed`, description: `${method}() executed on-chain.`, variant: 'success', txHash: tx.hash });
    } catch (error) {
      pushToast({ title: `${name} failed`, description: error instanceof Error ? error.message : 'Contract call failed', variant: 'error' });
    } finally { setSending(false); }
  };
  return <article className="glass-panel rounded-2xl p-4 min-w-0">
    <div className="flex items-start justify-between gap-3"><div><div className="text-[10px] font-mono-num text-slate-500">{contractKey.toUpperCase()}</div><h3 className="mt-1 font-display text-base font-semibold text-white">{name}</h3></div><span className={`rounded-full border px-2 py-1 text-[9px] font-mono-num ${configured ? 'border-[#39FF14]/30 text-[#39FF14]' : 'border-[#FFBE0B]/30 text-[#FFBE0B]'}`}>{configured ? 'ADDRESS SET' : 'AWAITING DEPLOY'}</span></div>
    <p className="mt-2 text-xs text-slate-300">{fee}</p>
    <div className="mt-3 rounded-lg bg-black/25 p-2 text-[10px] leading-5 text-slate-400 font-mono-num break-words">{methods}</div>
    <div className="mt-3 flex items-center justify-between gap-2"><button onClick={() => setExpanded(v => !v)} className="rounded-lg border border-[#00F5D4]/25 px-3 py-2 text-[10px] font-semibold text-[#00F5D4]">{expanded ? 'Close console' : 'Open transaction console'}</button>{configured && <a href={`https://${String(chain.explorerUrl ?? '').includes('testnet') ? 'testnet.' : ''}bscscan.com/address/${address}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white">Explorer <ArrowUpRight className="h-3 w-3" /></a>}</div>
    {expanded && <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
      <label className="block text-[10px] text-slate-400">Contract method<select value={method} onChange={e => setMethod(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#070C15] px-2 py-2 text-xs text-white">{methodsList.map(m => <option key={m} value={m}>{m}()</option>)}</select></label>
      <label className="block text-[10px] text-slate-400">Arguments · JSON array<input value={argsJson} onChange={e => setArgsJson(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#070C15] px-2 py-2 font-mono-num text-xs text-white" placeholder='["0x...", "1000"]' /></label>
      <label className="block text-[10px] text-slate-400">Native value (BNB, if payable)<input type="number" min="0" step="0.000001" value={valueBnb} onChange={e => setValueBnb(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#070C15] px-2 py-2 font-mono-num text-xs text-white" /></label>
      <div className="grid grid-cols-[1fr_auto] gap-2"><input value={approvalAmount} onChange={e => setApprovalAmount(e.target.value)} aria-label="USDT approval amount" type="number" min="0.000001" step="0.000001" className="min-w-0 rounded-lg border border-white/10 bg-[#070C15] px-2 py-2 font-mono-num text-xs text-white" /><button onClick={approveStablecoin} disabled={!configured || !wallet.connected || !isContractDeployed(String(chain.usdt ?? ZERO)) || sending} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-200 disabled:opacity-40">Approve USDT</button></div><button onClick={execute} disabled={!configured || !wallet.connected || sending} className="w-full rounded-lg bg-[#00F5D4]/15 py-2 text-xs font-semibold text-[#00F5D4] disabled:cursor-not-allowed disabled:opacity-40">{sending ? 'Waiting for confirmation…' : configured ? 'Execute contract method' : 'Configure deployment address first'}</button>
      <p className="text-[9px] leading-4 text-slate-500">Arguments are passed exactly as entered to the verified ABI. Review token approvals, amounts, deadlines and fees before signing.</p>
    </div>}
  </article>;
}

function ModuleGrid({ kind, chain }: { kind: 'defi' | 'socialfi' | 'commerce'; chain: Record<string, any> }) {
  const key: V2ContractKey = kind === 'defi' ? 'deFiVaultsV2' : kind === 'socialfi' ? 'socialFiV2' : 'commerceB2BV2';
  return <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
    {MODULES[kind].map(([name, fee, methods]) => <ModuleCard key={name} name={name} fee={fee} methods={methods} chain={chain} contractKey={key} />)}
  </div>;
}

export function ProtocolHubPage({ activeTab = 'launchpad', onTabChange }: { activeTab?: ProtocolHubTab; onTabChange?: (tab: ProtocolHubTab) => void }) {
  const { wallet, bnbPriceUsd, pushToast } = useNanoSwap();
  const chain = useMemo(() => getDeployedForChain(wallet.chainId) as Record<string, any>, [wallet.chainId]);
  const [created, setCreated] = useState(0);
  const [promoCount, setPromoCount] = useState(200);
  const [tokenDeployerReady, setTokenDeployerReady] = useState(false);
  const [minPromo, setMinPromo] = useState('0');
  const [minStandard, setMinStandard] = useState('0');
  const [tokenName, setTokenName] = useState('');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [supply, setSupply] = useState('1000000000');
  const [devBuy, setDevBuy] = useState('0');
  const [selectedMask, setSelectedMask] = useState(7);
  const [creatorBuyTax, setCreatorBuyTax] = useState('0');
  const [creatorSellTax, setCreatorSellTax] = useState('0');
  const [discoveryTab, setDiscoveryTab] = useState<'trending' | 'curve' | 'migrated'>('trending');
  const [launchpadView, setLaunchpadView] = useState<'explore' | 'create' | 'analytics'>('explore');
  const [curveAddress, setCurveAddress] = useState('');
  const [tokenAddress, setTokenAddress] = useState('');
  const [tokenFeeInfo, setTokenFeeInfo] = useState<{ protocolTaxBps: number; buyTaxBps: number; sellTaxBps: number; activeDexPairCount: number; primaryDexPair: string } | null>(null);
  const [liveDiscoveryTokens, setLiveDiscoveryTokens] = useState<LiveDiscoveryToken[]>([]);
  const [reserve, setReserve] = useState('0');
  const [keeperSigner, setKeeperSigner] = useState('Not configured');
  const [buyAmount, setBuyAmount] = useState('0.05');
  const [sellAmount, setSellAmount] = useState('1000');
  const [busy, setBusy] = useState(false);
  const launchpadAddress = addressFor(chain, 'nanoLaunchpad');
  const mmVaultAddress = addressFor(chain, 'nanoMMVault');
  const curveProgress = Math.min(100, Number(reserve) / 24 * 100);
  const selectedVenues = [{ bit: 1, label: 'NanoSwap' }, { bit: 2, label: 'PancakeSwap' }, { bit: 4, label: 'Biswap' }];
  const selectedDexCount = selectedVenues.filter(v => (selectedMask & v.bit) !== 0).length;
  const primarySelectedVenue = selectedVenues.find(v => (selectedMask & v.bit) !== 0)?.label ?? 'first selected DEX';
  const discoveryTokens = useMemo(() => {
    if (discoveryTab === 'curve') return liveDiscoveryTokens.filter(token => !token.migrated).sort((a, b) => b.progress - a.progress);
    if (discoveryTab === 'migrated') return liveDiscoveryTokens.filter(token => token.migrated).sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    return [...liveDiscoveryTokens].sort((a, b) => b.volume24hUsd - a.volume24hUsd || b.liquidityUsd - a.liquidityUsd);
  }, [liveDiscoveryTokens, discoveryTab]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setTokenDeployerReady(false);
      if (!isContractDeployed(launchpadAddress)) return;
      try {
        const provider = new JsonRpcProvider(getRpcUrl(wallet.chainId));
        const launchpad = new Contract(launchpadAddress, NANO_LAUNCHPAD_ABI, provider);
        const [count, promos, promoMin, standardMin] = await Promise.all([
          launchpad.totalCreated(), launchpad.PROMO_COUNT(),
          launchpad.minimumPromoDevBuyWei(), launchpad.minimumDevBuyWei(),
        ]);
        let deployerReady = false;
        try { deployerReady = isContractDeployed(String(await launchpad.tokenDeployer())); } catch { deployerReady = false; }
        if (!cancelled) {
          setCreated(Number(count)); setPromoCount(Number(promos));
          setMinPromo(formatUnits(promoMin, 18)); setMinStandard(formatUnits(standardMin, 18));
          setTokenDeployerReady(deployerReady);
        }
      } catch (error) {
        if (!cancelled) { setTokenDeployerReady(false); pushToast({ title: 'Launchpad read unavailable', description: error instanceof Error ? error.message : 'RPC read failed', variant: 'warning' }); }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [launchpadAddress, wallet.chainId]);

  const connectSigner = async () => {
    const injected = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
    if (!injected) throw new Error('No injected EVM wallet detected.');
    const provider = new BrowserProvider(injected as any);
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== wallet.chainId) throw new Error(`Wallet is on chain ${network.chainId}; switch to ${wallet.chainId}.`);
    return { provider, signer: await provider.getSigner() };
  };

  useEffect(() => {
    let cancelled = false;
    if (!isContractDeployed(tokenAddress)) { setTokenFeeInfo(null); return; }
    const loadTokenFees = async () => {
      try {
        const provider = new JsonRpcProvider(getRpcUrl(wallet.chainId));
        const token = new Contract(tokenAddress, NANO_CURVE_TOKEN_ABI, provider);
        const [protocolTaxBps, buyTaxBps, sellTaxBps, activeDexPairCount, primaryDexPair] = await Promise.all([
          token.protocolTaxBps(), token.buyTaxBps(), token.sellTaxBps(), token.activeDexPairCount(), token.primaryDexPair(),
        ]);
        if (!cancelled) setTokenFeeInfo({ protocolTaxBps: Number(protocolTaxBps), buyTaxBps: Number(buyTaxBps), sellTaxBps: Number(sellTaxBps), activeDexPairCount: Number(activeDexPairCount), primaryDexPair: String(primaryDexPair) });
      } catch { if (!cancelled) setTokenFeeInfo(null); }
    };
    void loadTokenFees();
    return () => { cancelled = true; };
  }, [tokenAddress, wallet.chainId]);

  useEffect(() => {
    let cancelled = false;
    if (!isContractDeployed(launchpadAddress)) { setLiveDiscoveryTokens([]); return; }
    const loadDiscovery = async () => {
      try {
        const provider = new JsonRpcProvider(getRpcUrl(wallet.chainId));
        const launchpad = new Contract(launchpadAddress, NANO_LAUNCHPAD_ABI, provider);
        const latestBlock = await provider.getBlockNumber();
        const fromBlock = Math.max(0, latestBlock - 50000);
        const logs: any[] = [];
        for (let start = fromBlock; start <= latestBlock; start += 5000) {
          const end = Math.min(latestBlock, start + 4999);
          const chunk = await launchpad.queryFilter(launchpad.filters.CurveCreated(), start, end);
          logs.push(...chunk);
        }
        const recent = logs.sort((a, b) => b.blockNumber - a.blockNumber || b.index - a.index).slice(0, 30);
        const tokenAddresses = recent.map(log => String(log.args?.token ?? log.args?.[1]));
        const snapshots = await fetchDexScreenerBatch(tokenAddresses);
        const indexed = await Promise.all(recent.map(async log => {
          const args = log.args;
          const tokenAddress = String(args?.token ?? args?.[1]);
          const curveAddress = String(args?.curve ?? args?.[2]);
          const creator = String(args?.creator ?? args?.[0]);
          const token = new Contract(tokenAddress, ['function name() view returns (string)', 'function symbol() view returns (string)'], provider);
          const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, provider);
          const [name, symbol, migrated, reserve, target] = await Promise.all([
            token.name(), token.symbol(), curve.graduated(), curve.reserveWei(), curve.TARGET_RESERVE(),
          ]);
          const market = snapshots[tokenAddress.toLowerCase()];
          return {
            id: tokenAddress.toLowerCase(), tokenAddress, curveAddress, creator,
            name: String(name), symbol: String(symbol), migrated: Boolean(migrated),
            volume24hUsd: market?.volume24hUsd ?? 0, liquidityUsd: market?.liquidityUsd ?? 0,
            priceUsd: market?.priceUsd ?? 0,
            progress: target > 0n ? Math.min(100, Number(reserve * 10000n / target) / 100) : 0,
          } satisfies LiveDiscoveryToken;
        }));
        if (!cancelled) setLiveDiscoveryTokens(indexed);
      } catch {
        if (!cancelled) setLiveDiscoveryTokens([]);
      }
    };
    void loadDiscovery();
    const refreshId = window.setInterval(() => { void loadDiscovery(); }, 60000);
    return () => { cancelled = true; window.clearInterval(refreshId); };
  }, [launchpadAddress, wallet.chainId]);

  useEffect(() => {
    let cancelled = false;
    const loadKeeper = async () => {
      if (!isContractDeployed(mmVaultAddress)) { setKeeperSigner('Not configured'); return; }
      try {
        const provider = new JsonRpcProvider(getRpcUrl(wallet.chainId));
        const vault = new Contract(mmVaultAddress, NANO_MM_VAULT_ABI, provider);
        const signer = await vault.keeperSigner();
        if (!cancelled) setKeeperSigner(String(signer));
      } catch { if (!cancelled) setKeeperSigner('Read unavailable'); }
    };
    void loadKeeper();
    return () => { cancelled = true; };
  }, [mmVaultAddress, wallet.chainId]);

  const createToken = async (event: FormEvent) => {
    event.preventDefault();
    if (!isContractDeployed(launchpadAddress)) { pushToast({ title: 'Launchpad not deployed', description: 'Configure the verified NanoLaunchpad address before launching.', variant: 'warning' }); return; }
    if (!tokenName.trim() || !tokenSymbol.trim() || !Number.isFinite(Number(devBuy)) || Number(devBuy) < 0) return;
    if (![creatorBuyTax, creatorSellTax].every(value => Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 5)) { pushToast({ title: 'Invalid creator tax', description: 'Creator buy and sell tax must each be between 0% and 5%.', variant: 'error' }); return; }
    setBusy(true);
    try {
      const { signer } = await connectSigner();
      const launchpad = new Contract(launchpadAddress, NANO_LAUNCHPAD_ABI, signer);
      let deployerAddress = '';
      try { deployerAddress = String(await launchpad.tokenDeployer()); } catch { throw new Error('This launchpad predates immutable protocol-tax enforcement. Deploy the updated NanoLaunchpad and NanoCurveTokenDeployer before creating tokens.'); }
      if (!isContractDeployed(deployerAddress)) throw new Error('NanoCurveTokenDeployer is not configured on this launchpad.');
      const index = Number(await launchpad.totalCreated()) + 1;
      const promo = index <= promoCount;
      const minimum = promo ? 0n : await launchpad.minimumDevBuyWei();
      const value = parseUnits(devBuy || '0', 18);
      if (promo && value !== 0n) throw new Error('The first 500 promotional launches require exactly 0 BNB upfront.');
      if (!promo && value < minimum) throw new Error(`Regular launches require at least ${formatUnits(minimum, 18)} BNB (currently $1 USD).`);
      const dexMask = selectedMask | 1;
      const tx = await launchpad.createTokenWithDexSelection(
        tokenName.trim(), tokenSymbol.trim().toUpperCase(), parseUnits(supply, 18),
        Math.round(Number(creatorBuyTax) * 100), Math.round(Number(creatorSellTax) * 100), 200, dexMask, { value }
      );
      const receipt = await tx.wait();
      if (!receipt) throw new Error('Transaction receipt was not returned by the RPC.');
      let found = false;
      for (const log of receipt.logs) {
        try {
          const parsed = launchpad.interface.parseLog(log);
          if (parsed?.name === 'CurveCreated') {
            setTokenAddress(String(parsed.args.token)); setCurveAddress(String(parsed.args.curve)); found = true;
          }
        } catch { /* unrelated log */ }
      }
      setCreated(index);
      pushToast({ title: 'Launch confirmed', description: found ? 'Token and curve addresses indexed from CurveCreated.' : 'Transaction confirmed. Refresh launchpad events to resolve its curve.', variant: 'success', txHash: tx.hash });
    } catch (error) {
      pushToast({ title: 'Launch transaction failed', description: error instanceof Error ? error.message : 'Wallet transaction failed', variant: 'error' });
    } finally { setBusy(false); }
  };

  const buyCurve = async () => {
    if (!isContractDeployed(curveAddress)) return;
    setBusy(true);
    try {
      const { signer } = await connectSigner();
      const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, signer);
      const amount = parseUnits(buyAmount, 18);
      const quote = await curve.quoteBuy(amount) as bigint;
      const tx = await curve.buyFor(wallet.address, quote * 98n / 100n, { value: amount });
      await tx.wait();
      const currentReserve = await curve.reserveWei() as bigint;
      setReserve(formatUnits(currentReserve, 18));
      pushToast({ title: 'Curve buy confirmed', description: 'buyFor() executed for the connected wallet.', variant: 'success', txHash: tx.hash });
    } catch (error) {
      pushToast({ title: 'Curve buy failed', description: error instanceof Error ? error.message : 'Transaction failed', variant: 'error' });
    } finally { setBusy(false); }
  };

  const sellCurve = async () => {
    if (!isContractDeployed(curveAddress) || !isContractDeployed(tokenAddress)) return;
    setBusy(true);
    try {
      const { signer } = await connectSigner();
      const token = new Contract(tokenAddress, ERC20_ABI, signer);
      const amount = parseUnits(sellAmount, 18);
      const allowance = await token.allowance(wallet.address, curveAddress) as bigint;
      if (allowance < amount) { const approval = await token.approve(curveAddress, amount); await approval.wait(); }
      const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, signer);
      const quote = await curve.quoteSell(amount) as bigint;
      const tx = await curve.sell(amount, quote * 98n / 100n);
      await tx.wait();
      const currentReserve = await curve.reserveWei() as bigint;
      setReserve(formatUnits(currentReserve, 18));
      pushToast({ title: 'Curve sell confirmed', description: 'sell() executed after ERC-20 approval.', variant: 'success', txHash: tx.hash });
    } catch (error) {
      pushToast({ title: 'Curve sell failed', description: error instanceof Error ? error.message : 'Transaction failed', variant: 'error' });
    } finally { setBusy(false); }
  };

  const readCurve = async () => {
    if (!isContractDeployed(curveAddress)) return;
    try {
      const provider = new JsonRpcProvider(getRpcUrl(wallet.chainId));
      const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, provider);
      const [currentReserve, graduated] = await Promise.all([curve.reserveWei(), curve.graduated()]);
      setReserve(formatUnits(currentReserve, 18));
      if (graduated) pushToast({ title: 'Curve graduated', description: 'This curve has completed its 24 BNB reserve target.', variant: 'success' });
    } catch (error) { pushToast({ title: 'Curve read failed', description: error instanceof Error ? error.message : 'RPC read failed', variant: 'warning' }); }
  };

  const tabs: Array<{ id: ProtocolHubTab; label: string }> = [
    { id: 'launchpad', label: 'Launchpad + Tri-DEX' }, { id: 'defi', label: 'DeFi V2' },
    { id: 'socialfi', label: 'SocialFi V2' }, { id: 'commerce', label: 'Commerce V2' }, { id: 'telemetry', label: 'Telemetry' },
  ];

  return <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><div className="font-mono-num text-[10px] uppercase tracking-[0.24em] text-[#00F5D4]">NanoSwap Protocol Console</div><h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">V1 / V2 Integration Hub</h1></div>
      <div className="flex flex-wrap gap-2"><span className="rounded-full border border-[#39FF14]/25 bg-[#39FF14]/10 px-3 py-1.5 text-[10px] font-mono-num text-[#39FF14]">PROMO {promoCount}</span><span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-mono-num text-slate-300">BSC · {wallet.chainId}</span></div>
    </div>
    <div className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1" role="tablist" aria-label="Protocol modules">
      {tabs.map(tab => <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} onClick={() => onTabChange?.(tab.id)} className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${activeTab === tab.id ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'}`}>{tab.label}</button>)}
    </div>

    {activeTab === 'launchpad' && <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-3 sm:px-2" role="tablist" aria-label="Token workspace">
      {([{id:'explore',label:'Explore / Discovery'},{id:'create',label:'Launch Token'},{id:'analytics',label:'Token Analytics'}] as const).map(tab => <button key={tab.id} role="tab" aria-selected={launchpadView === tab.id} onClick={() => setLaunchpadView(tab.id)} className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${launchpadView === tab.id ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'}`}>{tab.label}</button>)}
    </div>}

    {activeTab === 'launchpad' && <section className="space-y-4">
      {launchpadView === 'create' && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Promotional launches" value={`${Math.max(0, promoCount - created)} / ${promoCount} remaining`} accent="green" />
        <Metric label="Next launch index" value={String(created + 1)} />
        <Metric label="Fixed graduation reserve" value="24.00 BNB" accent="amber" />
        <Metric label="USD estimate" value={`$${(24 * bnbPriceUsd).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} />
      </div>}
      <div className="grid gap-4">
        {launchpadView === 'create' && <form onSubmit={createToken} className="glass-panel-cyan rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold text-white">Create curve token</h2><span className="rounded-full border border-[#39FF14]/30 px-2 py-1 text-[9px] font-mono-num text-[#39FF14]">ANTI-SNIPE ACTIVE</span></div>
          <div className="rounded-xl border border-[#00F5D4]/20 bg-[#00F5D4]/[0.05] p-3 space-y-1.5">
            <p className="text-xs font-semibold text-[#00F5D4]">Immutable protocol DEX tax: 0.80% (80 bps)</p>
            <p className="text-[10px] text-slate-300">Applied to every registered DEX buy/sell, including when creator tax is 0%. Creator buy/sell tax is optional and capped at 5.00% each.</p>
            <p className="text-[10px] text-slate-300">{selectedDexCount >= 3 ? `Routing: ${primarySelectedVenue} primary pair → 100% protocol treasury; secondary pairs → 50% treasury / 50% creator.` : 'Routing for 1–2 selected DEXs: 50% protocol treasury / 50% creator on every swap.'}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-400">Token name<input required value={tokenName} onChange={e => setTokenName(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-[#00F5D4]/50" /></label>
            <label className="text-xs text-slate-400">Ticker<input required maxLength={10} value={tokenSymbol} onChange={e => setTokenSymbol(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm uppercase text-white outline-none focus:border-[#00F5D4]/50" /></label>
            <label className="text-xs text-slate-400">Total supply<input required type="number" min="1" value={supply} onChange={e => setSupply(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" /></label>
            <label className="text-xs text-slate-400">Creator initial buy (BNB · $0 promo / $1 regular)<input required type="number" min="0" step="0.000001" value={devBuy} onChange={e => setDevBuy(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" /></label>
            <label className="text-xs text-slate-400">Creator buy tax (%)<input type="number" min="0" max="5" step="0.01" value={creatorBuyTax} onChange={e => setCreatorBuyTax(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" /></label>
            <label className="text-xs text-slate-400">Creator sell tax (%)<input type="number" min="0" max="5" step="0.01" value={creatorSellTax} onChange={e => setCreatorSellTax(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none" /></label>
          </div>
          <div><div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold text-slate-300">Graduation venues · bitmask {selectedMask}</span><span className="text-[10px] text-[#00F5D4]">Equal reserve split</span></div><div className="grid grid-cols-3 gap-2">{selectedVenues.map(v => <button type="button" key={v.bit} onClick={() => { if (v.bit !== 1) setSelectedMask(mask => (mask ^ v.bit) | 1); }} className={`rounded-xl border px-2 py-3 text-xs font-semibold ${selectedMask & v.bit ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 bg-black/20 text-slate-500'}`}>{v.label}<span className="mt-1 block text-[9px] opacity-70">{v.bit === 1 ? 'Mandatory · Locked' : (selectedMask & v.bit ? 'Included' : 'Excluded')}</span></button>)}</div><p className="mt-2 text-[10px] text-slate-500">1 NanoSwap (mandatory) · 2 PancakeSwap · 4 Biswap · 7 all three. Selected venues receive equal reserve shares. LP recipient is the dead address.</p></div>
          <div className="grid grid-cols-2 gap-2"><Metric label="Promo initial buy minimum" value={minPromo === '0' ? '$25 equivalent' : `${Number(minPromo).toFixed(5)} BNB`} /><Metric label="Standard initial buy minimum" value={minStandard === '0' ? '$10 equivalent' : `${Number(minStandard).toFixed(5)} BNB`} /></div>
          <button disabled={busy || selectedMask === 0 || !isContractDeployed(launchpadAddress) || !tokenDeployerReady} className="led-btn-primary w-full rounded-xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40">{busy ? 'Confirming wallet transaction…' : isContractDeployed(launchpadAddress) ? 'Create token on BSC' : 'Launchpad address not configured'}</button>
          {!isContractDeployed(launchpadAddress) && <p className="text-[10px] text-[#FFBE0B]">This is a deployment gate, not a simulated launch. Configure the verified address before enabling transactions.</p>}
          {isContractDeployed(launchpadAddress) && !tokenDeployerReady && <p className="text-[10px] text-[#FFBE0B]">This address is not yet configured with the immutable-fee token deployer. New contract deployment is required before token creation is enabled.</p>}
        </form>}
        {launchpadView === 'analytics' && <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 space-y-3"><h2 className="font-display text-lg font-semibold text-white">Curve intelligence</h2><div className="flex items-end justify-between"><span className="text-xs text-slate-400">24 BNB graduation progress</span><span className="font-mono-num text-sm text-[#00F5D4]">{curveProgress.toFixed(2)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#00F5D4] to-[#39FF14]" style={{ width: `${curveProgress}%` }} /></div><div className="flex justify-between text-xs font-mono-num text-slate-400"><span>{Number(reserve).toFixed(4)} BNB</span><span>24.0000 BNB</span></div><p className="text-[10px] text-slate-500">USD estimate is indicative and uses the app's current BNB price feed. Contract graduation is denominated in BNB.</p></div>
          <div className="glass-panel-violet rounded-2xl p-4"><h2 className="font-display text-base font-semibold text-white">Anti-snipe controls</h2><div className="mt-3 grid grid-cols-2 gap-2"><Metric label="Ignition window" value="5 blocks" accent="amber" /><Metric label="Non-creator buy cap" value="2% supply" accent="amber" /><Metric label="Same-block dump" value="Blocked" accent="green" /><Metric label="Creator minimum" value="$0 promo / $1 regular" /></div><p className="mt-3 text-[10px] text-slate-400">Creator initial buy is exempt from the cumulative ignition cap. Same-block sell protection applies to all buyers.</p></div>
          <div className="glass-panel rounded-2xl p-4 space-y-3"><h2 className="font-display text-base font-semibold text-white">Curve trade console</h2><label className="block text-xs text-slate-400">Curve address<input value={curveAddress} onChange={e => setCurveAddress(e.target.value)} placeholder="CurveCreated event address" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono-num text-xs text-white" /></label><label className="block text-xs text-slate-400">Buy amount (BNB)<input value={buyAmount} onChange={e => setBuyAmount(e.target.value)} type="number" min="0.000001" step="0.000001" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono-num text-xs text-white" /></label><div className="flex gap-2"><button onClick={readCurve} disabled={!isContractDeployed(curveAddress)} className="flex-1 rounded-lg border border-white/10 py-2 text-xs text-slate-200 disabled:opacity-40">Read reserve</button><button onClick={buyCurve} disabled={busy || !wallet.connected || !isContractDeployed(curveAddress)} className="flex-1 rounded-lg bg-[#00F5D4]/15 py-2 text-xs font-semibold text-[#00F5D4] disabled:opacity-40">buyFor()</button></div><label className="block text-xs text-slate-400">Sell amount (token units)<input value={sellAmount} onChange={e => setSellAmount(e.target.value)} type="number" min="0.000001" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono-num text-xs text-white" /></label><button onClick={sellCurve} disabled={busy || !wallet.connected || !isContractDeployed(curveAddress) || !isContractDeployed(tokenAddress)} className="w-full rounded-lg bg-rose-500/15 py-2 text-xs font-semibold text-rose-300 disabled:opacity-40">approve + sell()</button>{tokenAddress && <p className="break-all text-[10px] text-slate-500">Token: {tokenAddress}</p>}
            {tokenFeeInfo && <div className="rounded-xl border border-[#00F5D4]/20 bg-[#00F5D4]/[0.05] p-3 text-[10px] space-y-1.5">
              <p className="font-semibold text-[#00F5D4]">On-chain token fee analytics</p>
              <p className="text-slate-300">Immutable protocol baseline: {(tokenFeeInfo.protocolTaxBps / 100).toFixed(2)}% · creator buy: {(tokenFeeInfo.buyTaxBps / 100).toFixed(2)}% · creator sell: {(tokenFeeInfo.sellTaxBps / 100).toFixed(2)}%</p>
              <p className="text-slate-400">Registered DEX pairs: {tokenFeeInfo.activeDexPairCount} · primary pair: <span className="break-all font-mono-num">{tokenFeeInfo.primaryDexPair}</span></p>
              <p className="text-slate-500">{tokenFeeInfo.activeDexPairCount >= 3 ? 'Primary pair routes 100% of collected tax to protocol treasury; secondary pairs route 50/50.' : 'Every registered pair currently routes collected tax 50/50 between protocol treasury and creator.'}</p>
            </div>}</div>
        </div>}
      </div>

      {launchpadView === 'explore' && <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold text-white">Token discovery</h2><span className="text-[10px] text-slate-500">On-chain launches · {liveDiscoveryTokens.length} indexed · refresh 60s</span></div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Token discovery feeds">
          {([{id:'trending',label:'Trending Now'},{id:'curve',label:'On Curve Now'},{id:'migrated',label:'Migrated Tokens'}] as const).map(tab => <button key={tab.id} type="button" role="tab" aria-selected={discoveryTab === tab.id} onClick={() => setDiscoveryTab(tab.id)} className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${discoveryTab === tab.id ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 text-slate-400 hover:text-white'}`}>{tab.label}</button>)}
        </div>
        {discoveryTokens.length === 0 ? <p className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs text-slate-500">{isContractDeployed(launchpadAddress) ? "No launch events found in the indexed block window, or market RPC is unavailable." : "Configure the deployed NanoLaunchpad address to enable on-chain discovery."}</p> : <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {discoveryTokens.slice(0, 9).map(token => <article key={token.id} className="rounded-xl border border-white/10 bg-black/20 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2"><span className="font-semibold text-white">{token.symbol}</span><span className={`rounded-full px-2 py-1 text-[9px] ${token.migrated ? 'bg-[#9D4EDD]/15 text-[#C77DFF]' : 'bg-[#39FF14]/10 text-[#39FF14]'}`}>{token.migrated ? 'MIGRATED' : 'ON CURVE'}</span></div>
            <p className="truncate text-xs text-slate-400">{token.name}</p>
            <div className="grid grid-cols-2 gap-2 text-[10px]"><div><span className="text-slate-500">24h volume</span><p className="font-mono-num text-slate-200">${token.volume24hUsd.toLocaleString(undefined,{maximumFractionDigits:0})}</p></div><div><span className="text-slate-500">Liquidity</span><p className="font-mono-num text-slate-200">${token.liquidityUsd.toLocaleString(undefined,{maximumFractionDigits:0})}</p></div></div>
            {!token.migrated && <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-[#00F5D4] to-[#39FF14]" style={{ width: `${token.progress}%` }} /></div>}
            <p className="break-all font-mono-num text-[9px] text-slate-600">{token.tokenAddress}</p>
          </article>)}
        </div>}
        <p className="text-[10px] text-slate-500">Trending is ranked by DexScreener 24-hour volume; curve and migrated feeds are read from on-chain CurveCreated events and graduation state.</p>
      </div>}
    </section>}

    {activeTab === 'defi' && <section className="space-y-4"><div className="flex items-center gap-2"><Coins className="h-5 w-5 text-[#00F5D4]" /><h2 className="font-display text-xl font-semibold text-white">NanoDeFiVaultsV2</h2></div><ModuleGrid kind="defi" chain={chain} /></section>}
    {activeTab === 'socialfi' && <section className="space-y-4"><div className="flex items-center gap-2"><Activity className="h-5 w-5 text-[#9D4EDD]" /><h2 className="font-display text-xl font-semibold text-white">NanoSocialFiV2</h2></div><ModuleGrid kind="socialfi" chain={chain} /></section>}
    {activeTab === 'commerce' && <section className="space-y-4"><div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-[#FFBE0B]" /><h2 className="font-display text-xl font-semibold text-white">NanoCommerceB2BV2</h2></div><ModuleGrid kind="commerce" chain={chain} /><div className="glass-panel rounded-2xl p-4"><h3 className="font-semibold text-white">Widget integration</h3><p className="mt-1 text-xs text-slate-400">The commerce ABI exposes widgetSwap(router, tokenIn, tokenOut, amountIn, minOut, deadline). Use only allowlisted routers and a deadline no more than 300 seconds ahead.</p><code className="mt-3 block break-all rounded-lg bg-black/30 p-3 text-[10px] text-[#00F5D4]">v2.commerceB2BV2 → NanoCommerceB2BV2</code></div></section>}
    {activeTab === 'telemetry' && <section className="space-y-4"><h2 className="font-display text-xl font-semibold text-white">Ecosystem & Bot Telemetry</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Treasury admin" value="50%" accent="green" /><Metric label="NanoSwap LP" value="12.5%" /><Metric label="PancakeSwap LP" value="12.5%" /><Metric label="Biswap LP + MM vault" value="12.5% + 12.5%" /></div><div className="grid gap-3 lg:grid-cols-2"><article className="glass-panel rounded-2xl p-4"><div className="flex items-center gap-2"><Cpu className="h-4 w-4 text-[#00F5D4]" /><h3 className="font-semibold text-white">NanoMMVault</h3></div><p className="mt-2 text-xs text-slate-400">Signed keeper rebalance and Tri-DEX arbitrage ABI is loaded.</p><p className="mt-3 break-all font-mono-num text-[10px] text-slate-500">{addressFor(chain, 'nanoMMVault')}</p><div className="mt-2 flex items-center gap-2 text-[10px] text-[#FFBE0B]"><CircleAlert className="h-3.5 w-3.5" />{isContractDeployed(mmVaultAddress) ? `Keeper signer: ${keeperSigner}` : 'Deployment address not configured'}</div></article><article className="glass-panel rounded-2xl p-4"><div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#39FF14]" /><h3 className="font-semibold text-white">Keeper & Social Bot</h3></div><p className="mt-2 text-xs text-slate-400">Keeper signer is on-chain. Social webhook is a server-side secret and must not be exposed in browser config.</p><div className="mt-3 flex items-center gap-2 text-[10px] text-[#FFBE0B]"><CircleAlert className="h-3.5 w-3.5" />Webhook health not publicly configured</div></article></div><div className="glass-panel rounded-2xl p-4"><h3 className="font-semibold text-white">Treasury routing invariant</h3><p className="mt-2 text-xs text-slate-400">50% Admin · 12.5% NanoSwap LP · 12.5% PancakeSwap LP · 12.5% Biswap LP · 12.5% NanoMMVault. This is the configured 50 / 12.5 × 4 split, not a live balance claim.</p></div></section>}
  </div>;
}
