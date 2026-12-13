import "./polyfills";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App.tsx";
import { WagmiProvider } from "wagmi";
import { wagmiConfig } from "./clients/wagmi.ts";
import { QueryClientProvider } from "@tanstack/react-query";
import { reactQueryClient } from "./clients/react-query.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={reactQueryClient}>
        <App />
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
);
