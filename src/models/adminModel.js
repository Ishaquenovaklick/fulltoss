/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-11
 * @Description: Sequelize model for admin table (sponsors)
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/dbConnect');

const Admin = sequelize.define('10_4_admin', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fname: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  lname: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  email: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  mobile: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  password: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  role: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: 'sponsor'
  },
  user_role: {
    type: DataTypes.STRING(10),
    allowNull: true
  },
  id_proof: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  gst_no: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  id_proof2: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  pan_no: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  id_proof3: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  permissions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  image_name: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  active: {
    type: DataTypes.TINYINT,
    allowNull: true,
    defaultValue: 1
  },
  last_modified: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  is_deleted: {
    type: DataTypes.TINYINT,
    allowNull: false,
    defaultValue: 0
  },
  created: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: '10_4_admin',
  timestamps: false
});

module.exports = Admin;