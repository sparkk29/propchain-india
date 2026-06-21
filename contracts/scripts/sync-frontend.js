/**
 * Copies deployment addresses to frontend/public/contracts/{env}.json
 * Usage: node scripts/sync-frontend.js devnet|mainnet
 */
const fs = require("fs");
const path = require("path");

const env = process.argv[2] || "devnet";
const valid = ["devnet", "mainnet", "local"];
if (!valid.includes(env)) {
  console.error(`Usage: node scripts/sync-frontend.js <${valid.join("|")}>`);
  process.exit(1);
}

const src = path.join(__dirname, "..", "deployments", env, "latest.json");
const destDir = path.join(__dirname, "..", "..", "frontend", "public", "contracts");
const dest = path.join(destDir, `${env}.json`);

if (!fs.existsSync(src)) {
  console.error(`Deployment not found: ${src}`);
  console.error(`Run: npm run deploy:${env === "local" ? "local" : env}`);
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log(`Synced ${src} → ${dest}`);
