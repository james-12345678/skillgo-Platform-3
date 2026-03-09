import express from "express";
import cors from "cors";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3001;
const dbPath = path.join(__dirname, "../db.json");

app.use(cors());
app.use(morgan("dev"));

// Proxy for explicit external calls (from admin dashboard)
app.use(
  "/api/external",
  createProxyMiddleware({
    target: "https://skillgo.africa/staging/api",
    changeOrigin: true,
    pathRewrite: {
      "^/api/external": "", // Remove /api/external prefix when forwarding to staging/api
    },
    secure: false,
    logger: console,
  })
);

// Local API Endpoints (handled BEFORE the catch-all /api proxy)
app.get("/api/waiting-list", async (req, res) => {
  try {
    const data = JSON.parse(await fs.readFile(dbPath, "utf-8"));
    res.json(data.waitingList);
  } catch (error) {
    res.status(500).json({ error: "Failed to load waiting list" });
  }
});

app.get("/api/feedback", async (req, res) => {
  try {
    const data = JSON.parse(await fs.readFile(dbPath, "utf-8"));
    res.json(data.feedback);
  } catch (error) {
    res.status(500).json({ error: "Failed to load feedback" });
  }
});

// Proxy for the standard API (proxies all other /api/* requests)
app.use(
  "/api",
  createProxyMiddleware({
    target: "https://skillgo.africa/staging/api",
    changeOrigin: true,
    pathRewrite: {
      "^/api": "", // Remove /api prefix when forwarding to staging/api
    },
    secure: false,
    logger: console,
  })
);

// Basic error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

app.listen(port, () => {
  console.log(`Admin support server running at http://localhost:${port}`);
});
