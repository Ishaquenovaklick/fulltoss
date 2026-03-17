
/**
 * 
 */

const { DataTypes } = require("sequelize");
const sequelize = require("../config/dbConnect");
const Player = require('./playerModel')

const UserChat = sequelize.define(
    "10_4_user_chats",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        topic_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        player_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        message: {
            type: DataTypes.TEXT,
            allowNull: true,
        },

        created: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "10_4_user_chats",
        timestamps: false,
    }
);



//  ASSOCIATION
Player.hasMany(UserChat, {
    foreignKey: "player_id",
    as: "chats",
});

UserChat.belongsTo(Player, {
    foreignKey: "player_id",
    as: "player",
});

module.exports = UserChat;