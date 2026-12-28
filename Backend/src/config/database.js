
import mongoose from "mongoose";
import config from "./config.js";

let connectionPromise = null;

const connectDB = async () => {
    // Reuse an existing connection
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    // Avoid multiple simultaneous connection attempts
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(config.MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
        })
        .then((mongooseInstance) => {
            console.log("✅ Connected to MongoDB");
            return mongooseInstance.connection;
        })
        .catch((error) => {
            console.error("❌ Database connection failed:", error.message);
            throw error;
        })
        .finally(() => {
            connectionPromise = null;
        });
    }

    return connectionPromise;
};

export default connectDB;
