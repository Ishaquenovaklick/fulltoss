/*
 * @Author: Saikat Roy
 * @Date: 2026-03-06
 * @LastEditors: Saikat Roy
 * @LastEditTime: 2026-03-06
 * @FilePath: \blackbuck-main-server\src\models\quizContestPrizeMasterModel.js
 * @Description: Sequelize model for quiz contest prize master table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const QuizContestPrizeMaster = sequelize.define(
    "10_4_quiz_contest_prize_master",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
        },
        qct_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        prize_from: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        prize_to: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        prize_type: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        prize_template_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        prize: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        tableName: "10_4_quiz_contest_prize_master",
        timestamps: false,
        freezeTableName: true,
    }
);

module.exports = QuizContestPrizeMaster;