/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-11
 * @Description: Sequelize model for contact_enquiries table
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/dbConnect');

const ContactEnquiry = sequelize.define('10_4_contact_enquiries', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  player_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  first_name: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  last_name: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(200),
    allowNull: true
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  mobile: {
    type: DataTypes.STRING(12),
    allowNull: true
  },
  purpose: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  created: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: '10_4_contact_enquiries',
  timestamps: false
});

module.exports = ContactEnquiry;