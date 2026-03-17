/*
 * @Author: Saikat Roy
 * @Date: 2026-02-23
 * @Description: Sequelize model for quiz video master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizVideoMaster = sequelize.define(
  "10_4_quiz_video_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    start_video: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    end_video: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    how_play_video: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    how_become_sponsor: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    islamic_law_compliance: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    no_game_image: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    no_game_video: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    last_modified_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    last_modified_datetime: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_quiz_video_master",
    timestamps: false,
  },
);

module.exports = QuizVideoMaster;