import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import { Prisma } from "@prisma/client";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";
import authRouter from "./routes/auth.js";
import gamesRouter from "./routes/games.js";

const app = express();

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://localhost:5174",
  ...env.clientOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", service: "chess-hub-api", database: "connected" });
  } catch (err) {
    console.error("Database health check failed:", err);
    res.status(503).json({
      status: "error",
      service: "chess-hub-api",
      database: "disconnected",
      error: "Cannot connect to database. Verify DATABASE_URL in server/.env and run Prisma migrations.",
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/games", gamesRouter);

app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found." });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({ error: "Invalid JSON request body." });
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error("Database connection error:", err.message);
    res.status(503).json({
      error: "Database is unavailable. Check DATABASE_URL in server/.env and ensure MySQL is running.",
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2021") {
      console.error("Database schema missing:", err.message);
      res.status(503).json({
        error: "Database tables are missing. Run 'npx prisma migrate dev' in server/.",
      });
      return;
    }
    if (err.code === "P2000") {
      res.status(400).json({
        error: "One of the submitted fields exceeds the maximum allowed column length.",
      });
      return;
    }
    if (err.code === "P2003") {
      res.status(401).json({
        error: "Your user account was not found. Please log in again.",
      });
      return;
    }
  }

  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error." });
});

const server = app.listen(env.port, () => {
  console.log(`Chess Hub API listening on http://localhost:${env.port}`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${env.port} is already in use. Stop the existing server process before starting a new one.`);
    process.exit(1);
  }
  throw err;
});
