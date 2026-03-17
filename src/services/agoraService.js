/*
 * @Author: SanketDhengre@novaklickglobal.com
 * @Date: 2026-02-05 17:30:00
 * @LastEditors: SanketDhengre SanketDhengre@novaklickglobal.com
 * @LastEditTime: 2026-02-13
 * @FilePath: \blackbuck-main-server\src\services\agoraService.js
 * @Description: Agora service for RTC and Chat token generation
 * @Pattern: Function-based (matches contactService.js, notificationServices.js)
 */

const { RtcTokenBuilder, ChatTokenBuilder } = require('agora-token');
const axios = require('axios');
const AgoraToken = require('../models/agoraTokenModel');
const AgoraChatToken = require('../models/agoraChatTokenModel');
const Player = require('../models/playerModel');
const DirectorMaster = require('../models/director/directorModel');
const { Op } = require('sequelize');

// ============ CONFIGURATION ============
// Trim environment variables to prevent whitespace issues
const appId = (process.env.AGORA_APP_ID || '').trim();
const appCertificate = (process.env.AGORA_APP_CERTIFICATE || '').trim();
const orgName = (process.env.AGORA_ORG_NAME || '').trim();
const appName = (process.env.AGORA_APP_NAME || '').trim();
const chatHost = (process.env.AGORA_CHAT_HOST || 'https://a61.chat.agora.io').trim().replace(/\/$/, '');
/**
 * Generate and store Chat token (private helper)
 */
