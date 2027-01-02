import { webSessions } from './webSessions.js';
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env"),
});
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import listingRoutes from "./routes/listings.js";
import tripRequests from "./routes/tripRequests.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const databaseName = "smart-travel-nepal";

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "5mb" }));
app.get("/api/health", (_req, res) =>
  res.json({
    status: "ok",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    databaseName:
      mongoose.connection.readyState === 1
        ? mongoose.connection.name
        : databaseName,
  }),
);
app.use("/api", webSessions);
app.use("/api/auth", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "MongoDB is not connected." });
  }
  next();
}, authRoutes);
app.use("/api/admin", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "MongoDB is not connected." });
  }
  next();
}, adminRoutes);
app.use("/api/trip-requests", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "MongoDB is not connected." });
  }
  next();
}, tripRequests);
app.use("/api/listings", (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "MongoDB is not connected." });
  }
  next();
}, listingRoutes);
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    res
      .status(500)
      .json({ message: "The server could not complete your request." });
  },
);

function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI in your .env file.");
  if (!process.env.JWT_SECRET)
    throw new Error("Set JWT_SECRET in your .env file.");
  app.listen(port, () =>
    console.log(`Smart Travel API listening on http://localhost:${port}`),
  );
  void mongoose.connect(uri, { dbName: databaseName }).then(() => {
    console.log(`MongoDB connected to ${mongoose.connection.name}.`);
  }).catch((error: unknown) => {
    console.error("MongoDB connection failed. Check the connection string and Atlas network access:", error);
  });
}

start();
