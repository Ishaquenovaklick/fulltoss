/*
 * @Author: SanketDhengre@novaklickglobal.com
 * @Date: 2026-02-05 17:30:00
 * @LastEditors: SanketDhengre SanketDhengre@novaklickglobal.com
 * @LastEditTime: 2026-02-05 17:30:00
 * @FilePath: \blackbuck-main-server\src\models\agoraTokenModel.js
 * @Description: Sequelize model for Agora RTC tokens storage
 *
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/dbConnect');

const AgoraToken = sequelize.define('10_4_agora_token', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  token: {
    type: DataTypes.TEXT('long'),
    allowNull: true
  },
  token_expiry: {
    type: DataTypes.STRING(25),
    allowNull: true
  },
  channel: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  uid: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  last_modified: {
    type: DataTypes.STRING(25),
    allowNull: true
  },
  created: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: '10_4_agora_token',
  timestamps: false
});

module.exports = AgoraToken;