/*
 * @Author: Abhijit  Suryawanshi Abhijitsuryawanshi@novaklickglobal.com
 * @Date: 2026-02-04 10:28:27
 * @FilePath: \blackbuck-main-server\src\middlewares\uploadProfilePicmiddleware.js
 * @Description: this is profile picture upload middleware
 */
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});
module.exports = upload;
