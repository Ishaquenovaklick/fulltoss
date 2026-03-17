/*
 * @Author: Saikat Roy
 * @Date: 2026-02-18
 * @Description: Sequelize model for player prize claims table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");
const QuizContestTopics = require("./quizContestTopicsModel");

const PlayerPrizeClaims = sequelize.define(
  "PlayerPrizeClaims",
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
    mobile: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    id_proof: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    bank_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    bank_account_no: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    ifsc_code: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    bank_branch: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    upi_id: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    status: {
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
    tableName: "10_4_player_prize_claims",
    timestamps: false,
  },
);

PlayerPrizeClaims.belongsTo(QuizContestTopics, { foreignKey: "topic_id", as: "topic" });
QuizContestTopics.hasMany(PlayerPrizeClaims, { foreignKey: "topic_id", as: "prizeClaims" });

module.exports = PlayerPrizeClaims;