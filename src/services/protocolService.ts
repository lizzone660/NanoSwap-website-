import { BrowserProvider, Contract, JsonRpcProvider, type InterfaceAbi } from 'ethers';
import { getDeployedForChain, getRpcUrl, isContractDeployed } from '../config/web3Config';
import {
  NANO_LAUNCHPAD_ABI, NANO_BONDING_CURVE_ABI, NANO_DEX_ROUTER_ABI, NANO_DEX_FACTORY_ABI,
  NANO_DEFI_V2_ABI, NANO_SOCIALFI_V2_ABI, NANO_COMMERCE_V2_ABI,
  NANO_MM_VAULT_ABI, NANO_ARENA_STAKING_ABI, NANO_SMART_ORDERS_ABI, NANO_CREATOR_SUITE_ABI,
} from '../abi';

export type ProtocolContractKey =
  | 'nanoLaunchpad' | 'nanoBondingCurve' | 'nanoDexRouter' | 'nanoDexFactory'
  | 'deFiVaultsV2' | 'socialFiV2' | 'commerceB2BV2'
  | 'nanoMMVault' | 'nanoArenaStaking' | 'nanoSmartOrders' | 'nanoCreatorSuite';

export const PROTOCOL_ABIS: Record<ProtocolContractKey, InterfaceAbi> = {
  nanoLaunchpad: NANO_LAUNCHPAD_ABI,
  nanoBondingCurve: NANO_BONDING_CURVE_ABI,
  nanoDexRouter: NANO_DEX_ROUTER_ABI,
  nanoDexFactory: NANO_DEX_FACTORY_ABI,
  deFiVaultsV2: NANO_DEFI_V2_ABI,
  socialFiV2: NANO_SOCIALFI_V2_ABI,
  commerceB2BV2: NANO_COMMERCE_V2_ABI,
  nanoMMVault: NANO_MM_VAULT_ABI,
  nanoArenaStaking: NANO_ARENA_STAKING_ABI,
  nanoSmartOrders: NANO_SMART_ORDERS_ABI,
  nanoCreatorSuite: NANO_CREATOR_SUITE_ABI,
};

export function getProtocolAddress(chainId: number, key: ProtocolContractKey): string {
  const cfg = getDeployedForChain(chainId) as Record<string, any>;
  if (key === 'deFiVaultsV2' || key === 'socialFiV2' || key === 'commerceB2BV2') return cfg.v2?.[key] ?? '0x0000000000000000000000000000000000000000';
  return cfg[key] ?? '0x0000000000000000000000000000000000000000';
}

export function protocolReadContract(chainId: number, key: ProtocolContractKey): Contract {
  const address = getProtocolAddress(chainId, key);
  if (!isContractDeployed(address)) throw new Error(`${key} has no configured deployment on chain ${chainId}.`);
  return new Contract(address, PROTOCOL_ABIS[key], new JsonRpcProvider(getRpcUrl(chainId)));
}

export async function protocolWriteContract(provider: BrowserProvider, chainId: number, key: ProtocolContractKey): Promise<Contract> {
  const address = getProtocolAddress(chainId, key);
  if (!isContractDeployed(address)) throw new Error(`${key} has no configured deployment on chain ${chainId}.`);
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== chainId) throw new Error(`Wallet chain mismatch: expected ${chainId}, got ${network.chainId}.`);
  return new Contract(address, PROTOCOL_ABIS[key], await provider.getSigner());
}

export async function readLaunchpadSnapshot(chainId: number) {
  const launchpad = protocolReadContract(chainId, 'nanoLaunchpad');
  const [created, promoCount, minimumPromo, minimumStandard] = await Promise.all([
    launchpad.totalCreated(), launchpad.PROMO_COUNT(), launchpad.minimumPromoDevBuyWei(), launchpad.minimumDevBuyWei(),
  ]);
  return { created: Number(created), promoCount: Number(promoCount), minimumPromo: minimumPromo as bigint, minimumStandard: minimumStandard as bigint };
}

