import { create } from "ipfs-http-client";
import dotenv from "dotenv";

dotenv.config();

let client = null;

function getClient() {
  if (client) return client;

  const auth =
    process.env.IPFS_PROJECT_ID && process.env.IPFS_PROJECT_SECRET
      ? `Basic ${Buffer.from(
          `${process.env.IPFS_PROJECT_ID}:${process.env.IPFS_PROJECT_SECRET}`
        ).toString("base64")}`
      : undefined;

  client = create({
    url: process.env.IPFS_API_URL || "https://ipfs.infura.io:5001/api/v0",
    headers: auth ? { authorization: auth } : {},
  });

  return client;
}

export async function uploadToIpfs(buffer, fileName) {
  const ipfs = getClient();
  const result = await ipfs.add(
    { path: fileName, content: buffer },
    { wrapWithDirectory: false }
  );
  return {
    cid: result.cid.toString(),
    uri: `ipfs://${result.cid}`,
    gatewayUrl: `https://ipfs.io/ipfs/${result.cid}`,
  };
}

export async function uploadJsonToIpfs(data) {
  const ipfs = getClient();
  const result = await ipfs.add(JSON.stringify(data), { pin: true });
  return {
    cid: result.cid.toString(),
    uri: `ipfs://${result.cid}`,
  };
}
