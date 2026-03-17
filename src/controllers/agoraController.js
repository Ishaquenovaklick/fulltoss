/*
 * @Author: SanketDhengre@novaklickglobal.com
 * @Date: 2026-02-09 12:00:00
 * @LastEditors: SanketDhengre SanketDhengre@novaklickglobal.com
 * @LastEditTime: 2026-02-09 12:00:00
 * @FilePath: \blackbuck-main-server\src\controllers\agoraController.js
 * @Description: Agora controller for handling Agora-related operations
 *
 */

const agoraService = require('../services/agoraService');

// Get RTC Token
exports.getRTCToken = async (req, res) => {
  try {
    const { channelName } = req.body;

    if (!channelName) {
      return res.status(400).json({
        title: 'Missing Parameters',
        message: 'Channel name is required'
      });
    }

    // Generate new token
    const result = await agoraService.generateAndStoreRTCToken(channelName);

    if (!result.success) {
      return res.status(500).json({
        title: 'Token Generation Failed',
        message: result.error
      });
    }

    return res.status(200).json({
      agoraToken: result.token,
      channel: result.channel,
      uid: result.uid
    });

  } catch (error) {
    console.error('getRTCToken error:', error);
    return res.status(500).json({
      title: 'Server Error',
      message: error.message
    });
  }
};

// Get Chat Token
exports.getChatToken = async (req, res) => {
  try {
    const result = await agoraService.generateAndStoreChatToken();

    if (!result.success) {
      return res.status(500).json({
        title: 'Token Generation Failed',
        message: result.error
      });
    }

    return res.status(200).json({
      token: result.token,
      tokenExpiry: result.tokenExpiry
    });

  } catch (error) {
    console.error('getChatToken error:', error);
    return res.status(500).json({
      title: 'Server Error',
      message: error.message
    });
  }
};

// Get stored token (from cache)
exports.getStoredRTCToken = async (req, res) => {
  try {
    const { channelName } = req.body;

    if (!channelName) {
      return res.status(400).json({
        title: 'Missing Parameters',
        message: 'Channel name is required'
      });
    }

    const result = await agoraService.getStoredRTCToken(channelName);

    if (!result.success) {
      return res.status(500).json({
        title: 'Token Retrieval Failed',
        message: result.error
      });
    }

    return res.status(200).json({
      agoraToken: result.token,
      channel: result.channel,
      uid: result.uid,
      isNew: result.isNew || false
    });

  } catch (error) {
    console.error('getStoredRTCToken error:', error);
    return res.status(500).json({
      title: 'Server Error',
      message: error.message
    });
  }
};


exports.getAgoraToken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }
    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const result = await agoraService.getAgoraTokenByUserLoginToken(userLoginToken);
    if (result.error) {
      return res.status(result.statusCode).json(result.response);
    }
    return res.status(200).json(result.response);
  } catch (error) {
    console.error("getAgoraToken Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Something went wrong",
    });
  }
};

exports.getDirectorAgoraToken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }
    const directorLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const result = await agoraService.getAgoraTokenByDirectorLoginToken(directorLoginToken);
    if (result.error) {
      return res.status(result.statusCode).json(result.response);
    }
    return res.status(200).json(result.response);
  } catch (error) {
    console.error("getDirectorAgoraToken Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Something went wrong",
    });
  }
};





