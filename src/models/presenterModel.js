/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 21:09:22
 * @LastEditors: Saikat Roy Saikat@novaklickglobal.com
 * @LastEditTime: 2026-02-12
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-03 21:09:26
 * @FilePath: \blackbuck-main-server\src\models\presenterModel.js
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const Presenter = sequelize.define(
  "10_4_presenter_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    app_login_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    fcm_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    last_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },

    email: {
      type: DataTypes.STRING(200),
      allowNull: false,
      unique: true,
    },

    mobile: {
      type: DataTypes.STRING(15),
      allowNull: false,
      unique: true,
    },

    username: {
      type: DataTypes.STRING(50),
      allowNull: true,
      unique: true,
    },

    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    otp: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },

    image_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    active: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },

    is_deleted: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },

    created_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_presenter_master",
    timestamps: false,
  },
);

module.exports = Presenter;
