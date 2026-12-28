import React from 'react';
import { ArrowLeftRight, Coins, BriefcaseBusiness, MoreHorizontal } from 'lucide-react';

export type PrimaryTab = 'trade' | 'tokens' | 'portfolio' | 'more';

const ITEMS: Array<{ id: PrimaryTab; label: string; icon: React.ReactNode }> = [
  { id: 'trade', label: 'Trade', icon: <ArrowLeftRight className="h-4 w-4" /> },
  { id: 'tokens', label: 'Tokens', icon: <Coins className="h-4 w-4" /> },
  { id: 'portfolio', label: 'Portfolio', icon: <BriefcaseBusiness className="h-4 w-4" /> },
  { id: 'more', label: 'More', icon: <MoreHorizontal className="h-4 w-4" /> },
];

interface Props { active: PrimaryTab; onChange: (tab: PrimaryTab) => void; }
export const BottomNav: React.FC<Props> = ({ active, onChange }) => (
  <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#050912]/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl md:hidden">
    <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
      {ITEMS.map(item => <button key={item.id} onClick={() => onChange(item.id)} aria-current={active === item.id ? 'page' : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition-colors ${active === item.id ? 'bg-[#00F5D4]/12 text-[#00F5D4]' : 'text-slate-400 hover:text-white'}`}>
        {item.icon}<span>{item.label}</span>
      </button>)}
    </div>
  </nav>
);

export const DesktopSubnav: React.FC<Props> = ({ active, onChange }) => (
  <nav aria-label="Main navigation" className="hidden border-b border-white/10 bg-[#050912]/75 px-4 py-2 backdrop-blur-xl md:block">
    <div className="mx-auto flex max-w-[1440px] items-center gap-2">
      {ITEMS.map(item => <button key={item.id} onClick={() => onChange(item.id)} aria-current={active === item.id ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${active === item.id ? 'border-[#00F5D4]/40 bg-[#00F5D4]/10 text-[#00F5D4]' : 'border-transparent text-slate-400 hover:border-white/10 hover:bg-white/[0.04] hover:text-white'}`}>
        {item.icon}{item.label}
      </button>)}
    </div>
  </nav>
);
