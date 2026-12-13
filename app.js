const express = require("express");

const app = express();

app.get("/", (req, res) => {
  res.status(200).json({
    message: "AWS DevOps CI/CD Project",
    version: "1.1.0",
    author: "Abdullah Rehan"
  });
});
// Health check endpoint to monitor the application's health status
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

module.exports = app;