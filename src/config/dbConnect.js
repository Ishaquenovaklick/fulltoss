/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 21:11:32
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-04 11:38:56
 * @FilePath: \blackbuck-main-server\src\config\dbConnect.js
 * @Description: used to connect to database
 */

const { Sequelize } = require("sequelize");
const config =
  require("../config/database")[process.env.NODE_ENV || "development"];
// Create a new Sequelize instance with your database configuration
const sequelize = new Sequelize(
  config.dbname,
  config.dbusername,
  config.dbpassword,
  {
    host: config.host,
    dialect: config.dialect,
    logging: false,
  },
);
module.exports = sequelize;
