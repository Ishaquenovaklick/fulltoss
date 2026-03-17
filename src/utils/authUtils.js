/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-04 18:07:28
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-05 09:49:58
 * @FilePath: \blackbuck-main-server\src\utils\authenticationFunctio.js
 * @Description: Utility functions for authentication
 */

const jwt = require("jsonwebtoken");

/**
 * Generate JWT token for a player
 * @param {Object} player
 * @returns {string} token
 */
const generateToken = async (player) => {
  return jwt.sign(
    {
      id: player.id,
      firstName: player.first_name,
      lastName: player.last_name,
      email: player.email,
      username: player.username,
      userType: player.user_type,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
};

const generateOTP = (length) => {
  const digits = "12345678901234567890"; 
  let otp = "";
  
  const shuffled = digits.split('').sort(() => Math.random() - 0.5).join('');
  otp = shuffled.substring(0, length);
  
  return otp;
};

/**
 * Verify JWT token
 * @param {string} token
 * @returns {Object} decoded payload or null
 */
// const verifyToken = (token) => {
//   try {
//     return jwt.verify(token, process.env.JWT_SECRET);
//   } catch (error) {
//     return null;
//   }
// };

module.exports = {
  generateToken,
  generateOTP,
  //   verifyToken,
};
