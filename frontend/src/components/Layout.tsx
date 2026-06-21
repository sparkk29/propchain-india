"use client";

import Link from "next/link";
import { ReactNode } from "react";

type Props = {
  children: ReactNode;
  address: string | null;
  onConnect: () => void;
};

const nav = [
  { href: "/", label: "Dashboard" },
  { href: "/properties", label: "Properties" },
  { href: "/buy-sell", label: "Buy / Sell" },
  { href: "/rentals", label: "Rentals" },
  { href: "/kyc", label: "KYC" },
  { href: "/legal", label: "Legal Records" },
  { href: "/admin", label: "Admin" },
];

export function Layout({ children, address, onConnect }: Props) {
  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="logo">🏠</span>
          <div>
            <h1>PropChain India</h1>
            <p className="tagline">
              Parallel trust layer · {process.env.NEXT_PUBLIC_BLOCKCHAIN_ENV === "mainnet" ? "Mainnet" : "Devnet"}
            </p>
          </div>
        </div>
        <nav>
          {nav.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <button className="wallet-btn" onClick={onConnect} type="button">
          {address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Connect MetaMask"}
        </button>
      </header>
      <div className="disclaimer-banner">
        Blockchain records supplement — not replace — government land registry and registered sale deeds under the Transfer of Property Act, 1882.
      </div>
      <main>{children}</main>
    </div>
  );
}
