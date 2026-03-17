/*
 * @Author: Saikat Roy
 * @Date: 2026-02-19
 * @FilePath: \blackbuck-main-server\src\models\adPackageModel.js
 */
const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const AdPackage = sequelize.define(
  "AdPackageMaster",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    package_name: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    package_type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    price: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    display_time: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    active: {
      type: DataTypes.TINYINT,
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
    tableName: "10_4_ad_package_master",
    timestamps: false,
  },
);

module.exports = AdPackage;