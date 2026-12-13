import type { EIP1193Provider } from "viem";
import { mainnet } from "viem/chains";
import { createConfig, fallback, http } from "wagmi";
import { baseAccount, injected, metaMask, type InjectedParameters } from "wagmi/connectors";

type InjectedTarget = Extract<
  NonNullable<InjectedParameters['target']>,
  { id: string }
>;
type InjectedProviderFn = Extract<
  InjectedTarget['provider'],
  (window?: Window) => unknown
>;
type InjectedProvider = ReturnType<InjectedProviderFn>;
type FlaggedProvider = EIP1193Provider & Record<string, unknown>;
type InjectedWindow = {
  ethereum?: FlaggedProvider & {
    providers?: FlaggedProvider[];
  };
  BinanceChain?: FlaggedProvider;
};

const findInjectedProvider = (
  window: Window | undefined,
  flags: string[],
): FlaggedProvider | undefined => {
  const ethereum = (window as InjectedWindow | undefined)?.ethereum;
  const providers = ethereum?.providers ?? [];
  const provider = providers.find((provider) => hasWalletFlag(provider, flags));

  if (provider) {
    return provider;
  }

  if (ethereum && hasWalletFlag(ethereum, flags)) {
    return ethereum;
  }

  if (flags.includes("isBinance") || flags.includes("isBinanceWallet")) {
    return (window as InjectedWindow | undefined)?.BinanceChain;
  }

  return undefined;
};

const hasWalletFlag = (provider: FlaggedProvider, flags: string[]) =>
  flags.some((flag) => provider[flag] === true);

export const wagmiConfig = createConfig({
  chains: [mainnet],
  connectors: [
    findInjectedProvider(window, ["isMetaMask"])
      ? injected({ target: "metaMask" })
      : metaMask(),
    baseAccount({
      appName: "Demo",
      preference: {
        telemetry: false,
      },
    }),
    injected({
      target: {
        id: "rabby",
        name: "Rabby",
        provider: (window) =>
          findInjectedProvider(window as any, ["isRabby"]) as InjectedProvider,
      },
      shimDisconnect: true,
    }),
  ],
  multiInjectedProviderDiscovery: true,
  transports: {
    [mainnet.id]: fallback([http(import.meta.env.VITE_MAINNET_RPC), http()]),
  },
});
