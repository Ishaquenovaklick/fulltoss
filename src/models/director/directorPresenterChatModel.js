/*
 * @Author: Saikat Roy
 * @Date: 2026-02-25
 * @LastEditors: Saikat Roy
 * @LastEditTime: 2026-02-25
 * @FilePath: \blackbuck-main-server\src\models\director\directorPresenterChatModel.js
 * @Description: Sequelize model for director presenter chat table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../../config/dbConnect");

const DirectorPresenterChat = sequelize.define(
    "10_4_director_presenter_chat",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
        },
        topic_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        director_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        presenter_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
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
        tableName: "10_4_director_presenter_chat",
        timestamps: false,
        freezeTableName: true, // Prevent Sequelize from pluralizing the table name
    }
);

module.exports = DirectorPresenterChat;