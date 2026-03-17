/*
 * @Author: Saikat Roy
 * @Date: 2026-02-20
 * @Description: Sequelize model for quiz questions difficulties table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizQuestionsDificulties = sequelize.define(
  "10_4_quiz_questions_dificulties",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    dificulty_name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      collate: 'utf8mb4_unicode_ci',
    },
    active: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    is_deleted: {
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
    tableName: "10_4_quiz_questions_dificulties",
    timestamps: false,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
);

module.exports = QuizQuestionsDificulties;