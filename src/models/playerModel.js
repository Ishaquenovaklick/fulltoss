/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 21:05:27
 * @LastEditors: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-04 17:57:11
 * @FilePath: \blackbuck-main-server\src\models\playerModels.js
 */
const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const Player = sequelize.define(
  "10_4_user_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    app_login_token: {
      type: DataTypes.STRING(512),
      allowNull: true,
    },

    fcm_token: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    udid: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    user_type: {
      type: DataTypes.STRING(15),
      allowNull: true,
      defaultValue: "player",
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

    dob: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },

    country: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    area: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    gender: {
      type: DataTypes.STRING(10),
    },

    username: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },

    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },

    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    profile_pic: {
      type: DataTypes.STRING(100),
      allowNull: true,
      defaultValue:
        "https://commons.wikimedia.org/wiki/File:Default-welcomer.png",
    },

    otp: {
      type: DataTypes.STRING(8),
      allowNull: true,
    },

    agora_response: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    agora_uuid: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    sponsor_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },

    non_live_jokers: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },

    active: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },

    kicked: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },

    is_bot: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },

    source: {
      type: DataTypes.STRING(10),
      allowNull: true,
      defaultValue: "app",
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
    tableName: "10_4_user_master",
    timestamps: false,
  },
);

module.exports = Player;
