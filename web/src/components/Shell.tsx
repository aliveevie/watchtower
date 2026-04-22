import {Link, NavLink} from "react-router-dom"
import type {ReactNode} from "react"
import {cn, shortAddr} from "@/lib/utils"
import {useAccount, useConnect, useDisconnect} from "wagmi"

function ConnectButton() {
  const {address, isConnected} = useAccount()
  const {connectors, connect, isPending} = useConnect()
  const {disconnect} = useDisconnect()

  if (isConnected && address) {
    return (
      <button className="btn-secondary" onClick={() => disconnect()}>
        <span className="dot bg-accent" /> {shortAddr(address)}
      </button>
    )
  }
  const injected = connectors.find((c) => c.id === "injected") ?? connectors[0]
  return (
    <button
      className="btn-primary"
      onClick={() => injected && connect({connector: injected})}
      disabled={isPending}
    >
      {isPending ? "Connecting…" : "Connect wallet"}
    </button>
  )
}

function NavItem({to, children}: {to: string; children: ReactNode}) {
  return (
    <NavLink
      to={to}
      className={({isActive}) =>
        cn(
          "px-3 py-1.5 rounded-md text-sm transition-colors",
          isActive ? "bg-panel text-ink border border-border" : "text-dim hover:text-ink",
        )
      }
    >
      {children}
    </NavLink>
  )
}

export default function Shell({children}: {children: ReactNode}) {
  return (
    <div className="min-h-full flex flex-col">
      <header className="border-b border-border/60 backdrop-blur bg-bg/80 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-accent" aria-hidden>
              <path d="M12 2L2 7l10 5 10-5-10-5zm0 13L2 10v7l10 5 10-5v-7l-10 5z" />
            </svg>
            <span className="font-semibold tracking-tight">watchtower</span>
            <span className="pill border-border text-dim">testnet</span>
          </Link>
          <nav className="flex items-center gap-1 ml-4">
            <NavItem to="/dashboard">Dashboard</NavItem>
            <NavItem to="/services">Services</NavItem>
          </nav>
          <div className="ml-auto">
            <ConnectButton />
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">{children}</main>
      <footer className="border-t border-border/60 py-4 text-xs text-dim">
        <div className="max-w-7xl mx-auto px-6 flex justify-between">
          <span>Kite L1 · chain 2368 · indexed by Goldsky</span>
          <a
            href="https://github.com/"
            className="hover:text-ink"
            target="_blank"
            rel="noreferrer noopener"
          >
            source
          </a>
        </div>
      </footer>
    </div>
  )
}
