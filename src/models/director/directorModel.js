/*
 * @Author: vishal shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-16 21:40:37
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-17 11:20:12
 * @FilePath: \blackbuck-main-server\src\models\directorModels\directorModels.js
 * @Description: Sequelize model for director master table
 */


const { DataTypes } = require("sequelize");
const sequelize = require("../../config/dbConnect");

const DirectorMaster = sequelize.define(
    "10_4_director_master",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
        },

        app_login_token: {
            type: DataTypes.STRING(512),
            allowNull: true,
        },

        fcm_token: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },

        first_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },

        last_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },

        mobile: {
            type: DataTypes.STRING(15),
            allowNull: false,
        },

        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },

        otp: {
            type: DataTypes.STRING(10),
            allowNull: true,
        },

        image_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },

        active: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
        },

        agora_response: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        agora_uuid: {
            type: DataTypes.STRING(100),
            allowNull: true,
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
        tableName: "10_4_director_master",
        timestamps: false,
        freezeTableName: true, // Prevent Sequelize from pluralizing the table name
    }
);

module.exports = DirectorMaster;