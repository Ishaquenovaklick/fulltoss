/*
 * @Author: Saikat Roy
 * @Date: 2026-02-16
 * @Description: Sequelize model for quiz contest master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizContestTopics = require("./quizContestTopicsModel");
const PlayerTopicsPlayed = require("./playerTopicsPlayedModel");
const Player = require("./playerModel");

const QuizContestMaster = sequelize.define(
  "10_4_quiz_contest_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    contest_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    video_start_datetime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    video_end_datetime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    contest_starttime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    contest_endtime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    total_topics: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    contest_topics: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lucky_draw_prize: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lucky_draw_winner: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    max_participants: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1000,
    },
    charge_type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    basic_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    sponsor_logo_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    video_link_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    min_sponsorship_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio0_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio1_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio2_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio3_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio4_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio5_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video0_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video1_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video2_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video3_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video4_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_audio_video5_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_id: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "0",
    },
    director_id: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "0",
    },
    chatroom_id: {
      type: DataTypes.STRING(250),
      allowNull: false,
      defaultValue: "0",
    },
    contest_end: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    ended_by: {
      type: DataTypes.STRING(15),
      allowNull: false,
      defaultValue: "",
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "Draft",
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    last_modified_date: {
      type: DataTypes.STRING(25),
      allowNull: false,
      defaultValue: "",
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_quiz_contest_master",
    timestamps: false,
    indexes: [
      {
        fields: ["contest_date"],
      },
      {
        fields: ["contest_starttime"],
      },
      {
        fields: ["presenter_id"],
      },
      {
        fields: ["director_id"],
      },
      {
        fields: ["contest_end"],
      },
    ],
  },
);

QuizContestMaster.hasMany(QuizContestTopics, { foreignKey: "contest_id" });
QuizContestTopics.belongsTo(QuizContestMaster, { foreignKey: "contest_id" });

QuizContestMaster.hasMany(PlayerTopicsPlayed, {
  foreignKey: "contest_id",
});

PlayerTopicsPlayed.belongsTo(QuizContestMaster, {
  foreignKey: "contest_id",
});

// A Contest belongs to one Presenter (Player)
QuizContestMaster.belongsTo(Player, {
  foreignKey: "presenter_id",
  as: "presenter",
});
// A Player can present many Contests
Player.hasMany(QuizContestMaster, {
  foreignKey: "presenter_id",
  as: "presentedContests",
});

module.exports = QuizContestMaster;
