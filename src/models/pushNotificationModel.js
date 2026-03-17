// @author: vishal shinde
// @date: 2026-02-05 17:30:00
// @lastEditors: vishal shinde
// @lastEditTime: 2026-02-05 17:30:00
// @filePath: \blackbuck-main-server\src\models\pushNotificationModel.js
// @description: Sequelize model for push notifications

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const PushNotification = sequelize.define(
    '10_4_push_notifications',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        title: {
            type: DataTypes.STRING(255),
        },
        message: {
            type: DataTypes.TEXT,
        },
        image_name: {
            type: DataTypes.STRING(100),
        },
        user_id: {
            type: DataTypes.INTEGER,
        },
        created_by: {
            type: DataTypes.INTEGER,
        },
        created: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: '10_4_push_notifications',
        timestamps: false,
    }
);

module.exports = PushNotification;