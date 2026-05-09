import "dotenv/config";
import express, { type Express } from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import playerRouter from "./routes/player";
import vibeRouter from "./routes/vibe";
import graphRouter from "./routes/graph";
import timemachineRouter from "./routes/timemachine";

const app: Express = express();
const PORT = process.env["PORT"] ?? 4000;

const allowedOrigins = [
  ...(process.env["FRONTEND_URL"] ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim()),
  "http://[::1]:3000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
  })
);
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/player", playerRouter);
app.use("/api/vibe", vibeRouter);
app.use("/api/graph", graphRouter);
app.use("/api/timemachine", timemachineRouter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", ts: new Date().toISOString() });
});

if (process.env["VERCEL"] !== "1") {
  app.listen(PORT, () => {
    console.warn(`API running on http://localhost:${PORT}`);
  });
}

export default app;
