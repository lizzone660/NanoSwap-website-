import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, Loader2, Radio, X, XCircle, ArrowLeftRight, CandlestickChart, Sparkles, Rocket } from 'lucide-react';
import { NanoSwapProvider, useNanoSwap } from './context/NanoSwapContext';
import { TopNav } from './components/TopNav';
import { SwapPage } from './components/SwapPage';
import { ProTradePage } from './components/ProTradePage';
import { PoolsPage } from './components/PoolsPage';
import { ToolsPage } from './components/ToolsPage';
import { TreasuryPage } from './components/TreasuryPage';
import { WalletModal } from './components/WalletModal';
import { SmartContractsModal } from './components/SmartContractsModal';
import { DocsModal } from './components/DocsModal';
import { GlobalDrawers } from './components/GlobalDrawers';
import { ToastContainer } from './components/ToastContainer';
import { ProtocolHubPage, type ProtocolHubTab } from './components/ProtocolHubPage';
import { BottomNav, DesktopSubnav, type PrimaryTab } from './components/BottomNav';
import { PortfolioView } from './components/PortfolioView';
import { MoreMenu } from './components/MoreMenu';
import type { NavPage } from './types/nanoswap';

const AppShell: React.FC = () => {
  const { activePage, setActivePage, pendingTx, clearPendingTx, explorerTxUrl, wallet, switchNetwork, t } = useNanoSwap();
  const [primaryTab, setPrimaryTab] = React.useState<PrimaryTab>('trade');
  const [tradeView, setTradeView] = React.useState<'swap' | 'pro-trade'>('swap');
  const [protocolTab, setProtocolTab] = React.useState<ProtocolHubTab>('launchpad');
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [secondaryPage, setSecondaryPage] = React.useState<NavPage | null>(null);

  React.useEffect(() => {
    if (activePage === 'swap') { setPrimaryTab('trade'); setTradeView('swap'); setSecondaryPage(null); }
    else if (activePage === 'pro-trade') { setPrimaryTab('trade'); setTradeView('pro-trade'); setSecondaryPage(null); }
    else if (activePage === 'launchpad') { setPrimaryTab('tokens'); setProtocolTab('launchpad'); setSecondaryPage(null); }
  }, [activePage]);

  const isTestnet = wallet.chainId === 97;
  const isWrongNet = wallet.connected && wallet.chainId !== 56 && wallet.chainId !== 97;

  const selectPrimary = (tab: PrimaryTab) => {
    setPrimaryTab(tab);
    if (tab === 'more') setMoreOpen(true);
    else { setMoreOpen(false); setSecondaryPage(null); }
  };
  const openSecondary = (page: NavPage) => {
    setSecondaryPage(page);
    setMoreOpen(false);
    setPrimaryTab('more');
    setActivePage(page);
  };

  return (
    <div className="app-shell relative flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#030508] text-slate-100">
      <div className="pointer-events-none fixed inset-0 cyber-grid-bg opacity-80 transition-opacity duration-300" />
      <div className="pointer-events-none fixed -top-40 left-1/4 h-[420px] w-[640px] rounded-full bg-[#00F5D4]/[0.07] blur-[140px]" />
      <div className="pointer-events-none fixed -right-32 top-1/3 h-[520px] w-[520px] rounded-full bg-[#9D4EDD]/[0.08] blur-[150px]" />
      <div className="pointer-events-none fixed bottom-0 left-0 h-[360px] w-[480px] rounded-full bg-[#39FF14]/[0.045] blur-[140px]" />

      <div className="relative z-40 shrink-0"><TopNav /></div>

      <div className={`relative z-30 shrink-0 border-b px-4 py-1.5 text-[10px] font-mono-num sm:text-[11px] ${isWrongNet ? 'border-rose-500/35 bg-rose-500/10 text-rose-200' : isTestnet ? 'border-[#FFBE0B]/30 bg-[#FFBE0B]/10 text-[#FFBE0B]' : 'border-[#39FF14]/15 bg-[#040A12]/80 text-slate-400'}`}>
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2"><Radio className={`h-3.5 w-3.5 shrink-0 ${isWrongNet ? 'text-rose-400' : isTestnet ? 'text-[#FFBE0B]' : 'text-[#39FF14]'}`}/><span className="truncate">{isWrongNet ? `Unsupported network · Chain ${wallet.chainId}` : isTestnet ? 'BSC Testnet · Sandbox' : 'BNB Smart Chain · Mainnet'}</span></span>
          <button onClick={()=>switchNetwork(isWrongNet || isTestnet ? 56 : 97)} className="shrink-0 font-semibold underline decoration-dotted hover:text-white">{isWrongNet || isTestnet ? 'Switch to BSC' : 'Testnet'}</button>
          {isTestnet && <a href="https://www.bnbchain.org/en/testnet-faucet" target="_blank" rel="noreferrer" className="hidden shrink-0 text-[#00F5D4] hover:underline sm:inline">Faucet</a>}
        </div>
      </div>

      <DesktopSubnav active={primaryTab} onChange={selectPrimary}/>

      <AnimatePresence>
        {pendingTx.status !== 'idle' && <motion.div initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}} className="relative z-30 mx-auto w-full max-w-[1440px] px-3 pt-2 sm:px-6">
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs backdrop-blur-xl ${pendingTx.status==='confirmed'?'border-[#39FF14]/45 bg-[#39FF14]/10 text-[#39FF14]':pendingTx.status==='failed'?'border-rose-500/45 bg-rose-500/10 text-rose-300':'border-[#00F5D4]/45 bg-[#00F5D4]/10 text-[#00F5D4]'}`}>
            <div className="flex min-w-0 items-center gap-2.5">{(pendingTx.status==='signing'||pendingTx.status==='pending')&&<Loader2 className="h-4 w-4 shrink-0 animate-spin"/>}{pendingTx.status==='confirmed'&&<CheckCircle2 className="h-4 w-4 shrink-0"/>}{pendingTx.status==='failed'&&<XCircle className="h-4 w-4 shrink-0"/>}<div className="min-w-0"><p className="truncate font-semibold text-white">{pendingTx.label}</p>{pendingTx.error&&<p className="truncate text-[11px] text-rose-200">{pendingTx.error}</p>}</div></div>
            <div className="flex shrink-0 items-center gap-3">{pendingTx.txHash&&<a href={explorerTxUrl(pendingTx.txHash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono-num text-[#00F5D4] hover:underline">BscScan <ExternalLink className="h-3.5 w-3.5"/></a>}{(pendingTx.status==='confirmed'||pendingTx.status==='failed')&&<button onClick={clearPendingTx} aria-label="Dismiss transaction tracker" className="p-1 text-slate-300 hover:text-white"><X className="h-4 w-4"/></button>}</div>
          </div>
        </motion.div>}
      </AnimatePresence>

      <main className="app-shell-scroll relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain pb-24 touch-pan-y md:pb-6">
        <div className="mx-auto w-full max-w-[1440px] px-0 sm:px-4">
          {primaryTab === 'trade' && !secondaryPage && <div className="mx-auto max-w-6xl px-2 pt-3 sm:px-2 sm:pt-5">
            <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#00F5D4]">Non-custodial exchange</p><h1 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">Trade assets</h1></div><div className="flex rounded-xl border border-white/10 bg-white/[.03] p-1"><button onClick={()=>setTradeView('swap')} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${tradeView==='swap'?'bg-[#00F5D4]/12 text-[#00F5D4]':'text-slate-400'}`}><ArrowLeftRight className="h-3.5 w-3.5"/>Swap</button><button onClick={()=>setTradeView('pro-trade')} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${tradeView==='pro-trade'?'bg-[#00F5D4]/12 text-[#00F5D4]':'text-slate-400'}`}><CandlestickChart className="h-3.5 w-3.5"/>Pro Trade</button></div></div>
            <AnimatePresence mode="wait"><motion.div key={tradeView} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={{duration:.16}}>{tradeView==='swap'?<SwapPage/>:<ProTradePage/>}</motion.div></AnimatePresence>
          </div>}

          {primaryTab === 'tokens' && !secondaryPage && <div className="pt-3 sm:pt-5"><div className="mx-auto mb-3 flex max-w-6xl items-center gap-3 px-3 sm:px-2"><div className="rounded-xl border border-[#00F5D4]/20 bg-[#00F5D4]/10 p-2 text-[#00F5D4]"><Rocket className="h-4 w-4"/></div><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#00F5D4]">Launchpad & discovery</p><h1 className="font-display text-xl font-bold text-white sm:text-2xl">Tokens</h1></div></div><ProtocolHubPage activeTab={protocolTab} onTabChange={setProtocolTab}/></div>}

          {primaryTab === 'portfolio' && !secondaryPage && <PortfolioView/>}

          {primaryTab === 'more' && secondaryPage && <div className="pt-3 sm:pt-5">{secondaryPage==='pools'?<PoolsPage/>:secondaryPage==='tools'?<ToolsPage/>:secondaryPage==='treasury'?<TreasuryPage/>:secondaryPage==='pro-trade'?<ProTradePage/>:secondaryPage==='launchpad'?<ProtocolHubPage activeTab="launchpad"/>:<SwapPage/>}</div>}
          {primaryTab === 'more' && !secondaryPage && <div className="mx-auto max-w-xl px-4 py-12 text-center"><div className="mx-auto mb-4 w-fit rounded-2xl bg-[#00F5D4]/10 p-4 text-[#00F5D4]"><Sparkles className="h-7 w-7"/></div><h1 className="font-display text-2xl font-bold text-white">More from NanoSwap</h1><p className="mt-2 text-sm text-slate-400">Protocol tools, liquidity, treasury, alerts, documentation and settings.</p><button onClick={()=>setMoreOpen(true)} className="mt-5 rounded-xl border border-[#00F5D4]/35 bg-[#00F5D4]/10 px-5 py-2.5 text-sm font-semibold text-[#00F5D4]">Open menu</button></div>}
        </div>
      </main>

      <BottomNav active={primaryTab} onChange={selectPrimary}/>
      <MoreMenu open={moreOpen} onClose={()=>setMoreOpen(false)} onNavigate={openSecondary}/>
      <WalletModal/><SmartContractsModal/><DocsModal/><GlobalDrawers/><ToastContainer/>
    </div>
  );
};

export default function App() {
  return <NanoSwapProvider><AppShell/></NanoSwapProvider>;
}
