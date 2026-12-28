
import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import connectDB from "./config/database.js";
import config from "./config/config.js";

import authRouter from "./routes/user.route.js";
import habitRouter from "./routes/habit.route.js";
import goalRouter from "./routes/goal.route.js";
import skillRouter from "./routes/skill.route.js";
import journalRouter from "./routes/journal.route.js";
import focusRouter from "./routes/focus.route.js";
import analyticsRouter from "./routes/analytics.route.js";
import chatRouter from "./routes/chat.route.js";
import taskRouter from "./routes/task.route.js";

const app = express();

app.use(cors({
    origin: config.FRONTEND_URL,
    credentials: true,
}));

app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());

// Connect MongoDB before handling requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database unavailable:", error.message);

        res.status(503).json({
            message: "Database connection unavailable",
        });
    }
});

app.get("/health", (_req, res) => {
    res.json({
        status: "ok",
        message: "GrowthOS API is running",
    });
});

app.get("/api", (_req, res) => {
    res.json({
        message: "Welcome to GrowthOS API",
    });
});

// API routes
app.use("/api/auth", authRouter);
app.use("/api/habits", habitRouter);
app.use("/api/goals", goalRouter);
app.use("/api/skills", skillRouter);
app.use("/api/journals", journalRouter);
app.use("/api/focus", focusRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/ai", chatRouter);
app.use("/api/tasks", taskRouter);

app.use((_req, res) => {
    res.status(404).json({
        error: "Not found",
    });
});

export default app;
