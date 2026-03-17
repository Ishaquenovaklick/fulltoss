/*
 * @Author: Saikat Roy
 * @Date: 2026-02-18
 * @Description: Sequelize model for buffering video master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const AdPackageMaster = require("./adPackageModel");
const AdvertiserMaster = require("./advertiserModel");

const BufferingVideoMaster = sequelize.define(
  "10_4_buffering_video_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    advertiser_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    contest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    file_type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    video_title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    video_file: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    image_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    total_views: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_buffering_video_master",
    timestamps: false,
  },
);

// Associations
BufferingVideoMaster.belongsTo(AdvertiserMaster, {
  foreignKey: "advertiser_id",
});
AdvertiserMaster.belongsTo(AdPackageMaster, { foreignKey: "ad_package_id" });
AdPackageMaster.hasMany(AdvertiserMaster, { foreignKey: "ad_package_id" });

module.exports = BufferingVideoMaster;