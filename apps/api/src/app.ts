import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import morgan from "morgan";
import apiRoutes from "./routes";

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MarketSphere API is running 🚀",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", apiRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to MarketSphere API");
});

export default app;