const generateAndStoreChatToken = async (expirationTimeInSeconds = 86400) => {
  try {
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    // Build token
    const token = ChatTokenBuilder.buildAppToken(
      appId,
      appCertificate,
      privilegeExpiredTs
    );

    // Format datetime strings
    const tokenExpiry = new Date(privilegeExpiredTs * 1000).toISOString();
    const lastModified = new Date().toISOString();
    // Store in database
    const existingToken = await AgoraChatToken.findOne({
      where: { id: 1 }
    });

    if (existingToken) {
      // Update existing token
      await existingToken.update({
        token,
        token_expiry: tokenExpiry,
        uid: '0',
        last_modified: lastModified
      });
    } else {
      // Create new token record
      await AgoraChatToken.create({
        token,
        token_expiry: tokenExpiry,
        uid: '0',
        last_modified: lastModified
      });
    }

    return {
      success: true,
      token,
      tokenExpiry
    };

  } catch (error) {
    console.error('[Agora] Chat Token generation error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// ============ EXPORTED PUBLIC FUNCTIONS ============

/**
 * Generate and store RTC token
 * @param {string} channelName - Agora channel name
 * @param {string} uid - User ID (default: '0')
 * @param {number} expirationTimeInSeconds - Token expiry in seconds (default: 80000)
 * @returns {Object} Success/failure with token details
 */
exports.generateAndStoreRTCToken = async (channelName, uid = '0', expirationTimeInSeconds = 80000) => {
  try {
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    // Build token
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      parseInt(uid),
      1, // RoleAttendee
      privilegeExpiredTs
    );

    // Format datetime strings matching your schema
    const tokenExpiry = new Date(privilegeExpiredTs * 1000).toISOString();
    const lastModified = new Date().toISOString();
    // Store in database
    const existingToken = await AgoraToken.findOne({
      where: { channel: channelName }
    });

    if (existingToken) {
      // Update existing token
      await existingToken.update({
        token,
        token_expiry: tokenExpiry,
        uid,
        last_modified: lastModified
      });
    } else {
      // Create new token record
      await AgoraToken.create({
        token,
        token_expiry: tokenExpiry,
        channel: channelName,
        uid,
        last_modified: lastModified
      });
    }

    return {
      success: true,
      token,
      channel: channelName,
      uid,
      tokenExpiry
    };

  } catch (error) {
    console.error('[Agora] RTC Token generation error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Generate and store Chat token (public wrapper)
 * @param {number} expirationTimeInSeconds - Token expiry in seconds (default: 86400)
 * @returns {Object} Success/failure with token details
 */
exports.generateAndStoreChatToken = async (expirationTimeInSeconds = 86400) => {
  return await generateAndStoreChatToken(expirationTimeInSeconds);
};

/**
 * Get stored RTC token (don't regenerate if still valid)
 * @param {string} channelName - Agora channel name
 * @returns {Object} Success/failure with token details
 */
exports.getStoredRTCToken = async (channelName) => {
  try {
    const token = await AgoraToken.findOne({
      where: { channel: channelName }
    });

    if (!token) {
      // Token doesn't exist, generate new one
      return await exports.generateAndStoreRTCToken(channelName);
    }

    // Check if token expired
    const expiryTime = new Date(token.token_expiry).getTime();
    const currentTime = new Date().getTime();

    if (currentTime > expiryTime) {
      // Token expired, generate new one
      return await exports.generateAndStoreRTCToken(channelName);
    }

    // Token still valid
    return {
      success: true,
      token: token.token,
      channel: token.channel,
      uid: token.uid,
      tokenExpiry: token.token_expiry,
      isNew: false
    };

  } catch (error) {
    console.error('[Agora] Get stored token error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Register user with Agora Chat via REST API
 * @param {string} username - Agora username
 * @param {string} password - Agora password
 * @param {string} displayName - Display name (nickname)
 * @returns {Object|null} User registration result or null
 */
exports.registerUserInAgora = async (username, password, displayName = '') => {
  try {
    // 1. Retrieve Existing Valid App Token from Database
    let appToken;

    // Fetch all tokens and find a valid one
    const storedTokens = await AgoraChatToken.findAll();
    const now = new Date();

    for (const t of storedTokens) {
      if (t.token && t.token_expiry) {
        const expiryDate = new Date(t.token_expiry);
        if (!isNaN(expiryDate.getTime()) && expiryDate > now) {
          appToken = t.token;
          break;
        }
      }
    }

    if (!appToken) {
      const genResult = await generateAndStoreChatToken();
      if (genResult.success) {
        appToken = genResult.token;
      } else {
        console.error('[Agora] Failed to generate App Token.');
        return null;
      }
    }

    // 2. Call Agora Chat REST API to register user
    const url = `${chatHost}/${orgName}/${appName}/users`;
    const response = await axios.post(url, {
      username: username,
      password: password,
      nickname: displayName
    }, {
      headers: {
        'Authorization': `Bearer ${appToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    if (response.data && response.data.entities && response.data.entities.length > 0) {
      const entity = response.data.entities[0];
      return {
        success: true,
        uuid: entity.uuid,
        username: entity.username,
        response: JSON.stringify(response.data)
      };
    }

    // If no entities in response (shouldn't happen with 200/201)
    console.error(`[Agora] Unexpected response format`);
    return null;

  } catch (error) {
    if (error.response) {
      // Server responded with error
      console.error(`[Agora] Registration failed with status ${error.response.status}`);

      if (error.response.status === 409) {
        console.error(`[Agora] User ${username} already exists in Agora`);
      }
    } else if (error.request) {
      // No response received
      console.error('[Agora] No response received from Agora');
    } else {
      // Request setup error
      console.error('[Agora] Request setup error:', error.message);
    }
    // Return null to indicate failure
    return null;
  }
};

/**
 * Get Agora token by user login token
 * @param {string} userLoginToken - User's app login token
 * @returns {Object} Response with statusCode and response object
 */
exports.getAgoraTokenByUserLoginToken = async (userLoginToken) => {
  if (!userLoginToken) {
    return {
      error: true,
      statusCode: 400,
      response: {
        status: false,
        message: "userLoginToken is required",
      },
    };
  }

  const user = await Player.findOne({
    where: {
      app_login_token: userLoginToken,
      is_deleted: 0,
    },
  });

  if (!user) {
    return {
      error: true,
      statusCode: 401,
      response: {
        status: false,
        message: "Unauthorized user",
      },
    };
  }

  const currentDateTime = new Date().toISOString().slice(0, 19).replace("T", " ");

  const tokenRow = await AgoraToken.findOne({
    where: {
      token_expiry: {
        [Op.gt]: currentDateTime,
      },
    },
    order: [["id", "DESC"]],
  });

  const responseObj = {};

  if (tokenRow) {
    responseObj.agoraToken = tokenRow.token;
    responseObj.channel = tokenRow.channel;
    responseObj.uid = tokenRow.uid;
  }

  return {
    statusCode: 200,
    response: responseObj
  };
};

/**
 * Get Agora token by director login token
 * @param {string} directorLoginToken - Director's app login token
 * @returns {Object} Response with statusCode and response object
 */
exports.getAgoraTokenByDirectorLoginToken = async (directorLoginToken) => {
  if (!directorLoginToken) {
    return {
      error: true,
      statusCode: 400,
      response: {
        status: false,
        message: "directorLoginToken is required",
      },
    };
  }

  const director = await DirectorMaster.findOne({
    where: {
      app_login_token: directorLoginToken,
      is_deleted: 0,
    },
  });

  if (!director) {
    return {
      error: true,
      statusCode: 401,
      response: {
        status: false,
        message: "Unauthorized director",
      },
    };
  }

  const currentDateTime = new Date().toISOString().slice(0, 19).replace("T", " ");

  const tokenRow = await AgoraToken.findOne({
    where: {
      token_expiry: {
        [Op.gt]: currentDateTime,
      },
    },
    order: [["id", "DESC"]],
  });

  const responseObj = {};

  if (tokenRow) {
    responseObj.agoraToken = tokenRow.token;
    responseObj.channel = tokenRow.channel;
    responseObj.uid = tokenRow.uid;
  }

  return {
    statusCode: 200,
    response: responseObj
  };
};