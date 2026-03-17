/*
 * @Author: Saikat Roy
 * @Date: 2026-02-23
 * @Description: Sequelize model for player contests table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");
const Player = require("./playerModel");
const QuizContestMaster = require("./quizContestMasterModel");
const PlayerTopicsPlayed = require("./playerTopicsPlayedModel");

const PlayerContests = sequelize.define(
  "PlayerContests",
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
    contest_id: {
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
    tableName: "10_4_player_contests",
    timestamps: false,
  },
);

// Define associations
Player.hasMany(PlayerContests, { foreignKey: "player_id" });
PlayerContests.belongsTo(Player, { foreignKey: "player_id" });
QuizContestMaster.hasMany(PlayerContests, { foreignKey: "contest_id" });
PlayerContests.belongsTo(QuizContestMaster, { foreignKey: "contest_id" });
PlayerContests.hasMany(PlayerTopicsPlayed, {
  foreignKey: "contest_id",
  sourceKey: "contest_id",
  as: "PlayerTopicsPlayed",
});
PlayerTopicsPlayed.belongsTo(PlayerContests, {
  foreignKey: "contest_id",
  targetKey: "contest_id",
  as: "PlayerContests",
});

module.exports = PlayerContests;
