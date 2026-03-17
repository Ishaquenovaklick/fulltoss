/*
 * @Author: Saikat Roy
 * @Date: 2026-02-24
 * @Description: Sequelize model for topic video clicks table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const TopicVideoClicks = sequelize.define(
  "10_4_topic_video_clicks",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    topic_id: {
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
    tableName: "10_4_topic_video_clicks",
    timestamps: false,
  },
);

module.exports = TopicVideoClicks;