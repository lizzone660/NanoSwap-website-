import React from 'react';
import { BrowserProvider, Contract, JsonRpcProvider, formatUnits, parseUnits, isAddress } from 'ethers';
import { Activity, Bot, CheckCircle2, CircleAlert, Coins, ExternalLink, Loader2, LockKeyhole, RefreshCw, ShieldCheck, Wallet } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { getDeployedForChain, getRpcUrl, isContractDeployed } from '../config/web3Config';
import { NANO_CREATOR_SUITE_BOT_ABI, NANO_MM_VAULT_BOT_ABI, BOT_ERC20_ABI, WBNB_WRAPPER_ABI } from '../abi/bot';
import { ERC20_ABI } from '../abi/dex';

const ZERO = '0x0000000000000000000000000000000000000000';
const MONTHLY_USD_E8 = 1999n * 10n ** 8n;
const LIFETIME_USD_E8 = 2500n * 10n ** 8n;
type Strategy = { wbnbBalance: bigint; tokenInventory: bigint; purchasedTokenInventory: bigint; costBasisWbnb: bigint; realizedProfit: bigint; active: boolean; licensedTier: bigint };
type ActivityRow = { label: string; detail: string; hash: string; block: number };
const short = (a: string) => `${a.slice(0, 6)}â¦${a.slice(-4)}`;
const amount = (v: bigint, d = 18) => Number(formatUnits(v, d)).toLocaleString(undefined, { maximumFractionDigits: 6 });

