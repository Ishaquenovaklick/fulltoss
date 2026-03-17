/*
 * @Author: Saikat Roy
 * @Date: 2026-02-24
 * @Description: Sequelize model for player topic answers table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const PlayerTopicAnswers = sequelize.define(
  "10_4_player_topic_answers",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    topic_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    contest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    player_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    question_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    option_selected: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    is_correct: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    joker_used: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_player_topic_answers",
    timestamps: false,
  },
);

module.exports = PlayerTopicAnswers;