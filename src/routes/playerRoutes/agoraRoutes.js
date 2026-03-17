/*
 * @Author: SanketDhengre@novaklickglobal.com
 * @Date: 2026-02-05 17:30:00
 * @LastEditors: SanketDhengre SanketDhengre@novaklickglobal.com
 * @LastEditTime: 2026-02-05 17:30:00
 * @FilePath: \blackbuck-main-server\src\routes\playerRoutes\agoraRoutes.js
 * @Description: Routes for Agora token generation (RTC and Chat)
 *
 */

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../../middlewares/authMiddleware');
const agoraController = require('../../controllers/agoraController'); // Updated import

// Get RTC Token
router.post('/getRTCToken', verifyToken, agoraController.getRTCToken);

// Get Chat Token
router.post('/getChatToken', verifyToken, agoraController.getChatToken);

// Get stored token (from cache)
router.post('/getStoredRTCToken', verifyToken, agoraController.getStoredRTCToken);

// Get Agora Token 
router.post('/getAgoraToken', verifyToken, agoraController.getAgoraToken);

// Get Director Agora Token
router.post('/getDirectorAgoraToken', verifyToken, agoraController.getDirectorAgoraToken);

module.exports = router;
