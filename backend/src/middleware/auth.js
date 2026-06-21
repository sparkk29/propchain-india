import { pool } from "../db/pool.js";

export async function resolveWallet(req, res, next) {
  const wallet = req.headers["x-wallet-address"];
  if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
    return res.status(401).json({ error: "Valid x-wallet-address header required" });
  }
  req.wallet = wallet.toLowerCase();
  next();
}

export function requireRole(...roles) {
  return async (req, res, next) => {
    const { rows } = await pool.query(
      "SELECT role, kyc_status FROM users WHERE LOWER(wallet_address) = $1",
      [req.wallet]
    );
    if (!rows[0]) {
      return res.status(403).json({ error: "User not registered" });
    }
    if (!roles.includes(rows[0].role)) {
      return res.status(403).json({ error: "Insufficient role" });
    }
    req.user = rows[0];
    next();
  };
}
