import { useEffect, useState, type ComponentProps } from "react";
import { cn } from "cn";
import { format, type Dnum } from "dnum";
import { erc20Abi, zeroAddress, type Address } from "viem";
import { useConnection, useReadContract, useReadContracts } from "wagmi";
import { contracts } from "@/constants/contracts";
import { DnumInput } from "../DnumInput";
import { RangeSlider } from "../liquid-glass/controls/RangeSlider";
import { useStakeTransaction } from "./useStakeTransaction";
import { Loader } from "../Loader";

const { OGN, xOGN } = contracts.mainnet;
const secondsPerMonth = (365 * 86400) / 12;

function quantity(value: bigint, decimals: number) {
  const result = format([value, decimals], {
    digits: 6,
    decimalsRounding: "ROUND_DOWN",
    trailingZeros: false,
  });
  return value > 0n && result === "0" ? "<0.000001" : result;
}

export function StakingForm({ className, ...rest }: ComponentProps<"div">) {
  const { address, isConnected } = useConnection();
  const balances = useReadContracts({
    contracts: [OGN, xOGN].map((token) => ({
      address: token.address,
      abi: erc20Abi,
      chainId: token.chainId,
      functionName: "balanceOf" as const,
      args: [address ?? zeroAddress] as const,
    })),
    allowFailure: false,
    query: { enabled: isConnected && !!address, refetchInterval: 30_000 },
  });

  return (
    <div {...rest} className={cn("flex flex-col", className)}>
      {!isConnected || !address ? (
        <p>Please connect your wallet to start using this application</p>
      ) : balances.isError && !balances.data ? (
        <p role="alert">
          Couldn’t load balances.{" "}
          <button
            className="cursor-pointer underline"
            onClick={() => balances.refetch()}
          >
            Try again
          </button>
        </p>
      ) : !balances.data ? (
        <Loader aria-label="Loading balances" />
      ) : (
        <StakePanel
          key={address}
          account={address}
          refresh={() => balances.refetch()}
          ognBalance={balances.data[0]}
          xOgnBalance={balances.data[1]}
        />
      )}
    </div>
  );
}

