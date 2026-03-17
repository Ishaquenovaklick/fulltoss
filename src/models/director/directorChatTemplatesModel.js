/**
 * @author Abhishek Aringale
 * @date 2026-02-26
 * @description Sequelize model for director chat templates table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../../config/dbConnect");

const DirectorChatTemplates = sequelize.define(
  "10_4_director_chat_templates",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    message: {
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
    tableName: "10_4_director_chat_templates",
    timestamps: false,
  },
);

module.exports = DirectorChatTemplates;
