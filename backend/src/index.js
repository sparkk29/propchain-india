import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import usersRouter from "./routes/users.js";
import propertiesRouter from "./routes/properties.js";
import dealsRouter from "./routes/deals.js";
import rentalsRouter from "./routes/rentals.js";
import legalRouter from "./routes/legal.js";
import { loadContracts } from "./services/blockchain.js";
import { getBlockchainConfig } from "./config/blockchain.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:3000" }));
app.use(express.json());

app.get("/health", (_req, res) => {
  const chain = getBlockchainConfig();
  res.json({
    status: "ok",
    environment: chain.environment,
    network: chain.label,
    chainId: chain.chainId,
    legalDisclaimer:
      "This platform is a parallel trust layer. Legal property ownership in India is established through registered documents and government land records, not blockchain entries alone.",
  });
});

app.use("/api/users", usersRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/deals", dealsRouter);
app.use("/api/rentals", rentalsRouter);
app.use("/api/legal", legalRouter);

loadContracts();

app.listen(PORT, () => {
  console.log(`Property Blockchain API running on http://localhost:${PORT}`);
});
