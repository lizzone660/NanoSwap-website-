import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Flame, Layers, ShieldCheck, TrendingUp, Wallet, X } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { BurnFloorTreasuryWidget } from './BurnFloorTreasuryWidget';

export const DocsModal: React.FC = () => {
  const {
    docsModalOpen,
    setDocsModalOpen,
    addNanoToWallet,
    switchNetwork,
    wallet,
    t,
  } = useNanoSwap();

  return (
    <AnimatePresence>
      {docsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDocsModalOpen(false)}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto glass-panel-cyan rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-mono-num text-[#00F5D4] uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Tokenomics &amp; Protocol Mechanics
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
                  $NANO Ecosystem Blueprint
                </h2>
              </div>
              <button
                onClick={() => setDocsModalOpen(false)}
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white"
                aria-label="Close docs modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1B Supply Breakdown Visual */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-display font-bold text-white">1,000,000,000 $NANO Total Supply</span>
                <span className="font-mono-num text-xs text-[#39FF14]">Hard Floor: 500,000,000</span>
              </div>
              <div className="h-5 rounded-full overflow-hidden flex border border-white/15 bg-[#050912]">
                <div
                  className="bg-gradient-to-r from-[#00F5D4] to-[#39FF14] flex items-center justify-center text-[10px] font-bold text-[#030508]"
                  style={{ width: '90%' }}
                >
                  90% Market / Liquidity / Curve
                </div>
                <div
                  className="bg-gradient-to-r from-[#9D4EDD] to-[#FFBE0B] flex items-center justify-center text-[10px] font-bold text-[#030508]"
                  style={{ width: '10%' }}
                >
                  10%
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                  <p className="font-mono-num font-bold text-[#00F5D4] text-base">900,000,000 (90%)</p>
                  <p className="text-slate-400 mt-0.5">Open market, bonding curve &amp; Tri-DEX LP pools.</p>
                </div>
                <div className="p-3 rounded-2xl bg-[#050912] border border-white/10">
                  <p className="font-mono-num font-bold text-[#FFBE0B] text-base">100,000,000 (10%)</p>
                  <p className="text-slate-400 mt-0.5">Dev / Core Ecosystem allocation (vested).</p>
                </div>
              </div>
            </div>

            {/* 4 Key Mechanics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-[#050912] border border-[#00F5D4]/30 space-y-1.5">
                <Layers className="w-5 h-5 text-[#00F5D4]" />
                <p className="font-display font-bold text-base text-white">$17K × 3 Tri-DEX Migration</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  At graduation, <span className="font-mono-num text-[#00F5D4]">$17,000</span> liquidity seeds each of NanoSwap, PancakeSwap, and Biswap simultaneously at a <span className="font-mono-num text-[#39FF14]">1.9x ratio</span> for deep cross-DEX depth.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#050912] border border-[#39FF14]/30 space-y-1.5">
                <TrendingUp className="w-5 h-5 text-[#39FF14]" />
                <p className="font-display font-bold text-base text-white">+15% TWAP Stabilization</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Automated Time-Weighted Average Price stabilization triggers a <span className="font-mono-num text-[#39FF14]">+15%</span> buffer guard around migration candles to dampen launch volatility.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#050912] border border-[#FFBE0B]/30 space-y-1.5">
                <Flame className="w-5 h-5 text-[#FFBE0B]" />
                <p className="font-display font-bold text-base text-white">1% Burn → 500M Supply Floor</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Every eligible ecosystem fee flow burns <span className="font-mono-num text-[#FFBE0B]">1%</span> in $NANO permanently until circulating supply reaches the hard <span className="font-mono-num text-white">500M</span> floor, then halts automatically.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#050912] border border-[#9D4EDD]/30 space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-[#C77DFF]" />
                <p className="font-display font-bold text-base text-white">Global Cheapest Fee Stack</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <span className="text-[#39FF14] font-semibold">$0.00</span> token creation forever · <span className="text-[#00F5D4] font-semibold">0.00%</span> stablecoin swaps · <span className="text-white font-semibold">0.10%</span> standard swaps · <span className="text-[#FFBE0B] font-semibold">0.00% / 0.25%</span> bonding curve.
                </p>
              </div>
            </div>

            {/* Live Burn Floor & Treasury Counter */}
            <BurnFloorTreasuryWidget />

            {/* 1-Click Wallet Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
              <button
                onClick={addNanoToWallet}
                className="led-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Wallet className="w-3.5 h-3.5" /> {t.addNanoBtn} (EIP-747)
              </button>
              <button
                onClick={() => switchNetwork(wallet.chainId === 56 ? 97 : 56)}
                className="px-4 py-2.5 rounded-xl border border-[#00F5D4]/45 bg-[#00F5D4]/10 text-[#00F5D4] text-xs font-bold hover:bg-[#00F5D4]/20"
              >
                {wallet.chainId === 56 ? 'Switch to BSC Testnet (97)' : `${t.switchBscBtn} (56)`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
