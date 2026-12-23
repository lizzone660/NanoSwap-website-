export type AppLanguage = 'EN' | 'SW' | 'ZH' | 'ES';

export const LANGUAGE_OPTIONS: Array<{ code: AppLanguage; label: string; native: string }> = [
  { code: 'EN', label: 'EN', native: 'English' },
  { code: 'SW', label: 'SW', native: 'Kiswahili' },
  { code: 'ZH', label: 'ZH', native: '中文' },
  { code: 'ES', label: 'ES', native: 'Español' },
];

export interface TranslationDict {
  navSwap: string;
  navProTrade: string;
  navChartTrade: string;
  navLaunchpad: string;
  navPools: string;
  navTools: string;
  navTreasury: string;
  navDocs: string;
  connectWallet: string;
  swapTitle: string;
  swapSubtitle: string;
  swapNow: string;
  youPay: string;
  youReceive: string;
  mevProtection: string;
  mevDesc: string;
  launchToken: string;
  launchpadTitle: string;
  myCreatedTokens: string;
  addNanoBtn: string;
  switchBscBtn: string;
  faucetBtn: string;
  verifiedContracts: string;
  riskDisclaimerTitle: string;
  riskDisclaimerText: string;
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  EN: {
    navSwap: 'Swap',
    navProTrade: 'Pro Trade',
    navChartTrade: 'Chart Trade',
    navLaunchpad: 'Launchpad',
    navPools: 'Pools',
    navTools: 'Tools',
    navTreasury: 'Treasury',
    navDocs: 'Docs',
    connectWallet: 'Connect Wallet',
    swapTitle: 'Quantum Swap Terminal',
    swapSubtitle: 'Global Cheapest On-Chain DEX · 0.00% Stablecoins · 0.10% Standard (60% Cheaper than PancakeSwap)',
    swapNow: 'Swap Now',
    youPay: 'You Pay',
    youReceive: 'You Receive',
    mevProtection: 'MEV Anti-Sandwich Protection',
    mevDesc: 'Routes swaps with tighter slippage guards to help prevent front-running.',
    launchToken: 'Launch Token',
    launchpadTitle: 'Bonding Curve Launchpad',
    myCreatedTokens: 'My Created Tokens',
    addNanoBtn: 'Add $NANO',
    switchBscBtn: 'Switch to BSC',
    faucetBtn: 'Get Free Testnet BNB (Faucet)',
    verifiedContracts: 'Verified Smart Contracts & Security',
    riskDisclaimerTitle: 'DeFi Risk Disclaimer:',
    riskDisclaimerText:
      'NanoSwap is a non-custodial decentralized interface for BNB Smart Chain. Digital assets and bonding-curve tokens carry high volatility and smart contract risk. Always verify contract addresses on BscScan, review slippage settings, and never commit funds you cannot afford to lose.',
  },
  SW: {
    navSwap: 'Badili',
    navProTrade: 'Pro Trade',
    navChartTrade: 'Chati',
    navLaunchpad: 'Launchpad',
    navPools: 'Dimbwi',
    navTools: 'Zana',
    navTreasury: 'Hazina',
    navDocs: 'Nyaraka',
    connectWallet: 'Unganisha Pochi',
    swapTitle: 'Kituo cha Kubadilisha Tokeni',
    swapSubtitle: 'DEX ya Gharama Nafuu Zaidi · 0.00% Stablecoins · 0.10% Jozi za Kawaida',
    swapNow: 'Badili Sasa',
    youPay: 'Unalipa',
    youReceive: 'Unapokea',
    mevProtection: 'Ulinzi wa MEV Anti-Sandwich',
    mevDesc: 'Hulinda miamala dhidi ya mashambulizi ya front-running.',
    launchToken: 'Zindua Tokeni',
    launchpadTitle: 'Uzinduzi wa Bonding Curve',
    myCreatedTokens: 'Tokeni Zangu',
    addNanoBtn: 'Ongeza $NANO',
    switchBscBtn: 'Hamia BSC',
    faucetBtn: 'Pata Testnet BNB Bure (Faucet)',
    verifiedContracts: 'Mikataba Iliyothibitishwa na Usalama',
    riskDisclaimerTitle: 'Onyo la Hatari ya DeFi:',
    riskDisclaimerText:
      'NanoSwap ni jukwaa lisilo la kuhifadhi mali kwenye BNB Smart Chain. Mali za kidijitali zina hatari kubwa ya mabadiliko ya bei na mikataba janja. Hakiki anwani za mikataba kwenye BscScan kabla ya kufanya muamala.',
  },
  ZH: {
    navSwap: '闪兑',
    navProTrade: '专业交易',
    navChartTrade: '图表交易',
    navLaunchpad: '发射台',
    navPools: '流动性池',
    navTools: '工具箱',
    navTreasury: '金库',
    navDocs: '文档',
    connectWallet: '连接钱包',
    swapTitle: '量子闪兑终端',
    swapSubtitle: '全球最低费率链上 DEX · 稳定币 0.00% · 标准交易对 0.10%',
    swapNow: '立即兑换',
    youPay: '支付',
    youReceive: '接收',
    mevProtection: 'MEV 防夹子保护',
    mevDesc: '启用更严格的滑点与私密路由保护，降低抢跑风险。',
    launchToken: '发射代币',
    launchpadTitle: '联合曲线发射台',
    myCreatedTokens: '我创建的代币',
    addNanoBtn: '添加 $NANO',
    switchBscBtn: '切换到 BSC',
    faucetBtn: '免费领取测试网 BNB (水龙头)',
    verifiedContracts: '已验证智能合约与安全',
    riskDisclaimerTitle: 'DeFi 风险提示：',
    riskDisclaimerText:
      'NanoSwap 是运行在 BNB Smart Chain 上的非托管去中心化前端。加密资产及联合曲线代币存在高度波动与智能合约风险，请务必在 BscScan 核对合约地址并谨慎评估风险。',
  },
  ES: {
    navSwap: 'Intercambiar',
    navProTrade: 'Pro Trade',
    navChartTrade: 'Gráfico',
    navLaunchpad: 'Launchpad',
    navPools: 'Pools',
    navTools: 'Herramientas',
    navTreasury: 'Tesorería',
    navDocs: 'Docs',
    connectWallet: 'Conectar Billetera',
    swapTitle: 'Terminal Quantum Swap',
    swapSubtitle: 'DEX On-Chain Más Barato · 0.00% Stablecoins · 0.10% Estándar',
    swapNow: 'Intercambiar',
    youPay: 'Pagas',
    youReceive: 'Recibes',
    mevProtection: 'Protección MEV Anti-Sandwich',
    mevDesc: 'Protege tus intercambios frente a front-running y ataques sandwich.',
    launchToken: 'Lanzar Token',
    launchpadTitle: 'Launchpad de Curva de Enlace',
    myCreatedTokens: 'Mis Tokens Creados',
    addNanoBtn: 'Añadir $NANO',
    switchBscBtn: 'Cambiar a BSC',
    faucetBtn: 'Obtener BNB de Prueba (Faucet)',
    verifiedContracts: 'Contratos Verificados y Seguridad',
    riskDisclaimerTitle: 'Aviso de Riesgo DeFi:',
    riskDisclaimerText:
      'NanoSwap es una interfaz descentralizada sin custodia en BNB Smart Chain. Los activos digitales implican alta volatilidad y riesgo de contratos inteligentes. Verifica siempre las direcciones en BscScan.',
  },
};
