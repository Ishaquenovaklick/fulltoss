/*
 * @Author: Saikat Roy
 * @Date: 2026-02-20
 * @Description: Sequelize model for players kicked table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const PlayersKicked = sequelize.define(
  "10_4_players_kicked",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    player_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    topic_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    contest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    kicked_reason: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    chat_details: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_players_kicked",
    timestamps: false,
  },
);

module.exports = PlayersKicked;