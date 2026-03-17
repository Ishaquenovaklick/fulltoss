/*
 * @Author: Saikat Roy
 * @Date: 2026-02-19
 * @Description: Sequelize model for prize template master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");
const QuizContestTopics = require("./quizContestTopicsModel");

const PrizeTemplateMaster = sequelize.define(
  "10_4_prize_template_master",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    template: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },
    template_type: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    active: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
    },
    is_deleted: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 0,
    },
    created_by: {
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
    tableName: "10_4_prize_template_master",
    timestamps: false,
  },
);

QuizContestTopics.hasOne(PrizeTemplateMaster, {
  foreignKey: "id",
  sourceKey: "prize_template_id",
  as: "prize_template",
});
PrizeTemplateMaster.belongsTo(QuizContestTopics, {
  foreignKey: "id",
  targetKey: "prize_template_id",
  as: "quiz_contest_topic",
});

module.exports = PrizeTemplateMaster;