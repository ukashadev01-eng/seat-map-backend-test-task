import express, { Express } from "express";
import cors from "cors";
import morgan from "morgan";
import usersRouter from "./routes/users";
import cacheRouter from "./routes/cache";
import { rateLimiter } from "./middleware/rateLimiter";
import { metricsMiddleware } from "./middleware/metrics";
import { cache } from "./cache/cacheInstance";
import { getAverageResponseTimeMs } from "./middleware/metrics";

const app: Express = express();

// Middleware
app.use(cors());
app.use(morgan("combined"));
app.use(express.json());
app.use(metricsMiddleware);
app.use(rateLimiter);

// Routes
app.use("/users", usersRouter);
app.use("/cache", cacheRouter);

// Root-level cache-status route
app.get("/cache-status", (req, res) => {
  const stats = cache.getStats();
  const avgResponseTime = getAverageResponseTimeMs();

  res.json({
    size: stats.size,
    hits: stats.hits,
    misses: stats.misses,
    avgResponseTimeMs: avgResponseTime,
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

export default app;
