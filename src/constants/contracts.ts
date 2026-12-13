import { erc20Abi, parseAbi } from "viem";
import { mainnet } from "viem/chains";

// The proxy delegates token and staking reads to the xOGN implementation.
const xOGNABI = [
  ...erc20Abi,
  ...parseAbi([
    "function previewPoints(uint256 amount, uint256 duration) view returns (uint256, uint256)",
    "function stake(uint256 amountIn, uint256 duration, address to, bool stakeRewards, int256 lockupId)",
  ]),
] as const;

export const contracts = {
  mainnet: {
    OGN: {
      id: "1:OGN",
      address: "0x8207c1FfC5B6804F6024322CcF34F29c3541Ae26",
      chainId: mainnet.id,
      abi: erc20Abi,
      name: "Origin Token",
      decimals: 18,
      symbol: "OGN",
    },
    xOGN: {
      id: "1:xOGN",
      address: "0x63898b3b6ef3d39332082178656e9862bee45c57",
      chainId: mainnet.id,
      abi: xOGNABI,
      name: "Staked OGN",
      decimals: 18,
      symbol: "xOGN",
    },
  },
} as const;
