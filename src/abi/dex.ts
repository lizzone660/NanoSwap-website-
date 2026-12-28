/** NanoSwap V2-compatible DEX ABIs, verified against ecosystem source. */
export const NANO_DEX_ROUTER_ABI = [
  "function factory() view returns (address)",
  "function WBNB() view returns (address)",
  "function addLiquidity(address a,address b,uint256 x,uint256 y,address to) returns (uint256)",
  "function getAmountsOut(uint256 amountIn,address[] path) view returns (uint256[] amounts)",
  "function swapExactTokensForTokens(uint256 amountIn,uint256 minOut,address[] path,address to,uint256 deadline) returns (uint256)",
  "function swapExactETHForTokens(uint256 minOut,address[] path,address to,uint256 deadline) payable returns (uint256[] amounts)",
  "function swapExactTokensForETH(uint256 amountIn,uint256 minOut,address[] path,address to,uint256 deadline) returns (uint256)"
] as const;
export const NANO_DEX_FACTORY_ABI = [
  "function owner() view returns (address)",
  "function treasury() view returns (address)",
  "function getPair(address,address) view returns (address)",
  "function allPairs(uint256) view returns (address)",
  "function allPairsLength() view returns (uint256)",
  "function stablecoin(address) view returns (bool)",
  "event PairCreated(address indexed token0,address indexed token1,address pair,uint256 index,uint16 feeBps)",
  "event StablecoinSet(address indexed token,bool enabled)"
] as const;
export const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address,address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
  "function transfer(address,uint256) returns (bool)",
  "function transferFrom(address,address,uint256) returns (bool)"
] as const;
