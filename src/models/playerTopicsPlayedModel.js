/*
 * @Author: Saikat Roy
 * @Date: 2026-02-18
 * @Description: Sequelize model for player topics played table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const PlayerPrizeClaims = require("./playerPrizeClaimsModel");
const QuizContestTopics = require("./quizContestTopicsModel");
const Player = require("./playerModel");
const QuizContestPrizeMaster = require("./quizContestPrizeMasterModel");

const PlayerTopicsPlayed = sequelize.define(
  "PlayerTopicsPlayed",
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
    status: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    winner_no: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    q_prize_id: {
      type: DataTypes.INTEGER,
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
    tableName: "10_4_player_topics_played",
    timestamps: false,
    indexes: [
      {
        fields: ["player_id"],
      },
      {
        fields: ["topic_id"],
      },
      {
        fields: ["contest_id"],
      },
      {
        fields: ["status"],
      },
      {
        fields: ["winner_no"],
      },
    ],
  },
);

// Define associations
PlayerTopicsPlayed.belongsTo(PlayerPrizeClaims, {
  foreignKey: "topic_id",
  targetKey: "topic_id",
});
QuizContestTopics.hasMany(PlayerTopicsPlayed, { foreignKey: "topic_id", as: "player_topics_played" });
PlayerTopicsPlayed.belongsTo(QuizContestTopics, { foreignKey: 'topic_id' });
PlayerTopicsPlayed.belongsTo(Player, { foreignKey: 'player_id' });
Player.hasMany(PlayerTopicsPlayed, { foreignKey: 'player_id' });

QuizContestPrizeMaster.hasMany(PlayerTopicsPlayed, {
  foreignKey: "q_prize_id",
  sourceKey: "id",
  as: "player_prizes",
});
PlayerTopicsPlayed.belongsTo(QuizContestPrizeMaster, {
  foreignKey: "q_prize_id",
  targetKey: "id",
  as: "prize_details",
});

module.exports = PlayerTopicsPlayed;