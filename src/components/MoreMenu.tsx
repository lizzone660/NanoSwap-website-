import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BookOpen, Bot, Code2, Droplets, ExternalLink, Settings2, Vault, Wrench, X } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';
import type { NavPage } from '../types/nanoswap';

interface Props { open: boolean; onClose: () => void; onNavigate: (page: NavPage) => void; }
export const MoreMenu: React.FC<Props> = ({open,onClose,onNavigate}) => {
  const {setDocsModalOpen,setContractsModalOpen,setAlertsModalOpen,setWatchlistOpen,themeMode,toggleThemeMode,soundEnabled,toggleSoundEnabled} = useNanoSwap();
  const action=(fn:()=>void)=>{fn();onClose();};
  const links:Array<{label:string;description:string;icon:React.ReactNode;run:()=>void}>=[
    {label:'Liquidity Pools',description:'Add or remove liquidity',icon:<Droplets/>,run:()=>onNavigate('pools')},
    {label:'Tools & Automation',description:'Protocol utilities and advanced tools',icon:<Wrench/>,run:()=>onNavigate('tools')},
    {label:'Treasury',description:'Protocol treasury and distributions',icon:<Vault/>,run:()=>onNavigate('treasury')},
    {label:'Market Making Bot',description:'License, fund and track isolated token strategies',icon:<Bot/>,run:()=>onNavigate('market-making-bot')},
    {label:'Price Alerts',description:'Manage token and curve alerts',icon:<Bell/>,run:()=>setAlertsModalOpen(true)},
    {label:'Watchlist',description:'Saved tokens and markets',icon:<Settings2/>,run:()=>setWatchlistOpen(true)},
    {label:'Documentation',description:'Protocol guides and tokenomics',icon:<BookOpen/>,run:()=>setDocsModalOpen(true)},
    {label:'Contract Information',description:'Verified contract addresses and ABIs',icon:<Code2/>,run:()=>setContractsModalOpen(true)},
  ];
  return <AnimatePresence>{open && <><motion.button aria-label="Close menu" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose} className="fixed inset-0 z-40 cursor-default bg-black/55 backdrop-blur-sm"/><motion.aside initial={{opacity:0,y:12,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.98}} className="fixed bottom-20 left-3 right-3 z-50 mx-auto max-h-[75dvh] max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#080C14]/[.98] p-4 shadow-2xl md:bottom-auto md:left-auto md:right-6 md:top-24">
    <div className="mb-3 flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#00F5D4]">NanoSwap</p><h2 className="font-display text-lg font-bold text-white">More</h2></div><button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"><X className="h-4 w-4"/></button></div>
    <div className="grid gap-1">{links.map(link=><button key={link.label} onClick={()=>action(link.run)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-white/[.05]"><span className="text-[#00F5D4] [&>svg]:h-4 [&>svg]:w-4">{link.icon}</span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-white">{link.label}</span><span className="mt-0.5 block text-[10px] text-slate-500">{link.description}</span></span><ExternalLink className="h-3.5 w-3.5 text-slate-600"/></button>)}</div>
    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3"><button onClick={()=>action(toggleThemeMode)} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300">Theme: {themeMode}</button><button onClick={()=>action(toggleSoundEnabled)} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300">Sound: {soundEnabled?'On':'Off'}</button></div>
    <div className="mt-3 flex flex-wrap gap-3 border-t border-white/10 pt-3 text-[11px]"><a href="https://x.com/nanoswap" target="_blank" rel="noreferrer" className="text-slate-400 hover:text-[#00F5D4]">X / Socials</a><a href="https://t.me/nanoswap" target="_blank" rel="noreferrer" className="text-slate-400 hover:text-[#00F5D4]">Telegram</a></div>
  </motion.aside></>}</AnimatePresence>;
};
