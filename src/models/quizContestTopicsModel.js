/*
 * @Author: Saikat Roy
 * @Date: 2026-02-16
 * @Description: Sequelize model for quiz contest topics table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");
const QuizContestPrizeMaster = require("./quizContestPrizeMasterModel");

const QuizContestTopics = sequelize.define(
  "QuizContestTopics",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    contest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    topic_no: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    campaign_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    sponsor_image: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    sponsor_logo_presenter_screen: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    presenter_interview: {
      type: DataTypes.TINYINT,
      allowNull: false,
    },
    presenter_time: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    video_filename: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    video_image1: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    video_image2: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    video_text: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    video_link: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    total_prizes: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    prize_type: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    prize_template_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    prize1: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    prize2: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    prize3: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    selected_day_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    sponsor_logo_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    presenter_time_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    video_link_charge: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    payment_link: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: "",
    },
    topic_starttime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    topic_endtime: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
    winner_video: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    winner_video_upload_date: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    status: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    approved: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    disapprove_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    sponsor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    video_views: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    video_clicks: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    bot_winner: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    created_by: {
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
    tableName: "10_4_quiz_contest_topics",
    timestamps: false,
    indexes: [
      {
        fields: ["contest_id"],
      },
      {
        fields: ["topic_no"],
      },
      {
        fields: ["status"],
      },
    ],
  },
);

QuizContestTopics.hasMany(QuizContestPrizeMaster, { foreignKey: "qct_id", as: "prizes" });
QuizContestPrizeMaster.belongsTo(QuizContestTopics, { foreignKey: "qct_id" });

module.exports = QuizContestTopics;
