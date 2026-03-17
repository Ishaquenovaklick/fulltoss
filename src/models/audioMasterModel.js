/*
 * @Author: Saikat Roy
 * @Date: 2026-02-16
 * @Description: Sequelize model for audio master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const AudioMaster = sequelize.define(
  "10_4_audio_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    audio_type: {
      type: DataTypes.STRING(15),
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    audio_filename: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    audio_icon: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    active: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    last_modified_date: {
      type: DataTypes.STRING(25),
      allowNull: false,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_audio_master",
    timestamps: false,
  },
);

module.exports = AudioMaster;
