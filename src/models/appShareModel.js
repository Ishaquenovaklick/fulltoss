/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-10
 * @Description: Model for tracking app shares
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/dbConnect');

const AppShare = sequelize.define('10_4_app_share_details', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  player_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: '10_4_user_master', // References user_master table
      key: 'id'
    }
  },
  created: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: '10_4_app_share_details',
  timestamps: false
});

// Define association with Player model
const Player = require('./playerModel');
Player.hasMany(AppShare, { foreignKey: 'player_id', as: 'appShares' });
AppShare.belongsTo(Player, { foreignKey: 'player_id', as: 'player' });

module.exports = AppShare;