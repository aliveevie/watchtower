import React from "react"
import ReactDOM from "react-dom/client"
import {BrowserRouter} from "react-router-dom"
import {WagmiProvider} from "wagmi"
import {QueryClient, QueryClientProvider} from "@tanstack/react-query"
import {Provider as UrqlProvider} from "urql"
import {wagmiConfig} from "./lib/wagmi"
import {urqlClient} from "./lib/goldsky"
import App from "./App"
import "./index.css"

const queryClient = new QueryClient({
  defaultOptions: {queries: {refetchOnWindowFocus: false, staleTime: 10_000}},
})

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <UrqlProvider value={urqlClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </UrqlProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
)
