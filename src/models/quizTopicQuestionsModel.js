
/*
 * @Author: vishal shinde 
 * @Description: Sequelize model for quiz topic questions table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizQuestionsDificulties = require("./quizQuestionsDificultiesModel");

const QuizTopicQuestions = sequelize.define(
  "10_4_quiz_topic_questions",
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
    topic_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    question_no: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    question: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    option1: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    option2: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    option3: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    option4: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    correct_option: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    question_time: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
    },
    question_type: {
      type: DataTypes.INTEGER, // ✅ fixed (as per DB)
      allowNull: true,
      defaultValue: 0,
    },
    dificulty_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    video_file: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    audio_file: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    images_file: {
      type: DataTypes.STRING(255), //
      allowNull: true,
    },
    sq1: {
      // ✅ added sequence 
      type: DataTypes.INTEGER, 
      allowNull: true,
    },
    sq2: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    sq3: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    sq4: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    created: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "10_4_quiz_topic_questions",
    timestamps: false,
  }
);

// Associations
QuizQuestionsDificulties.hasMany(QuizTopicQuestions, {
  foreignKey: "dificulty_id",
});

QuizTopicQuestions.belongsTo(QuizQuestionsDificulties, {
  foreignKey: "dificulty_id",
  as: "difficulty", // 
});

module.exports = QuizTopicQuestions;