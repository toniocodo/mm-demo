# MetaMask Demo App

I built this small demo for the MetaMask assessment. It shows how a React app connects to a wallet, reads balances from Ethereum, and guides a user through staking Origin Tokens (OGN) for xOGN.

**This app uses Ethereum mainnet.** You can explore the wallet and staking preview without submitting a transaction. Stop before approving or staking if you only want to review the demo. Confirming a transaction in MetaMask can spend ETH on gas, grant a token allowance, or lock real OGN.

## Quick start

Use Node.js 24, pnpm 12, and a browser with the MetaMask extension installed. From the project root, run these commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints, usually [localhost:5173](http://localhost:5173). Select **Connect Wallet**, choose **MetaMask**, and connect an account.

The app uses a public Ethereum RPC endpoint by default. To use your own, copy [`.env.template`](.env.template) to `.env`, set `VITE_MAINNET_RPC`, and restart Vite. This value is visible in the browser. Keep private keys and recovery phrases out of the project.

Run `pnpm build` to type-check and build the app, or `pnpm lint` to run Oxlint.

## What to try

1. **Inspect the wallet.** The navigation shows the ENS name or shortened address. Open the wallet menu to see the full address, check the network, or disconnect. If the wallet is on another network, the menu offers to switch to Ethereum.
2. **Preview a stake.** Check both token balances, enter an OGN amount or select **Max**, and use the glass slider to choose a lock period of 1–12 months. The app calls `xOGN.previewPoints` to estimate the xOGN issued for that amount. You can try the preview even with a zero OGN balance.
3. **Compare the two figures.** **Received now** shows the estimated new xOGN. **Balance at unlock** adds that estimate to the account’s existing xOGN, assuming no other activity. The preview covers the entered amount only. The staking call also requests restaking of accrued OGN rewards. [Origin’s staking guide](https://docs.originprotocol.com/ogn/staking-xogn) explains how locks work and when early withdrawal penalties apply.
4. **Review the transaction flow.** If the existing allowance is too low, **Approve OGN** requests an allowance for the entered amount. After confirmation, **Stake OGN** opens a separate wallet request. The app simulates each transaction before requesting a signature, tracks the receipt, and refreshes balances after a successful stake. Toasts report confirmations, cancellations, and failures. Submitted transactions have an Etherscan link.

The app uses React, TypeScript, Vite, and Tailwind CSS. Wagmi and Viem handle wallet and contract interactions. The main entry points are the [wallet menu](src/components/SelectWalletPopover.tsx), [staking form](src/components/StakingForm/index.tsx), and [transaction hook](src/components/StakingForm/useStakeTransaction.ts).

# Building a Web3 demo with AI

I started with a minimal vite-ts React boilerplate supporting MetaMask connectivity and progressively built a functional OGN staking application through natural language prompts, using AI as a development partner.

## 1. Application layout and styling

> Make Tailwind dark themed by default, fix the MetaMask icon in the wallet popover and place the Connect button in a sticky top navigation.

> Make my app occupy the full screen by default. Place the top navigation on a glass surface, isolated from the borders, and center the main content with a max width.

> Add a title in the top navigation, “MetaMask Demo App”, and position the form content at the top.

Result: A responsive, dark-themed application with a liquid glass design.

## 2. Wallet connectivity

> Update the Connect button behaviour when the user is connected. Display the address or ENS name, show the full address and connected chain in the popover, and provide a disconnect button.

> When the connection is pending in the wallet, show a small loader with a “Connecting” message.

Result: A wallet component that handles disconnected, connecting and connected states.

## 3. Network management

> Retrieve the chains supported by the app and compare them to the currently selected chain. If unsupported, display a warning button that switches the wallet to the first supported chain. Otherwise, show its name and logo.

Result: Automatic network detection and user-initiated network switching.

## 4. Debugging and code quality

> Why do I see MetaMask twice?

> Make a small, configurable Loader component using a circular Lucide icon and minimal CSS.

Result: Resolved integration issues, created reusable components and simplified the codebase.

## 5. Building the staking interface

> Build the form content:
>
> - Display current OGN and xOGN balances.
> - Use a DnumInput to enter the amount of OGN to stake.
> - Add a slider to select a lock duration between 1 and 12 months.
> - Display the amount of xOGN received immediately.
> - Display the projected xOGN balance at the end of the period.
> - Retrieve those values by calling the xOGN contract.

I also provided an existing Origin Protocol implementation as a reference for the business logic.

Result: A staking interface with on-chain balance reads, precise token amount handling and dynamic staking previews.

## 6. User experience and feedback

> Use a liquid toast to show the transaction execution result.

> Move the toast to the bottom-right corner.

Result: Visual feedback throughout the wallet and transaction lifecycle, including success, cancellation and failure states.