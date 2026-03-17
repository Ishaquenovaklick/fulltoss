// @author: vishal shinde
// @date: 2026-02-05 17:30:00
// @lastEditors: vishal shinde
// @lastEditTime: 2026-02-05 17:30:00
// @filePath: \blackbuck-main-server\src\routes\notificationRoutes\notificationRoute.js
// @description: Express route for push notifications

const express = require("express");
const router = express.Router();
const { verifyToken } = require("../../middlewares/authMiddleware");
const notificationController = require("../../controllers/notificationController");


// notification list routes
router.post('/notificationsList', verifyToken, notificationController.getNotificationList)


module.exports = router;