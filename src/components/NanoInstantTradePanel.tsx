import React from 'react';
import { BrowserProvider, Contract, JsonRpcProvider, formatUnits, parseUnits } from 'ethers';
import { ArrowDownUp, Loader2, Radio, ShieldCheck, TrendingUp, Wallet } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { getDeployedForChain, getRpcUrl, isContractDeployed } from '../config/web3Config';
import { NANO_LENS_ABI, NANO_MIGRATION_CONTROLLER_ABI } from '../abi/v1';
import { NANO_DEX_ROUTER_ABI, ERC20_ABI } from '../abi/dex';
import { NANO_V3_SINGLETON_POOL_ABI } from '../abi/v3';

type Side = 'BUY' | 'SELL';
type DexRoute = 'v2' | 'v3';
type MarketState = {
  graduated: boolean; reserveWei: bigint; targetBnbWei: bigint; feeBps: bigint;
  nanoPerBnb: bigint; pancakePerBnb: bigint; biswapPerBnb: bigint; nanoBalance: bigint;
};

const WBNB_ABI = ['function deposit() payable', 'function withdraw(uint256)', 'function approve(address,uint256) returns(bool)'];
const fmt = (value: bigint, decimals = 18, places = 4) => {
  const n = Number(formatUnits(value, decimals));
  return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: places }) : 'â';
};

