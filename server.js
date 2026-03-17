/*
 * @Author: Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 15:33:07
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-16 23:39:45
 * @FilePath: \Real-Project\blackbuck-main-server\server.js
 *
 */

require("dotenv").config();
const express = require("express");
const sequelize = require("./src/config/dbConnect");
const Player = require("./src/models/playerModel");
const playerRouter = require("./src/routes/playerRoutes/playerRoute");
const presenterRouter = require("./src/routes/presenterRoutes/presenterRoute");
const { verifyToken } = require("./src/middlewares/authMiddleware");
const agoraRouter = require("./src/routes/playerRoutes/agoraRoutes");
const notificationRouter = require("./src/routes/notificationRoutes/notificationRoute");
const directorRouter = require("./src/routes/director/directorRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// used exprees json middleware for parsing json data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// player routes
app.use("/api/v1/player", playerRouter);

// presenter routes
app.use("/api/v1/presenter", presenterRouter);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// notification routes
app.use("/api/v1/notification", notificationRouter);

// agora routes
app.use("/api/v1/agora", agoraRouter);

// director routes
app.use("/api/v1/director", directorRouter);

app.listen(PORT, "0.0.0.0", async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: false });
    console.log(" Models are synced");
  } catch (error) {
    console.error("Unable to connect to the database:", error);
  }
  console.log(`Server running on http://localhost:${PORT}`);
});