function StakePanel({
  account,
  refresh,
  ognBalance,
  xOgnBalance,
}: {
  account: Address;
  refresh: () => void;
  ognBalance: bigint;
  xOgnBalance: bigint;
}) {
  const [amount, setAmount] = useState<Dnum>([0n, OGN.decimals]);
  const [months, setMonths] = useState(12);
  const duration = BigInt(months * secondsPerMonth);
  const [request, setRequest] = useState({ amount: 0n, duration });

  useEffect(() => {
    const timer = setTimeout(
      () => setRequest({ amount: amount[0], duration }),
      400,
    );
    return () => clearTimeout(timer);
  }, [amount, duration]);

  const ready = request.amount === amount[0] && request.duration === duration;
  const preview = useReadContract({
    address: xOGN.address,
    chainId: xOGN.chainId,
    abi: xOGN.abi,
    functionName: "previewPoints",
    args: [request.amount, request.duration],
    query: { enabled: ready && request.amount > 0n, refetchInterval: 30_000 },
  });

  const received =
    amount[0] === 0n ? 0n : ready ? preview.data?.[0] : undefined;
  const failed = ready && amount[0] > 0n && preview.isError;
  const insufficient = amount[0] > ognBalance;
  const tx = useStakeTransaction(account, amount[0], duration, () => {
    setAmount([0n, OGN.decimals]);
    refresh();
  });
  const { status, allowance } = tx;
  const disabled =
    tx.locked ||
    tx.wrongChain ||
    allowance.data === undefined ||
    allowance.isError ||
    insufficient ||
    failed ||
    !received ||
    !amount[0];
  const buttonLabel =
    {
      checking: "Simulating transaction",
      signing: "Confirm in wallet",
      pending: "Waiting for confirmation",
      unknown: "Confirmation pending",
      idle: "",
      confirmed: "",
      failed: "",
    }[status.phase] ||
    (tx.wrongChain
      ? "Select Ethereum in your wallet"
      : allowance.isLoading
        ? "Checking allowance"
        : tx.needsApproval
          ? "Approve OGN"
          : "Stake OGN");

  return (
    <div className="relative w-full max-w-xl space-y-6 p-5 text-left sm:p-8 backdrop-blur-sm border border-white/10 rounded-xl">
      <h2 className="text-xl font-semibold tracking-tight">Stake OGN</h2>
      <dl className="grid grid-cols-2 divide-x border-y py-4">
        {[OGN, xOGN].map((token, index) => (
          <div key={token.id} className="first:pr-4 last:pl-4">
            <dt className="text-sm text-muted-foreground">
              {token.symbol} balance
            </dt>
            <dd className="mt-1 text-lg font-medium wrap-anywhere tabular-nums">
              {quantity(index === 0 ? ognBalance : xOgnBalance, token.decimals)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-medium">
          <label htmlFor="stake-amount">Amount to stake</label>
          <button
            type="button"
            disabled={!ognBalance || tx.locked}
            className="cursor-pointer rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 disabled:opacity-50"
            onClick={() => setAmount([ognBalance, OGN.decimals])}
          >
            Max
          </button>
        </div>
        <DnumInput
          id="stake-amount"
          className="w-full"
          size="lg"
          placeholder="0.00"
          end="OGN"
          clearable={false}
          precision={OGN.decimals}
          disabled={tx.locked}
          value={amount}
          onChange={setAmount}
          isError={insufficient}
        />
        {insufficient && (
          <p role="alert" className="text-sm text-amber-300">
            Insufficient OGN balance
          </p>
        )}
        {ognBalance === 0n && (
          <a
            className="block text-sm underline"
            href="https://app.originprotocol.com/#/ogn/"
            target="_blank"
            rel="noreferrer"
          >
            Buy OGN
          </a>
        )}
      </div>

      <div inert={tx.locked} className="space-y-2 text-sm [&>div]:max-w-none">
        <RangeSlider
          label={`Lock duration · ${months} ${months === 1 ? "month" : "months"}`}
          name="lock-duration"
          min={1}
          max={12}
          step={1}
          value={months}
          onChange={setMonths}
          showValue={false}
          color="#38bdf8"
        />
        <div
          aria-hidden="true"
          className="flex justify-between text-xs text-muted-foreground"
        >
          <span>1 month</span>
          <span>12 months</span>
        </div>
      </div>

      <section
        aria-label="Staking preview"
        aria-live="polite"
        className="space-y-3 rounded-2xl bg-white/5 p-4 text-sm"
      >
        {failed ? (
          <p role="alert">
            Couldn’t load the preview.{" "}
            <button
              type="button"
              className="cursor-pointer underline"
              onClick={() => preview.refetch()}
            >
              Try again
            </button>
          </p>
        ) : received === undefined ? (
          <div className="flex justify-center">
            <Loader aria-label="Updating staking preview" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap justify-between gap-2">
              <span>Received now</span>
              <strong className="wrap-anywhere text-sky-300 tabular-nums">
                {quantity(received, xOGN.decimals)} xOGN
              </strong>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span>Balance at unlock</span>
              <strong className="wrap-anywhere tabular-nums">
                {quantity(xOgnBalance + received, xOGN.decimals)} xOGN
              </strong>
            </div>
          </>
        )}
        <p className="border-t pt-3 text-xs leading-relaxed text-muted-foreground">
          Your projected balance includes your existing xOGN and assumes no
          other stakes or withdrawals. Rewards are paid in OGN.
        </p>
      </section>
      <div className="space-y-3 text-center text-sm">
        <p className="text-xs text-muted-foreground">
          Early withdrawal incurs a penalty. The preview covers the entered
          amount only. Staking also requests restaking of accrued OGN rewards.
        </p>
        {allowance.isError && (
          <button
            type="button"
            className="underline"
            onClick={() => allowance.refetch()}
          >
            Couldn’t check allowance. Try again
          </button>
        )}
        {status.phase === "unknown" ? (
          <button
            type="button"
            className="cursor-pointer underline"
            onClick={() => tx.confirm(status)}
          >
            Check transaction status
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={tx.submit}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-sky-400 font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
          >
            {tx.busy && <Loader size={16} aria-hidden="true" />}
            {buttonLabel}
          </button>
        )}
        <div role="status" className="space-y-1">
          {status.phase === "unknown" && (
            <p>
              Confirmation unavailable. Your transaction may still be pending.
            </p>
          )}
          {"hash" in status && status.hash && (
            <a
              className="text-sky-300 underline"
              href={`https://etherscan.io/tx/${status.hash}`}
              target="_blank"
              rel="noreferrer"
            >
              View on Etherscan
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
