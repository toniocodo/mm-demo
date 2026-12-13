import { GlassToaster } from "./components/liquid-glass/glass-toast";
import { SelectWalletPopover } from "./components/SelectWalletPopover";
import { StakingForm } from "./components/StakingForm";
import metamaskLogo from "./assets/wallets/metamask.svg";

export const App = () => (
  <div className="flex min-h-dvh flex-col gap-6 overflow-x-clip p-3 sm:p-5">
    <nav className="sticky top-3 z-20 sm:top-5">
      <div className="relative flex items-center justify-between gap-3 p-2 pl-4 sm:py-3 sm:pr-4 sm:pl-6 backdrop-blur-sm border border-white/10 rounded-xl">
        <div className="flex flex-row items-center gap-4">
          <img src={metamaskLogo} className="size-6" />
          <h1 className="text-sm leading-tight font-semibold tracking-tight text-balance sm:text-lg">
            MetaMask Demo App
          </h1>
        </div>
        <SelectWalletPopover />
      </div>
    </nav>
    <main className="mx-auto w-full max-w-3xl flex-1 px-4">
      <StakingForm className="w-full items-center justify-start text-center" />
    </main>
    <GlassToaster side="bottom" align="end" gather={false} />
  </div>
);
