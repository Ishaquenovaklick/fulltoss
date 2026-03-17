/*
 * @Description: Sequelize model for player unkick request table
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");

const PlayerUnkickRequest = sequelize.define(
    "10_4_player_unkick_request",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        kick_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        status: {
            type: DataTypes.TINYINT,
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
        tableName: "10_4_player_unkick_request",
        timestamps: false,
    },
);

module.exports = PlayerUnkickRequest;