export async function readCurveSnapshot(chainId: number, curveAddress: string) {
  if (!isContractDeployed(curveAddress)) throw new Error('Curve address is invalid.');
  const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, new JsonRpcProvider(getRpcUrl(chainId)));
  const [reserve, target, mask, graduated, feeBps, migrationFee] = await Promise.all([
    curve.reserveWei(), curve.TARGET_RESERVE(), curve.selectedDexMask(), curve.graduated(), curve.curveFeeBps(), curve.migrationFeeWei(),
  ]);
  return { reserve: reserve as bigint, target: target as bigint, selectedDexMask: Number(mask), graduated: Boolean(graduated), curveFeeBps: Number(feeBps), migrationFee: migrationFee as bigint };
}

export async function executeCurveBuy(provider: BrowserProvider, chainId: number, curveAddress: string, receiver: string, bnbAmount: bigint) {
  const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, await provider.getSigner());
  const quote = await curve.quoteBuy(bnbAmount) as bigint;
  const tx = await curve.buyFor(receiver, quote * 98n / 100n, { value: bnbAmount });
  return tx;
}

export async function executeCurveSell(provider: BrowserProvider, chainId: number, curveAddress: string, tokenAddress: string, tokenAmount: bigint, ownerAddress: string) {
  const signer = await provider.getSigner();
  const token = new Contract(tokenAddress, ['function allowance(address,address) view returns(uint256)', 'function approve(address,uint256) returns(bool)'], signer);
  const allowance = await token.allowance(ownerAddress, curveAddress) as bigint;
  if (allowance < tokenAmount) { const approval = await token.approve(curveAddress, tokenAmount); await approval.wait(); }
  const curve = new Contract(curveAddress, NANO_BONDING_CURVE_ABI, signer);
  const quote = await curve.quoteSell(tokenAmount) as bigint;
  return curve.sell(tokenAmount, quote * 98n / 100n);
}

export async function invokeV2Module(
  provider: BrowserProvider, chainId: number,
  key: 'deFiVaultsV2' | 'socialFiV2' | 'commerceB2BV2',
  method: string, args: readonly unknown[], value?: bigint
) {
  const contract = await protocolWriteContract(provider, chainId, key);
  const fragment = contract.interface.getFunction(method);
  if (!fragment) throw new Error(`Method ${method} is not in the audited ${key} ABI.`);
  return value === undefined ? contract[method](...args) : contract[method](...args, { value });
}

export function protocolContractStatus(chainId: number): Record<ProtocolContractKey, { address: string; configured: boolean }> {
  return (Object.keys(PROTOCOL_ABIS) as ProtocolContractKey[]).reduce((acc, key) => {
    const address = getProtocolAddress(chainId, key);
    acc[key] = { address, configured: isContractDeployed(address) };
    return acc;
  }, {} as Record<ProtocolContractKey, { address: string; configured: boolean }>);
}

export async function signGaslessSwap(
  provider: BrowserProvider,
  chainId: number,
  params: { router: string; tokenIn: string; tokenOut: string; amountIn: string; minOut: string; deadline: number }
) {
  const contractAddress = getProtocolAddress(chainId, 'defiVaultsV2');
  if (!isContractDeployed(contractAddress)) throw new Error('NanoDeFiVaultsV2 address is not configured.');
  const signer = await provider.getSigner();
  const user = await signer.getAddress();
  const contract = new Contract(contractAddress, NANO_DEFI_V2_ABI, provider);
  const nonce = await contract.nonces(user) as bigint;
  const domain = { name: 'NanoDeFiVaultsV2', version: '1', chainId, verifyingContract: contractAddress };
  const types = { GaslessSwap: [
    { name: 'user', type: 'address' }, { name: 'router', type: 'address' },
    { name: 'tokenIn', type: 'address' }, { name: 'tokenOut', type: 'address' },
    { name: 'amountIn', type: 'uint256' }, { name: 'minOut', type: 'uint256' },
    { name: 'deadline', type: 'uint256' }, { name: 'nonce', type: 'uint256' },
  ] };
  const message = { user, ...params, nonce };
  const signature = await signer.signTypedData(domain, types, message);
  return { user, nonce: nonce.toString(), signature, args: [user, params.router, params.tokenIn, params.tokenOut, params.amountIn, params.minOut, params.deadline, nonce.toString(), signature] };
}
