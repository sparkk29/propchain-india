"use client";

import { useEffect, useState } from "react";
import { Providers } from "../providers";
import { PropertyCard } from "@/components/PropertyCard";
import { api } from "@/lib/api";
import { useWallet } from "@/hooks/useWallet";

function PropertiesPage() {
  const { address } = useWallet();
  const [properties, setProperties] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ properties: unknown[] }>("/api/properties")
      .then((data) => setProperties(data.properties))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h2>Properties</h2>
      {loading && <p>Loading…</p>}
      <div className="grid">
        {properties.map((p) => (
          <PropertyCard key={(p as { id: string }).id} property={p as never} />
        ))}
      </div>
      {address && (
        <p className="muted" style={{ marginTop: "1rem" }}>
          Connected: use API POST /api/properties with document upload to mint (admin/seller role).
        </p>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Providers>
      <PropertiesPage />
    </Providers>
  );
}
