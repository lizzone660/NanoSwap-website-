import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  CandlestickChart,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Loader2,
  Radio,
  Rocket,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { NanoSwapProvider, useNanoSwap } from './context/NanoSwapContext';
import { TopNav } from './components/TopNav';
import { SwapPage } from './components/SwapPage';
import { ProTradePage } from './components/ProTradePage';
import { LaunchpadPage } from './components/LaunchpadPage';
import { PoolsPage } from './components/PoolsPage';
import { ToolsPage } from './components/ToolsPage';
import { TreasuryPage } from './components/TreasuryPage';
import { WalletModal } from './components/WalletModal';
import { SmartContractsModal } from './components/SmartContractsModal';
import { DocsModal } from './components/DocsModal';
import { VerifiedContractsFooter } from './components/VerifiedContractsFooter';
import { GlobalDrawers } from './components/GlobalDrawers';
import { ToastContainer } from './components/ToastContainer';
import { NavPage } from './types/nanoswap';
import { ProtocolHubPage, ProtocolHubTab } from './components/ProtocolHubPage';

const AppShell: React.FC = () => {
  const {
    activePage,
    setActivePage,
    pendingTx,
    clearPendingTx,
    explorerTxUrl,
    wallet,
    switchNetwork,
    t,
  } = useNanoSwap();

  const [protocolTab, setProtocolTab] = React.useState<ProtocolHubTab | null>(null);
  React.useEffect(() => { setProtocolTab(null); }, [activePage]);

  const isTestnet = wallet.chainId === 97;
  const isWrongNet = wallet.connected && wallet.chainId !== 56 && wallet.chainId !== 97;

  const mobileNavItems: Array<{ id: NavPage; label: string; icon: React.ReactNode }> = [
    { id: 'swap', label: t.navSwap, icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: 'pro-trade', label: t.navChartTrade, icon: <CandlestickChart className="w-4 h-4" /> },
    { id: 'launchpad', label: t.navLaunchpad, icon: <Rocket className="w-4 h-4" /> },
    { id: 'pools', label: t.navPools, icon: <Droplets className="w-4 h-4" /> },
    { id: 'tools', label: t.navTools, icon: <Wrench className="w-4 h-4" /> },
  ];

  return (
    <div className="h-[100dvh] min-h-0 flex flex-col bg-[#030508] text-slate-100 relative overflow-hidden app-shell">
      {/* Ambient Cyber-Quantum Lighting */}
      <div className="pointer-events-none fixed inset-0 cyber-grid-bg opacity-80 transition-opacity duration-300" />
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[640px] h-[420px] rounded-full bg-[#00F5D4]/[0.07] blur-[140px]" />
      <div className="pointer-events-none fixed top-1/3 -right-32 w-[520px] h-[520px] rounded-full bg-[#9D4EDD]/[0.08] blur-[150px]" />
      <div className="pointer-events-none fixed bottom-0 left-0 w-[480px] h-[360px] rounded-full bg-[#39FF14]/[0.045] blur-[140px]" />

      <div className="relative z-40 shrink-0"><TopNav /></div>

      {/* Network Mode Banner (BSC Mainnet / Testnet + Faucet Helper) */}
      <div
        className={`relative z-30 border-b text-[11px] font-mono-num ${
          isWrongNet
            ? 'bg-rose-500/12 border-rose-500/35 text-rose-200'
            : isTestnet
            ? 'bg-[#FFBE0B]/10 border-[#FFBE0B]/30 text-[#FFBE0B]'
            : 'bg-[#040A12]/80 border-[#39FF14]/15 text-slate-300'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className={`w-3.5 h-3.5 ${isWrongNet ? 'text-rose-400' : isTestnet ? 'text-[#FFBE0B]' : 'text-[#39FF14]'}`} />
            <span>
              {isWrongNet
                ? `Unsupported Network (Chain ID ${wallet.chainId}) — Switch to BNB Smart Chain`
                : isTestnet
                ? 'BSC Testnet Mode (Chain ID 97) · Free sandbox environment'
                : 'BNB Smart Chain Mainnet (Chain ID 56) · Live non-custodial DEX'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isTestnet && (
              <a
                href="https://www.bnbchain.org/en/testnet-faucet"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#00F5D4] hover:underline"
              >
                {t.faucetBtn} <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              onClick={() => switchNetwork(isWrongNet || isTestnet ? 56 : 97)}
              className="font-semibold underline decoration-dotted hover:text-white transition-colors"
            >
              {isWrongNet || isTestnet ? `${t.switchBscBtn} (56)` : 'Switch to Testnet (97)'}
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-30 shrink-0 border-b border-white/10 bg-[#050912]/90 px-3 py-2 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] gap-2 overflow-x-auto overscroll-x-contain">
          {([
            ['defi', 'DeFi V2'], ['socialfi', 'SocialFi V2'], ['commerce', 'Commerce V2'], ['telemetry', 'Ecosystem Telemetry'],
          ] as Array<[ProtocolHubTab, string]>).map(([tab, label]) => (
            <button key={tab} onClick={() => setProtocolTab(tab)} className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors ${protocolTab === tab ? 'border-[#00F5D4]/50 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-white/10 text-slate-400 hover:text-white'}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Live On-Chain Transaction Tracker HUD (Pending -> Confirmed) */}
      <AnimatePresence>
        {pendingTx.status !== 'idle' && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="relative z-30 max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-3"
          >
            <div
              className={`rounded-2xl px-4 py-3 backdrop-blur-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                pendingTx.status === 'confirmed'
                  ? 'bg-[#39FF14]/12 border-[#39FF14]/45 text-[#39FF14]'
                  : pendingTx.status === 'failed'
                  ? 'bg-rose-500/12 border-rose-500/45 text-rose-300'
                  : 'bg-[#00F5D4]/12 border-[#00F5D4]/45 text-[#00F5D4]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {(pendingTx.status === 'signing' || pendingTx.status === 'pending') && (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                )}
                {pendingTx.status === 'confirmed' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                {pendingTx.status === 'failed' && <XCircle className="w-4 h-4 shrink-0" />}
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{pendingTx.label}</p>
                  {pendingTx.error && <p className="text-[11px] text-rose-200 truncate">{pendingTx.error}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {pendingTx.txHash && (
                  <a
                    href={explorerTxUrl(pendingTx.txHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono-num text-[#00F5D4] hover:underline"
                  >
                    BscScan ({pendingTx.txHash.slice(0, 10)}...)
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {(pendingTx.status === 'confirmed' || pendingTx.status === 'failed') && (
                  <button
                    onClick={clearPendingTx}
                    className="p-1 text-slate-300 hover:text-white"
                    aria-label="Dismiss transaction tracker"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y app-shell-scroll">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {protocolTab ? <ProtocolHubPage activeTab={protocolTab} onTabChange={setProtocolTab} /> : (
              <>
                {activePage === 'swap' && <SwapPage />}
                {activePage === 'pro-trade' && <ProTradePage />}
                {activePage === 'launchpad' && <LaunchpadPage />}
                {activePage === 'pools' && <PoolsPage />}
                {activePage === 'tools' && <ToolsPage />}
                {activePage === 'treasury' && <TreasuryPage />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <VerifiedContractsFooter />

      {/* Sleek Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#050912]/95 backdrop-blur-xl border-t border-white/10 px-1 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {mobileNavItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
                  active
                    ? 'text-[#00F5D4] bg-[#00F5D4]/12'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <WalletModal />
      <SmartContractsModal />
      <DocsModal />
      <GlobalDrawers />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <NanoSwapProvider>
      <AppShell />
    </NanoSwapProvider>
  );
}
