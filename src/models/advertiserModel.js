/*
 * @Author: Saikat Roy
 * @Date: 2026-02-19
 * @FilePath: \blackbuck-main-server\src\models\advertiserModel.js
 */
const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const Advertiser = sequelize.define(
  "AdvertiserMaster",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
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
    },
    mobile: {
      type: DataTypes.STRING(15),
      allowNull: false,
    },
    ad_package_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    is_deleted: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_advertiser_master",
    timestamps: false,
  },
);

module.exports = Advertiser;