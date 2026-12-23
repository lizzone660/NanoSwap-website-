import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Code2, Copy, Download, X } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import { SMART_CONTRACT_TEMPLATES } from '../data/contracts';

export const SmartContractsModal: React.FC = () => {
  const { contractsModalOpen, setContractsModalOpen, pushToast } = useNanoSwap();
  const [activeId, setActiveId] = useState<string>(SMART_CONTRACT_TEMPLATES[0].id);
  const [copied, setCopied] = useState(false);

  const active =
    SMART_CONTRACT_TEMPLATES.find((c) => c.id === activeId) ?? SMART_CONTRACT_TEMPLATES[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(active.code);
    setCopied(true);
    pushToast({
      title: `Copied ${active.filename}`,
      description: 'Ready to paste into Remix, Hardhat, or Foundry.',
      variant: 'success',
    });
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = active.filename;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: `Downloaded ${active.filename}`,
      description: `${active.compiler} template saved locally.`,
      variant: 'info',
    });
  };

  return (
    <AnimatePresence>
      {contractsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setContractsModalOpen(false)}
            className="absolute inset-0 bg-[#020408]/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-5xl max-h-[88vh] flex flex-col rounded-3xl glass-panel-violet overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#9D4EDD]/20 border border-[#9D4EDD]/45 flex items-center justify-center">
                  <Code2 className="w-5 h-5 text-[#E0AAFF]" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-white">
                    NanoSwap Smart Contracts
                  </h3>
                  <p className="text-xs text-slate-400">
                    Deploy-ready Solidity ^0.8.20 templates for BNB Smart Chain Mainnet &amp; Testnet
                  </p>
                </div>
              </div>
              <button
                onClick={() => setContractsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 px-6 py-3 border-b border-white/10 overflow-x-auto bg-[#060A12]">
              {SMART_CONTRACT_TEMPLATES.map((tpl) => {
                const isSelected = tpl.id === activeId;
                return (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      setActiveId(tpl.id);
                      setCopied(false);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-mono-num font-semibold whitespace-nowrap shrink-0 border transition-all ${
                      isSelected
                        ? 'border-[#00F5D4]/55 bg-[#00F5D4]/12 text-[#00F5D4]'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    {tpl.filename}
                  </button>
                );
              })}
            </div>

            {/* Active Meta & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 bg-[#080D18] border-b border-white/10">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-display font-bold text-white text-sm">{active.title}</span>
                  <span className="text-[11px] font-mono-num text-[#39FF14]">{active.badge}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{active.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#00F5D4]/40 bg-[#00F5D4]/12 text-[#00F5D4] hover:bg-[#00F5D4]/20 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .sol
                </button>
              </div>
            </div>

            {/* Code Body */}
            <div className="flex-1 overflow-auto p-5 bg-[#030508]">
              <pre className="text-[12.5px] leading-relaxed font-mono-num text-slate-200 whitespace-pre overflow-x-auto">
                <code>{active.code}</code>
              </pre>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
