import { useQuery } from "@tanstack/react-query";
import { Network, TriangleAlert, WalletMinimal } from "lucide-react";
import { mainnet } from "viem/chains";
import { Loader } from "./Loader";
import ethereumLogo from "../assets/chains/Ethereum.svg";
import metamaskLogo from "../assets/wallets/metamask.svg";
import baseLogo from "../assets/wallets/base.svg";
import rabbyLogo from "../assets/wallets/rabby.svg";

import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from "./liquid-glass/glass-popover";
import {
  useChains,
  useConnect,
  useConnection,
  useConnectors,
  useDisconnect,
  useEnsName,
  useSwitchChain,
  type Connector,
} from "wagmi";

export const SelectWalletPopover = () => {
  const { address, chainId, isConnecting, isReconnecting } = useConnection();
  const { mutate: connect, isPending } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  const connectors = useConnectors();
  // Prefer the extension's EIP-6963 provider over the window.ethereum fallback.
  const discoveredMetaMask = connectors.find(({ id }) => id === "io.metamask");
  const wallets = discoveredMetaMask
    ? connectors.filter(({ id }) => id !== "metaMask")
    : connectors;
  const { data: ensName } = useEnsName({
    address,
    chainId: mainnet.id,
    query: { enabled: !!address },
  });
  const connecting = isPending || isConnecting || isReconnecting;

  return (
    <GlassPopover>
      <GlassPopoverTrigger disabled={connecting} aria-live="polite">
        {connecting ? (
          <span className="inline-flex items-center gap-2">
            <Loader size={16} aria-hidden="true" />
            Connecting
          </span>
        ) : address ? (
          <span className="max-w-[min(55vw,calc(100vw-13rem))] truncate">
            {ensName || `${address.slice(0, 6)}…${address.slice(-4)}`}
          </span>
        ) : (
          "Connect Wallet"
        )}
      </GlassPopoverTrigger>
      <GlassPopoverContent over="edge" align="end" sideOffset={8}>
        {address ? (
          <>
            <GlassPopoverTitle>Connected wallet</GlassPopoverTitle>
            <GlassPopoverDescription className="font-mono break-all select-all">
              {address}
            </GlassPopoverDescription>
            <WalletChain key={chainId} chainId={chainId} />
            <GlassPopoverClose onClick={() => disconnect({})}>
              Disconnect
            </GlassPopoverClose>
          </>
        ) : (
          <>
            <GlassPopoverTitle>Select a wallet</GlassPopoverTitle>
            <GlassPopoverDescription>
              Use your preferred Web3 provider
            </GlassPopoverDescription>
            <div className="flex flex-col gap-1.5">
              {wallets.map((connector) => (
                <WalletOption
                  key={connector.uid}
                  connector={connector}
                  onClick={() => connect({ connector })}
                />
              ))}
            </div>
          </>
        )}
      </GlassPopoverContent>
    </GlassPopover>
  );
};

const chainLogos: Partial<Record<number, string>> = {
  [mainnet.id]: ethereumLogo,
};

function WalletChain({ chainId }: { chainId: number | undefined }) {
  const chains = useChains();
  const chain = chains.find((candidate) => candidate.id === chainId);
  const { mutate: switchChain, isPending, isError } = useSwitchChain();

  if (chain) {
    const logo = chainLogos[chain.id];
    return (
      <div className="flex items-center gap-2 px-1 text-sm">
        {logo ? (
          <img src={logo} alt="" className="size-5" />
        ) : (
          <Network aria-hidden="true" className="size-5" />
        )}
        {chain.name}
      </div>
    );
  }

  const target = chains[0];
  return (
    <div className="flex flex-col gap-2 text-sm">
      <button
        type="button"
        className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-amber-400/15 px-3 py-2 text-amber-300 hover:bg-amber-400/25"
        disabled={isPending}
        onClick={() => switchChain({ chainId: target.id })}
      >
        {isPending ? (
          <Loader size={16} aria-hidden="true" />
        ) : (
          <TriangleAlert aria-hidden="true" className="size-4" />
        )}
        <span className="text-left">
          <span className="block text-xs">Unsupported network</span>
          {isPending ? "Switching" : "Switch"} to {target.name}
        </span>
      </button>
      {isError && (
        <p role="alert" className="px-1 text-xs text-amber-300">
          Network unchanged. Try again or switch in your wallet.
        </p>
      )}
    </div>
  );
}

function WalletOption({
  connector,
  onClick,
}: {
  connector: Connector;
  onClick: () => void;
}) {
  const { data: ready } = useQuery({
    queryKey: ["walletAvailable", connector.uid],
    queryFn: async () => Boolean(await connector.getProvider()),
  });

  const iconSrc = /metamask/i.test(connector.name)
    ? metamaskLogo
    : /base/i.test(connector.name)
      ? baseLogo
      : /rabby/i.test(connector.name)
        ? rabbyLogo
        : connector.icon;

  return (
    <GlassPopoverClose
      className="justify-between! disabled:cursor-not-allowed disabled:opacity-50"
      onClick={onClick}
      disabled={!ready}
    >
      {connector.name}
      {iconSrc ? (
        <img src={iconSrc} alt="" className="size-5 object-contain" />
      ) : (
        <WalletMinimal aria-hidden="true" />
      )}
    </GlassPopoverClose>
  );
}
