
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());

// API Routes
app.use("/api/books", require("./routes/bookRoutes"));
app.use("/api/members", require("./routes/memberRoutes"));
app.use("/api/transactions", require("./routes/transactionRoutes"));

// Home Route
app.get("/", (req, res) => {
  res.json({
    message: "Library Management API is running!",
    database: mongoose.connection.readyState === 1
      ? "Connected"
      : "Disconnected"
  });
});

// Handle invalid routes
app.use((req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  res.status(500).json({
    message: "Internal server error"
  });
});

// Start server after MongoDB connection
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected Successfully!");

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Books API: http://localhost:5000/api/books");
      console.log("Members API: http://localhost:5000/api/members");
      console.log("Transactions API: http://localhost:5000/api/transactions");
    });

  } catch (error) {
    console.error("Startup Error:", error.message);
    process.exit(1);
  }
};

startServer();
