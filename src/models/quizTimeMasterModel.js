/*
 * @Author: Saikat Roy
 * @Date: 2026-02-20
 * @Description: Sequelize model for quiz time master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizTimeMaster = sequelize.define(
  "10_4_quiz_time_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    video_start_time: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    video_end_time: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    game_start_time: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    question_display_time: {
      type: DataTypes.INTEGER,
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
    tableName: "10_4_quiz_time_master",
    timestamps: false,
  },
);

module.exports = QuizTimeMaster;