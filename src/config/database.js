/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 21:15:54
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-03 22:57:38
 * @FilePath: \blackbuck-main-server\src\config\database.js
 * @Description: Used to setup database configuration
 */
require("dotenv").config({
  path: `.env.${process.env.NODE_ENV || "development"}`,
});

module.exports = {
  development: {
    host: process.env.DB_HOST,
    dbusername: process.env.DB_USER,
    dbpassword: process.env.DB_PASSWORD,
    dbname: process.env.DB_NAME,
    dialect: process.env.DB_DIALECT,
  },
  stagging: {
    host: process.env.DB_HOST,
    dbusername: process.env.DB_USER,
    dbpassword: process.env.DB_PASSWORD,
    dbname: process.env.DB_NAME,
    dialect: process.env.DB_DIALECT,
  },
  production: {
    host: process.env.DB_HOST,
    dbusername: process.env.DB_USER,
    dbpassword: process.env.DB_PASSWORD,
    dbname: process.env.DB_NAME,
    dialect: process.env.DB_DIALECT,
  },
};
