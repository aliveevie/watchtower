import {Client, cacheExchange, fetchExchange} from "urql"

export const urqlClient = new Client({
  url:
    import.meta.env.VITE_GOLDSKY_SUBGRAPH_URL ??
    "https://api.goldsky.com/api/public/project_cmo74uo245rfy01tedcrn8opk/subgraphs/watchtower/1.0.0/gn",
  exchanges: [cacheExchange, fetchExchange],
  requestPolicy: "cache-and-network",
})
