/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-04 18:08:41
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-04 18:08:45
 * @FilePath: \blackbuck-main-server\src\utils\bcryptUtils.js
 * @Description: Utility functions for bcrypt password hashing and comparison
 */

const bcrypt = require("bcrypt");

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10);

/**
 * Hash a plain password
 * @param {string} password
 * @returns {Promise<string>} hashed password
 */
const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * Compare plain password with hashed password
 * @param {string} plainPassword
 * @param {string} hashedPassword
 * @returns {Promise<boolean>} true if match
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

module.exports = {
  hashPassword,
  comparePassword,
};