export const MarketMakingBotPage: React.FC = () => {
  const { wallet, discoveredWallets, setWalletModalOpen, pushToast } = useNanoSwap();
  const cfg = getDeployedForChain(wallet.chainId || 56);
  const activeWallet = discoveredWallets.find((item) => item.rdns === wallet.provider || item.name === wallet.providerName);
  const ready = wallet.chainId === 56 && isContractDeployed(cfg.nanoCreatorSuite) && isContractDeployed(cfg.nanoMMVault) && isContractDeployed(cfg.wbnb);
  const [tokenAddress, setTokenAddress] = React.useState('');
  const [paymentTokenAddress, setPaymentTokenAddress] = React.useState('');
  const [paymentTokenAmount, setPaymentTokenAmount] = React.useState('');
  const [tokenInfo, setTokenInfo] = React.useState<{ name: string; symbol: string; decimals: number } | null>(null);
  const [strategy, setStrategy] = React.useState<Strategy | null>(null);
  const [license, setLicense] = React.useState<{ lifetime: boolean; monthly: boolean; expiry: bigint }>({ lifetime: false, monthly: false, expiry: 0n });
  const [bnbDeposit, setBnbDeposit] = React.useState('0.01');
  const [tokenDeposit, setTokenDeposit] = React.useState('0');
  const [bnbWithdraw, setBnbWithdraw] = React.useState('0');
  const [tokenWithdraw, setTokenWithdraw] = React.useState('0');
  const [activity, setActivity] = React.useState<ActivityRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [txHash, setTxHash] = React.useState('');

  const readProvider = React.useMemo(() => new JsonRpcProvider(getRpcUrl(wallet.chainId || 56)), [wallet.chainId]);
  const signerProvider = React.useCallback(() => {
    if (!activeWallet) throw new Error('Reconnect the selected wallet to authorize this transaction.');
    return new BrowserProvider(activeWallet.provider);
  }, [activeWallet]);
  const normalizedToken = tokenAddress.trim();
  const tokenValid = isAddress(normalizedToken) && normalizedToken.toLowerCase() !== ZERO;

  const refresh = React.useCallback(async () => {
    if (!ready || !wallet.connected || !wallet.address) { setTokenInfo(null); setStrategy(null); setLicense({ lifetime: false, monthly: false, expiry: 0n }); setActivity([]); return; }
    setLoading(true); setError('');
    try {
      const suite = new Contract(cfg.nanoCreatorSuite, NANO_CREATOR_SUITE_BOT_ABI, readProvider);
      const [lifetime, monthly, expiry] = await Promise.all([
        suite.hasLifetimeBotLicense(wallet.address), suite.isBotSubscriptionActive(wallet.address), suite.botSubscriptionExpiry(wallet.address),
      ]);
      setLicense({ lifetime, monthly, expiry });
      if (!tokenValid) { setTokenInfo(null); setStrategy(null); setActivity([]); return; }
      const vault = new Contract(cfg.nanoMMVault, NANO_MM_VAULT_BOT_ABI, readProvider);
      const token = new Contract(normalizedToken, BOT_ERC20_ABI, readProvider);
      const [name, symbol, decimals, raw] = await Promise.all([
        token.name(), token.symbol(), token.decimals(), vault.strategies(wallet.address, normalizedToken),
      ]);
      const info = { name: String(name), symbol: String(symbol), decimals: Number(decimals) };
      const s: Strategy = { wbnbBalance: raw.wbnbBalance, tokenInventory: raw.tokenInventory, purchasedTokenInventory: raw.purchasedTokenInventory, costBasisWbnb: raw.costBasisWbnb, realizedProfit: raw.realizedProfit, active: raw.active, licensedTier: raw.licensedTier };
      setTokenInfo(info); setStrategy(s);
      const latest = await readProvider.getBlockNumber();
      const fromBlock = Math.max(0, latest - 50_000);
      const events = await Promise.all([
        vault.queryFilter(vault.filters.StrategyConfigured(wallet.address, normalizedToken), fromBlock),
        vault.queryFilter(vault.filters.StrategyFunded(wallet.address, normalizedToken), fromBlock),
        vault.queryFilter(vault.filters.StrategyWithdrawn(wallet.address, normalizedToken), fromBlock),
        vault.queryFilter(vault.filters.StrategyTrade(wallet.address, normalizedToken), fromBlock),
      ]);
      const rows: ActivityRow[] = events.flat().map((event: any) => ({ label: event.fragment?.name || 'Strategy event', detail: `Block ${event.blockNumber}`, hash: event.transactionHash, block: event.blockNumber })).sort((a, b) => b.block - a.block).slice(0, 20);
      setActivity(rows);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load this token strategy.'); setTokenInfo(null); setStrategy(null); }
    finally { setLoading(false); }
  }, [ready, wallet.connected, wallet.address, tokenValid, cfg.nanoCreatorSuite, cfg.nanoMMVault, readProvider, normalizedToken]);

  React.useEffect(() => { void refresh(); }, [refresh]);

  const transact = async (label: string, action: (signer: any) => Promise<any>) => {
    if (!wallet.connected) { setWalletModalOpen(true); return; }
    if (!ready) { pushToast({ title: 'Deployment pending', description: 'CreatorSuite, NanoMMVault and WBNB addresses must be deployed before using this feature.', variant: 'warning' }); return; }
    setBusy(true); setTxHash('');
    try {
      const provider = signerProvider(); const signer = await provider.getSigner();
      const tx = await action(signer); setTxHash(tx.hash); const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) throw new Error('Transaction failed to confirm.');
      pushToast({ title: `${label} confirmed`, description: `${tx.hash.slice(0, 10)}â¦`, variant: 'success' });
      await refresh();
    } catch (e) { pushToast({ title: `${label} failed`, description: e instanceof Error ? e.message : 'Wallet transaction failed.', variant: 'error' }); }
    finally { setBusy(false); }
  };

  const buyLicense = async (kind: 'monthly' | 'lifetime') => transact(kind === 'monthly' ? 'Monthly bot subscription' : 'Lifetime bot licence', async (signer) => {
    const suite = new Contract(cfg.nanoCreatorSuite, NANO_CREATOR_SUITE_BOT_ABI, signer);
    const fee = await suite.feeInWei(kind === 'monthly' ? MONTHLY_USD_E8 : LIFETIME_USD_E8) as bigint;
    return kind === 'monthly' ? suite.subscribeMonthlyBot(1, { value: fee }) : suite.purchaseBotSourceLicense({ value: fee });
  });

  const buyLicenseWithToken = async (kind: 'monthly' | 'lifetime') => transact(kind === 'monthly' ? 'BEP-20 monthly bot subscription' : 'BEP-20 lifetime bot licence', async (signer) => {
    if (!isAddress(paymentTokenAddress) || paymentTokenAddress.toLowerCase() === ZERO) throw new Error('Enter a valid BEP-20 payment token contract address.');
    const paymentToken = new Contract(paymentTokenAddress, BOT_ERC20_ABI, signer);
    const decimals = Number(await paymentToken.decimals());
    const amountIn = parseUnits(paymentTokenAmount || '0', decimals);
    if (amountIn <= 0n) throw new Error('Enter a positive BEP-20 payment amount.');
    const suite = new Contract(cfg.nanoCreatorSuite, NANO_CREATOR_SUITE_BOT_ABI, signer);
    await (await paymentToken.approve(cfg.nanoCreatorSuite, amountIn)).wait();
    return kind === 'monthly' ? suite.subscribeMonthlyBotWithToken(1, paymentTokenAddress, amountIn) : suite.purchaseBotSourceLicenseWithToken(paymentTokenAddress, amountIn);
  });

  const register = async () => transact('Register token strategy', async (signer) => new Contract(cfg.nanoCreatorSuite, NANO_CREATOR_SUITE_BOT_ABI, signer).registerBotStrategy(normalizedToken));
  const toggle = async () => transact(strategy?.active ? 'Pause strategy' : 'Activate strategy', async (signer) => new Contract(cfg.nanoMMVault, NANO_MM_VAULT_BOT_ABI, signer).configureStrategy(normalizedToken, !strategy?.active));

  const fund = async () => transact('Fund isolated strategy', async (signer) => {
    const vault = new Contract(cfg.nanoMMVault, NANO_MM_VAULT_BOT_ABI, signer);
    const wbnbAmount = parseUnits(bnbDeposit || '0', 18);
    const tokenAmount = tokenInfo ? parseUnits(tokenDeposit || '0', tokenInfo.decimals) : 0n;
    if (wbnbAmount <= 0n && tokenAmount <= 0n) throw new Error('Enter a positive WBNB or token amount.');
    if (wbnbAmount > 0n) {
      const wbnb = new Contract(cfg.wbnb, WBNB_WRAPPER_ABI, signer);
      await (await wbnb.deposit({ value: wbnbAmount })).wait();
      await (await wbnb.approve(cfg.nanoMMVault, wbnbAmount)).wait();
    }
    if (tokenAmount > 0n) {
      const token = new Contract(normalizedToken, BOT_ERC20_ABI, signer);
      await (await token.approve(cfg.nanoMMVault, tokenAmount)).wait();
    }
    return vault.depositStrategy(normalizedToken, wbnbAmount, tokenAmount);
  });

  const withdraw = async () => transact('Withdraw strategy funds', async (signer) => {
    const wbnbAmount = parseUnits(bnbWithdraw || '0', 18);
    const tokenAmount = tokenInfo ? parseUnits(tokenWithdraw || '0', tokenInfo.decimals) : 0n;
    if (wbnbAmount <= 0n && tokenAmount <= 0n) throw new Error('Enter a positive withdrawal amount.');
    return new Contract(cfg.nanoMMVault, NANO_MM_VAULT_BOT_ABI, signer).withdrawStrategy(normalizedToken, wbnbAmount, tokenAmount);
  });

  return <div className="mx-auto max-w-5xl space-y-5 px-3 py-6 sm:px-6">
    <header className="rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#15102a] via-[#0b1020] to-[#071521] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-300">NanoSwap automation</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-white"><Bot className="h-6 w-6 text-[#00F5D4]"/> Market Making Bot</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">License a strategy, connect any BEP-20 token contract, and manage segregated WBNB/token balances keyed by your wallet and token address.</p></div><span className={`rounded-full border px-3 py-1.5 text-[10px] font-bold ${ready ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-200'}`}>{ready ? 'CONTRACTS CONFIGURED' : 'DEPLOYMENT PENDING'}</span></div>
      {!ready && <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-400/20 bg-amber-400/[.06] p-3 text-xs text-amber-100"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0"/><div><b>On-chain deployment is pending.</b><p className="mt-1 text-amber-100/70">No placeholder addresses or simulated transactions are used. The page will enable payment and strategy actions only when the BSC CreatorSuite, NanoMMVault and WBNB addresses are non-zero.</p></div></div>}
    </header>

    <section className="rounded-3xl border border-white/10 bg-[#09111d]/90 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-white">1. Bot licence</h2><LockKeyhole className="h-4 w-4 text-violet-300"/></div>
      <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs font-semibold text-white">Monthly subscription</p><p className="mt-1 text-xl font-bold text-white">$1,999 <span className="text-xs font-normal text-slate-500">/ 30 days</span></p><button disabled={!ready || busy || !wallet.connected || license.lifetime} onClick={() => void buyLicense('monthly')} className="mt-4 w-full rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{license.monthly ? 'Subscription active' : 'Pay monthly in BNB'}</button></div><div className="rounded-2xl border border-[#00F5D4]/20 bg-[#00F5D4]/[.04] p-4"><p className="text-xs font-semibold text-white">Lifetime licence</p><p className="mt-1 text-xl font-bold text-white">$2,500 <span className="text-xs font-normal text-slate-500">one-time</span></p><button disabled={!ready || busy || !wallet.connected || license.lifetime} onClick={() => void buyLicense('lifetime')} className="mt-4 w-full rounded-xl bg-[#00F5D4] px-4 py-2.5 text-xs font-bold text-[#041018] disabled:opacity-40">{license.lifetime ? 'Lifetime licence active' : 'Pay lifetime in BNB'}</button></div></div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-4">
        <p className="text-xs font-semibold text-white">Pay with an external BEP-20 token</p>
        <p className="mt-1 text-[10px] text-slate-500">Enter a payment token contract and an amount that converts to at least the oracle-priced licence fee. The splitter swaps the approved token to WBNB and credits the same 50/50 ledgers.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_180px]"><input value={paymentTokenAddress} onChange={e => setPaymentTokenAddress(e.target.value.trim())} placeholder="BEP-20 payment token CA" spellCheck={false} className="min-w-0 rounded-xl border border-white/10 bg-[#030812] px-3 py-2.5 font-mono text-xs text-white outline-none focus:border-violet-400/50"/><input value={paymentTokenAmount} onChange={e => setPaymentTokenAmount(e.target.value)} placeholder="Token amount" type="number" min="0" className="rounded-xl border border-white/10 bg-[#030812] px-3 py-2.5 text-xs text-white outline-none focus:border-violet-400/50"/></div>
        <div className="mt-2 grid grid-cols-2 gap-2"><button disabled={!ready || busy || !wallet.connected || !isAddress(paymentTokenAddress) || Number(paymentTokenAmount) <= 0 || license.lifetime} onClick={() => void buyLicenseWithToken('monthly')} className="rounded-xl border border-violet-400/30 px-3 py-2.5 text-[10px] font-bold text-violet-200 disabled:opacity-40">Pay monthly with BEP-20</button><button disabled={!ready || busy || !wallet.connected || !isAddress(paymentTokenAddress) || Number(paymentTokenAmount) <= 0 || license.lifetime} onClick={() => void buyLicenseWithToken('lifetime')} className="rounded-xl border border-[#00F5D4]/30 px-3 py-2.5 text-[10px] font-bold text-[#00F5D4] disabled:opacity-40">Pay lifetime with BEP-20</button></div>
      </div>
      <p className="mt-3 text-[10px] text-slate-500">Payment is sent to NanoCreatorSuite, which forwards the oracle-priced fee to the immutable NanoTreasurySplitter. The splitter applies its 50/50 admin/ecosystem accounting.</p>
    </section>

    <section className="rounded-3xl border border-white/10 bg-[#09111d]/90 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-white">2. Token strategy</h2><Coins className="h-4 w-4 text-[#00F5D4]"/></div>
      <label className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">Any BEP-20 contract address</label>
      <div className="flex flex-col gap-2 sm:flex-row"><input value={tokenAddress} onChange={e => { setTokenAddress(e.target.value.trim()); setTokenInfo(null); setStrategy(null); }} placeholder="0xâ¦ token contract address" spellCheck={false} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#030812] px-3 py-3 font-mono text-xs text-white outline-none focus:border-[#00F5D4]/50"/><button onClick={() => void refresh()} disabled={!ready || !wallet.connected || !tokenValid || loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-xs font-semibold text-white disabled:opacity-40"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}/> Load token</button></div>
      {tokenInfo && strategy && <div className="mt-4 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 p-3"><div><p className="text-sm font-semibold text-white">{tokenInfo.name} ({tokenInfo.symbol})</p><p className="font-mono text-[10px] text-slate-500">{short(normalizedToken)} Â· {tokenInfo.decimals} decimals</p></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-slate-300">Tier {String(strategy.licensedTier)}</span></div>
        {(strategy.licensedTier === 0n || (strategy.licensedTier === 1n && license.monthly)) && <button onClick={() => void register()} disabled={busy || (!license.lifetime && !license.monthly)} className="w-full rounded-xl bg-violet-500 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">{strategy.licensedTier === 0n ? 'Register this token to my licence' : 'Renew this token strategy licence'}</button>}
        {strategy.licensedTier > 0n && <><div className="grid grid-cols-2 gap-2 sm:grid-cols-3"><div className="rounded-xl bg-black/20 p-3"><p className="text-[9px] uppercase text-slate-500">Your WBNB ledger</p><p className="mt-1 font-mono text-sm text-white">{amount(strategy.wbnbBalance)}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-[9px] uppercase text-slate-500">Your {tokenInfo.symbol} ledger</p><p className="mt-1 font-mono text-sm text-white">{amount(strategy.tokenInventory, tokenInfo.decimals)}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-[9px] uppercase text-slate-500">Purchased inventory</p><p className="mt-1 font-mono text-sm text-white">{amount(strategy.purchasedTokenInventory, tokenInfo.decimals)}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-[9px] uppercase text-slate-500">Cost basis (WBNB)</p><p className="mt-1 font-mono text-sm text-white">{amount(strategy.costBasisWbnb)}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-[9px] uppercase text-slate-500">Realized profit (WBNB)</p><p className="mt-1 font-mono text-sm text-white">{amount(strategy.realizedProfit)}</p></div></div>
        <button onClick={() => void toggle()} disabled={busy} className={`w-full rounded-xl px-4 py-3 text-xs font-bold ${strategy.active ? 'border border-amber-400/30 bg-amber-400/10 text-amber-200' : 'bg-[#39FF14] text-[#061006]'}`}>{strategy.active ? 'Pause this token strategy' : 'Activate this token strategy'}</button>
        <div className="grid gap-3 md:grid-cols-2"><div className="rounded-xl border border-white/10 p-3"><p className="mb-2 text-xs font-semibold text-white">Fund isolated ledger</p><label className="mb-1 block text-[10px] text-slate-500">BNB amount (wrapped to WBNB)</label><input value={bnbDeposit} onChange={e => setBnbDeposit(e.target.value)} type="number" min="0" className="mb-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"/><label className="mb-1 block text-[10px] text-slate-500">{tokenInfo.symbol} amount</label><input value={tokenDeposit} onChange={e => setTokenDeposit(e.target.value)} type="number" min="0" className="mb-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"/><button onClick={() => void fund()} disabled={busy || strategy.licensedTier === 0n} className="w-full rounded-lg bg-[#00F5D4] px-3 py-2.5 text-xs font-bold text-[#041018] disabled:opacity-40">Deposit to my ledger</button></div><div className="rounded-xl border border-white/10 p-3"><p className="mb-2 text-xs font-semibold text-white">Withdraw from isolated ledger</p><label className="mb-1 block text-[10px] text-slate-500">WBNB amount</label><input value={bnbWithdraw} onChange={e => setBnbWithdraw(e.target.value)} type="number" min="0" className="mb-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"/><label className="mb-1 block text-[10px] text-slate-500">{tokenInfo.symbol} amount</label><input value={tokenWithdraw} onChange={e => setTokenWithdraw(e.target.value)} type="number" min="0" className="mb-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"/><button onClick={() => void withdraw()} disabled={busy} className="w-full rounded-lg border border-white/15 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-40">Withdraw my funds</button></div></div></>}
      </div>}
      {error && <p className="mt-3 break-words text-xs text-rose-300">{error}</p>}
    </section>

    <section className="rounded-3xl border border-white/10 bg-[#09111d]/90 p-4 sm:p-5"><div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold text-white"><Activity className="h-4 w-4 text-[#00F5D4]"/>Strategy activity</h2><button onClick={() => void refresh()} className="text-[10px] text-slate-400 hover:text-white">Refresh</button></div>{activity.length === 0 ? <p className="py-5 text-center text-xs text-slate-500">No on-chain activity found for this wallet/token pair.</p> : <div className="space-y-2">{activity.map((item, i) => <div key={`${item.hash}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-black/20 p-3"><div><p className="text-xs font-semibold text-white">{item.label}</p><p className="text-[10px] text-slate-500">{item.detail}</p></div><a href={`https://bscscan.com/tx/${item.hash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-[#00F5D4]">View <ExternalLink className="h-3 w-3"/></a></div>)}</div>}</section>
    {txHash && <a href={`https://bscscan.com/tx/${txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs text-[#00F5D4]">Last transaction {short(txHash)} <ExternalLink className="h-3 w-3"/></a>}
    <p className="flex items-center gap-2 text-[10px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400"/> Customer accounting is isolated by (wallet, token). Keepers can trade only within the licensed strategy's ledger.</p>
  </div>;
};
