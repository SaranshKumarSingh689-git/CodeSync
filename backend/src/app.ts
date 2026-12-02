import express from "express";
import cors from "cors";
import helmet from "helmet";
import { checkDatabase } from "./controllers/healthController";
import authRoutes from "./modules/auth/auth.routes";
const app = express();

app.use(helmet());

app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true
    })
);

app.use(express.json());
app.use("/api/auth", authRoutes);

app.get("/api/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "CodeSync API is running",
        timestamp: new Date().toISOString()
    });
});
app.get("/api/health/db", checkDatabase);

export default app;