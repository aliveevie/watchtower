import {createConfig, http} from "wagmi"
import {injected, metaMask} from "wagmi/connectors"
import {kiteTestnet} from "./kite"

export const wagmiConfig = createConfig({
  chains: [kiteTestnet],
  connectors: [injected({shimDisconnect: true}), metaMask()],
  transports: {
    [kiteTestnet.id]: http(),
  },
})
