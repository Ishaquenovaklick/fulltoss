/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-04 10:28:27
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-04 12:45:59
 * @FilePath: \blackbuck-main-server\src\middlewares\authMiddleware.js
 * @Description: this is authentication middleware
 */

const jwt = require("jsonwebtoken");

exports.verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ message: "Token required" });
    }
    const token = authHeader.split(" ")[1]; // Bearer TOKEN
    if (!token) {
      return res.status(401).json({ message: "Token required" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.player = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
