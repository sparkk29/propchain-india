type Property = {
  id: string;
  title: string;
  location_city?: string;
  location_state?: string;
  size_sqft?: number;
  owner_wallet: string;
  on_chain_property_id?: number;
  document_ipfs_cid?: string;
};

export function PropertyCard({ property }: { property: Property }) {
  return (
    <article className="card">
      <h3>{property.title}</h3>
      <p className="muted">
        {property.location_city}, {property.location_state || "India"}
      </p>
      {property.size_sqft && <p>{property.size_sqft} sq ft</p>}
      <p className="mono">Chain ID: {property.on_chain_property_id ?? "—"}</p>
      <p className="mono">Owner: {property.owner_wallet?.slice(0, 10)}…</p>
      {property.document_ipfs_cid && (
        <a
          href={`https://ipfs.io/ipfs/${property.document_ipfs_cid}`}
          target="_blank"
          rel="noreferrer"
        >
          View documents (IPFS)
        </a>
      )}
    </article>
  );
}