export const NanoInstantTradePanel: React.FC = () => {
  const { wallet, discoveredWallets, setWalletModalOpen, pushToast } = useNanoSwap();
  const [side, setSide] = React.useState<Side>('BUY');
  const [route, setRoute] = React.useState<DexRoute>('v2');
  const [amount, setAmount] = React.useState('0.01');
  const [market, setMarket] = React.useState<MarketState | null>(null);
  const [quote, setQuote] = React.useState<bigint | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [txHash, setTxHash] = React.useState('');
  const [readError, setReadError] = React.useState('');

  const chainId = wallet.chainId || 56;
  const cfg = getDeployedForChain(chainId);
  const lensReady = isContractDeployed(cfg.nanoLens);
  const curveReady = isContractDeployed(cfg.nanoMigrationController);
  const tokenReady = isContractDeployed(cfg.nanoToken);
  const v2Address = cfg.nanoDexRouter || cfg.nanoRouter;
  const v2Ready = isContractDeployed(v2Address);
  const v3PoolId = (cfg.v3 as any)?.poolIds?.nanoWbnb;
  const v3Ready = isContractDeployed(cfg.v3?.singletonPool) && v3PoolId !== undefined && v3PoolId !== null;
  const contractsReady = lensReady && curveReady && tokenReady && isContractDeployed(cfg.wbnb);

  const activeWallet = discoveredWallets.find((item) => item.rdns === wallet.provider || item.name === wallet.providerName);
  const getSignerProvider = React.useCallback(() => {
    if (!activeWallet) throw new Error('Reconnect the wallet to authorize an on-chain transaction.');
    return new BrowserProvider(activeWallet.provider);
  }, [activeWallet]);

  React.useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (!contractsReady) { if (!cancelled) { setMarket(null); setReadError(''); setLoading(false); } return; }
      if (!cancelled) setLoading(true);
      try {
        const provider = new JsonRpcProvider(getRpcUrl(chainId));
        const lens = new Contract(cfg.nanoLens, NANO_LENS_ABI, provider);
        const controller = new Contract(cfg.nanoMigrationController, NANO_MIGRATION_CONTROLLER_ABI, provider);
        const nano = new Contract(cfg.nanoToken, ERC20_ABI, provider);
        const [snapshot, graduated, reserveWei, targetBnbWei, feeBps, nanoBalance] = await Promise.all([
          lens.snapshot([], cfg.wbnb, parseUnits('1', 18)), controller.graduated(), controller.reserveWei(),
          controller.targetBnbWei(), controller.FEE_BPS(), wallet.connected ? nano.balanceOf(wallet.address) : Promise.resolve(0n),
        ]);
        if (!cancelled) {
          setMarket({ graduated, reserveWei, targetBnbWei, feeBps, nanoPerBnb: snapshot.nanoSwapPrice, pancakePerBnb: snapshot.pancakePrice, biswapPerBnb: snapshot.biswapPrice, nanoBalance });
          setReadError('');
        }
      } catch (error) {
        if (!cancelled) { setMarket(null); setReadError(error instanceof Error ? error.message : 'On-chain market snapshot unavailable.'); }
      } finally { if (!cancelled) setLoading(false); }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 20_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [chainId, cfg.nanoLens, cfg.nanoMigrationController, cfg.nanoToken, cfg.wbnb, contractsReady, wallet.address, wallet.connected]);

  React.useEffect(() => {
    let cancelled = false;
    const calculate = async () => {
      setQuote(null);
      if (!market || !contractsReady || !amount.trim() || Number(amount) <= 0) return;
      try {
        const provider = new JsonRpcProvider(getRpcUrl(chainId));
        const controller = new Contract(cfg.nanoMigrationController, NANO_MIGRATION_CONTROLLER_ABI, provider);
        if (!market.graduated) {
          if (side === 'BUY') {
            const input = parseUnits(amount, 18);
            const net = input * (10_000n - market.feeBps) / 10_000n;
            const out = await controller.quoteBuy(net) as bigint;
            if (!cancelled) setQuote(out);
          } else {
            const input = parseUnits(amount, 18);
            const gross = await controller.quoteSell(input) as bigint;
            if (!cancelled) setQuote(gross * (10_000n - market.feeBps) / 10_000n);
          }
          return;
        }
        if (route === 'v2' && v2Ready) {
          const router = new Contract(v2Address, NANO_DEX_ROUTER_ABI, provider);
          const input = parseUnits(amount, 18);
          const path = side === 'BUY' ? [cfg.wbnb, cfg.nanoToken] : [cfg.nanoToken, cfg.wbnb];
          const amounts = await router.getAmountsOut(input, path) as bigint[];
          if (!cancelled) setQuote(amounts[amounts.length - 1]);
        } else if (route === 'v3' && v3Ready) {
          const pool = new Contract(cfg.v3.singletonPool, NANO_V3_SINGLETON_POOL_ABI, provider);
          const state = await pool.pools(BigInt(String(v3PoolId)));
          const input = parseUnits(amount, 18);
          const rate = BigInt(state.fee) + BigInt(state.volatilityFee);
          const denominator = 1_000_000n;
          let out: bigint;
          if (side === 'BUY') {
            const fee = input * rate / denominator;
            const net = input - fee;
            out = net * BigInt(state.tokenReserve) / (BigInt(state.wbnbReserve) + net);
          } else {
            const gross = input * BigInt(state.wbnbReserve) / (BigInt(state.tokenReserve) + input);
            out = gross - gross * rate / denominator;
          }
          if (!cancelled) setQuote(out);
        }
      } catch { if (!cancelled) setQuote(null); }
    };
    void calculate();
    return () => { cancelled = true; };
  }, [amount, chainId, cfg.nanoMigrationController, cfg.nanoToken, cfg.wbnb, cfg.v3?.singletonPool, contractsReady, market, route, side, v2Address, v2Ready, v3PoolId, v3Ready]);

  const displayedQuote = quote === null ? 'â' : side === 'BUY' ? `${fmt(quote)} NANO` : `${fmt(quote)} BNB`;
  const progress = market && market.targetBnbWei > 0n ? Number(market.reserveWei * 10_000n / market.targetBnbWei) / 100 : 0;
  const routeLabel = market?.graduated ? (route === 'v2' ? 'NanoSwap V2 router' : 'Nano V3 singleton') : 'MigrationController curve';

  const execute = async () => {
    if (!wallet.connected) { setWalletModalOpen(true); return; }
    if (!contractsReady || !market || quote === null || quote <= 0n) { pushToast({ title: 'Trading unavailable', description: 'The required NanoSwap contracts or a valid quote are not available on this network.', variant: 'warning' }); return; }
    if (chainId !== 56 && chainId !== 97) { pushToast({ title: 'Unsupported network', description: 'Switch to BNB Smart Chain before trading.', variant: 'warning' }); return; }
    setBusy(true); setTxHash('');
    try {
      const provider = getSignerProvider();
      const signer = await provider.getSigner();
      const user = await signer.getAddress();
      const minOut = quote * 98n / 100n;
      let tx: any;
      let v3UnwrapAmount = 0n;
      if (!market.graduated) {
        const controller = new Contract(cfg.nanoMigrationController, NANO_MIGRATION_CONTROLLER_ABI, signer);
        if (side === 'BUY') tx = await controller.buy(minOut, { value: parseUnits(amount, 18) });
        else {
          const token = new Contract(cfg.nanoToken, ERC20_ABI, signer);
          const tokenAmount = parseUnits(amount, 18);
          const allowance = await token.allowance(user, cfg.nanoMigrationController) as bigint;
          if (allowance < tokenAmount) { const approval = await token.approve(cfg.nanoMigrationController, tokenAmount); await approval.wait(); }
          tx = await controller.sell(tokenAmount, minOut);
        }
      } else if (route === 'v2') {
        const router = new Contract(v2Address, NANO_DEX_ROUTER_ABI, signer);
        const deadline = Math.floor(Date.now() / 1000) + 900;
        if (side === 'BUY') tx = await router.swapExactETHForTokens(minOut, [cfg.wbnb, cfg.nanoToken], user, deadline, { value: parseUnits(amount, 18) });
        else {
          const token = new Contract(cfg.nanoToken, ERC20_ABI, signer);
          const tokenAmount = parseUnits(amount, 18);
          const allowance = (await token.allowance(user, v2Address)) as bigint;
          if (allowance < tokenAmount) { const approval = await token.approve(v2Address, tokenAmount); await approval.wait(); }
          tx = await router.swapExactTokensForETH(tokenAmount, minOut, [cfg.nanoToken, cfg.wbnb], user, deadline);
        }
      } else {
        const poolAddress = cfg.v3.singletonPool;
        const pool = new Contract(poolAddress, NANO_V3_SINGLETON_POOL_ABI, signer);
        const poolId = BigInt(String(v3PoolId));
        const input = parseUnits(amount, 18);
        if (side === 'BUY') {
          const wbnb = new Contract(cfg.wbnb, WBNB_ABI, signer);
          await (await wbnb.deposit({ value: input })).wait();
          await (await wbnb.approve(poolAddress, input)).wait();
          tx = await pool.swapExactInput(poolId, true, input, minOut, user);
        } else {
          const token = new Contract(cfg.nanoToken, ERC20_ABI, signer);
          const allowance = await token.allowance(user, poolAddress) as bigint;
          if (allowance < input) { const approval = await token.approve(poolAddress, input); await approval.wait(); }
          v3UnwrapAmount = await pool.swapExactInput.staticCall(poolId, false, input, minOut, user) as bigint;
          tx = await pool.swapExactInput(poolId, false, input, minOut, user);
        }
      }
      setTxHash(tx.hash);
      const receipt = await tx.wait();
      if (receipt?.status !== 1) throw new Error('The transaction did not confirm successfully.');
      if (v3UnwrapAmount > 0n) {
        const wbnb = new Contract(cfg.wbnb, WBNB_ABI, signer);
        await (await wbnb.withdraw(v3UnwrapAmount)).wait();
      }
      pushToast({ title: `${side} $NANO confirmed`, description: `${routeLabel} Â· ${tx.hash.slice(0, 10)}â¦`, variant: 'success' });
    } catch (error) {
      pushToast({ title: 'Trade failed', description: error instanceof Error ? error.message : 'Wallet transaction failed.', variant: 'error' });
    } finally { setBusy(false); }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-[#00F5D4]/25 bg-gradient-to-br from-[#071521] via-[#08111e] to-[#101026] p-4 shadow-[0_18px_55px_rgba(0,245,212,.07)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#00F5D4]"><Radio className="h-3.5 w-3.5"/> Live market</div><h2 className="font-display text-xl font-bold text-white sm:text-2xl">$NANO Instant Buy / Sell</h2><p className="mt-1 text-xs text-slate-400">Direct on-chain quotes Â· non-custodial execution</p></div>
        <span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${contractsReady && market ? 'border-[#39FF14]/30 bg-[#39FF14]/10 text-[#39FF14]' : 'border-amber-400/30 bg-amber-400/10 text-amber-200'}`}>{contractsReady && market ? (market.graduated ? 'DEX LIVE' : 'CURVE LIVE') : 'DEPLOYMENT PENDING'}</span>
      </div>
      {!contractsReady || !market ? (
        <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/[.06] p-3 text-xs text-amber-100"><p className="font-semibold">Trading contracts are not configured on this network.</p><p className="mt-1 text-amber-100/70">The panel will enable live NanoLens snapshots and on-chain trades after the NanoToken, NanoLens, NanoMigrationController and DEX addresses are deployed. No demo quote is shown.</p>{readError && <p className="mt-2 break-words text-[10px] text-amber-200/70">{readError}</p>}</div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[9px] uppercase tracking-wider text-slate-500">NanoSwap Â· NANO / BNB</p><p className="mt-1 font-mono-num text-sm font-bold text-white">{fmt(market.nanoPerBnb,18,2)}</p></div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[9px] uppercase tracking-wider text-slate-500">Pancake Â· NANO / BNB</p><p className="mt-1 font-mono-num text-sm font-bold text-white">{fmt(market.pancakePerBnb,18,2)}</p></div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[9px] uppercase tracking-wider text-slate-500">Biswap Â· NANO / BNB</p><p className="mt-1 font-mono-num text-sm font-bold text-white">{fmt(market.biswapPerBnb,18,2)}</p></div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[9px] uppercase tracking-wider text-slate-500">Curve reserve progress</p><p className="mt-1 font-mono-num text-sm font-bold text-white">{market.graduated ? 'Graduated' : `${progress.toFixed(2)}%`}</p></div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
            <div>
              <div className="mb-2 flex gap-2"><button onClick={() => setSide('BUY')} className={`rounded-lg px-4 py-2 text-xs font-bold ${side === 'BUY' ? 'bg-[#00F5D4] text-[#031018]' : 'border border-white/10 text-slate-400'}`}>Buy</button><button onClick={() => setSide('SELL')} className={`rounded-lg px-4 py-2 text-xs font-bold ${side === 'SELL' ? 'bg-[#FFBE0B] text-[#1a1200]' : 'border border-white/10 text-slate-400'}`}>Sell</button></div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">{side === 'BUY' ? 'Spend BNB' : 'Sell NANO'}</label>
              <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" type="number" min="0" step="any" className="w-full rounded-xl border border-white/10 bg-[#030812] px-3 py-3 font-mono-num text-lg text-white outline-none focus:border-[#00F5D4]/60" />
            </div>
            <div className="hidden pb-3 text-slate-500 md:block"><ArrowDownUp className="h-5 w-5"/></div>
            <div className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="text-[10px] uppercase tracking-wider text-slate-500">Estimated receive</p><p className="mt-1 font-mono-num text-lg font-bold text-white">{displayedQuote}</p><p className="mt-1 text-[10px] text-slate-500">2% slippage protection Â· {routeLabel}</p></div>
          </div>
          {market.graduated && <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-[10px] uppercase tracking-wider text-slate-500">Route</span><button onClick={() => setRoute('v2')} disabled={!v2Ready} className={`rounded-lg border px-3 py-1.5 text-[10px] font-semibold ${route === 'v2' ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 text-slate-400'} disabled:opacity-30`}>NanoSwap V2</button><button onClick={() => setRoute('v3')} disabled={!v3Ready} className={`rounded-lg border px-3 py-1.5 text-[10px] font-semibold ${route === 'v3' ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 text-slate-400'} disabled:opacity-30`}>Nano V3</button><span className="text-[10px] text-slate-600">{!v3Ready ? 'V3 pool pending' : 'V3 pool ready'}</span></div>}
          {market.graduated && !v2Ready && !v3Ready && <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[.06] p-3 text-xs text-amber-100">Graduation is complete, but no NanoSwap V2 or V3 route is configured. DEX trading remains disabled.</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[10px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-[#39FF14]"/> Quotes and execution are read from the active BSC contracts.</div><button onClick={() => void execute()} disabled={busy || loading || quote === null || !wallet.connected || (market.graduated && ((route === 'v2' && !v2Ready) || (route === 'v3' && !v3Ready)))} className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#00F5D4] px-5 py-3 text-xs font-extrabold text-[#041018] transition hover:bg-[#6bffe9] disabled:cursor-not-allowed disabled:opacity-40">{busy ? <Loader2 className="h-4 w-4 animate-spin"/> : wallet.connected ? <TrendingUp className="h-4 w-4"/> : <Wallet className="h-4 w-4"/>}{busy ? 'Confirmingâ¦' : wallet.connected ? `${side} $NANO` : 'Connect wallet'}</button></div>
          {txHash && <a className="mt-2 inline-block text-[10px] text-[#00F5D4] hover:underline" href={`https://bscscan.com/tx/${txHash}`} target="_blank" rel="noreferrer">View transaction on BscScan</a>}
        </>
      )}
    </section>
  );
};
