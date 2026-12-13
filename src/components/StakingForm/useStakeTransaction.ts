import { useState } from "react";
import {
  BaseError,
  UserRejectedRequestError,
  type Address,
  type Hash,
} from "viem";
import {
  useConnection,
  usePublicClient,
  useReadContract,
  useWriteContract,
} from "wagmi";
import { toast } from "../liquid-glass/glass-toast";
import { contracts } from "@/constants/contracts";

const { OGN, xOGN } = contracts.mainnet;
const chainId = OGN.chainId;

type Action = "Approval" | "Stake";
type Submitted = { action: Action; hash: Hash };
type Status =
  | { phase: "idle" | "checking" | "signing" }
  | ({ phase: "pending" | "unknown" | "confirmed" } & Submitted)
  | { phase: "failed"; hash?: Hash };

export function useStakeTransaction(
  account: Address,
  amount: bigint,
  duration: bigint,
  onStaked: () => void,
) {
  const { chainId: walletChain } = useConnection();
  const client = usePublicClient({ chainId });
  const { mutateAsync: write } = useWriteContract();
  const [status, setStatus] = useState<Status>({ phase: "idle" });
  const allowance = useReadContract({
    address: OGN.address,
    abi: OGN.abi,
    chainId,
    functionName: "allowance",
    args: [account, xOGN.address],
    query: { refetchInterval: 30_000 },
  });
  const needsApproval = (allowance.data ?? 0n) < amount;
  const wrongChain = walletChain !== chainId;
  const busy = ["checking", "signing", "pending"].includes(status.phase);
  const locked = busy || status.phase === "unknown";

  async function confirm({ action, hash }: Submitted) {
    if (!client) return;
    setStatus({ phase: "pending", action, hash });
    let replacement: "cancelled" | "replaced" | undefined;
    try {
      const receipt = await client.waitForTransactionReceipt({
        hash,
        onReplaced({ reason, transaction }) {
          if (reason !== "repriced") replacement = reason;
          hash = transaction.hash;
          setStatus({ phase: "pending", action, hash });
        },
      });
      if (replacement || receipt.status !== "success") {
        setStatus({ phase: "failed", hash });
        if (replacement === "cancelled") {
          toast.info(`${action} cancelled on Ethereum`);
        } else if (replacement === "replaced") {
          toast.warning(`${action} replaced by another transaction`);
        } else {
          toast.error(`${action} reverted`, {
            description: "Check the transaction on Etherscan before retrying.",
          });
        }
        return;
      }
    } catch {
      // The transaction may still settle. Retry the receipt lookup, never the write.
      setStatus({ phase: "unknown", action, hash });
      toast.warning("Couldn’t confirm the transaction", {
        description: "Check its status before trying again.",
      });
      return;
    }

    toast.success(`${action} confirmed`);
    await allowance.refetch();
    if (action === "Stake") onStaked();
    setStatus({ phase: "confirmed", action, hash });
  }

  async function submit() {
    if (
      !client ||
      locked ||
      wrongChain ||
      !amount ||
      allowance.data === undefined ||
      allowance.isError
    )
      return;
    const action = needsApproval ? "Approval" : "Stake";
    setStatus({ phase: "checking" });
    try {
      let hash: Hash;
      if (needsApproval) {
        const call = {
          account,
          address: OGN.address,
          abi: OGN.abi,
          functionName: "approve",
          args: [xOGN.address, amount],
        } as const;
        const { result } = await client.simulateContract(call);
        if (!result) throw new Error("Approval declined");
        setStatus({ phase: "signing" });
        hash = await write({ ...call, chainId });
      } else {
        const call = {
          account,
          address: xOGN.address,
          abi: xOGN.abi,
          functionName: "stake",
          args: [amount, duration, account, true, -1n],
        } as const;
        await client.simulateContract(call);
        setStatus({ phase: "signing" });
        hash = await write({ ...call, chainId });
      }
      await confirm({ action, hash });
    } catch (error) {
      setStatus({ phase: "failed" });
      const rejected = (cause: unknown) =>
        cause instanceof UserRejectedRequestError ||
        (typeof cause === "object" &&
          cause !== null &&
          "code" in cause &&
          (cause.code === 4001 || cause.code === "ACTION_REJECTED"));
      if (
        rejected(error) ||
        (error instanceof BaseError && error.walk(rejected))
      ) {
        toast.info(`${action} cancelled in wallet`, {
          description: "No transaction was submitted.",
        });
      } else {
        toast.error(`${action} failed`, {
          description: "Check your balance, network and gas, then retry.",
        });
      }
    }
  }

  return {
    allowance,
    needsApproval,
    wrongChain,
    status,
    busy,
    locked,
    submit,
    confirm,
  };
}
