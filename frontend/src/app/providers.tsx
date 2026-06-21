"use client";

import { useWallet } from "@/hooks/useWallet";
import { Layout } from "@/components/Layout";

export function Providers({ children }: { children: React.ReactNode }) {
  const { address, connect } = useWallet();
  return (
    <Layout address={address} onConnect={connect}>
      {children}
    </Layout>
  );
}
