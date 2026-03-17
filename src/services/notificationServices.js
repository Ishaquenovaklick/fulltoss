/**
 * @auter : Vishal Shinde
 * @date : 2026-02-05 17:30:00
 * @description : This service handles the business logic for retrieving notifications for a user based on their login token.
 * 
 * @param {string} userLoginToken - The login token of the user for whom notifications need to be retrieved.
 * @returns {Object} - An object containing the status code and response data or error message.
 * 
 * @route GET /api/v1/notifications
 * @access Private (JWT required)
 * 
 */
const Player = require("../models/playerModel");
const PushNotification = require("../models/pushNotificationModel");
const { Op } = require("sequelize");

exports.getNotificationListByUserLoginToken = async (userLoginToken) => {
    if (!userLoginToken) {
        return {
            error: true,
            statusCode: 400,
            response: {
                title: "Server Error",
                message: "We are unable to process the request at the moment",
            },
        };
    }

    const user = await Player.findOne({
        where: {
            app_login_token: userLoginToken,
            is_deleted: 0,
        },
    });

    if (!user) {
        return {
            error: true,
            statusCode: 401,
            response: {
                title: "Unauthorized",
                message: "Invalid or expired login token",
            },
        };
    }
    const notifications = await PushNotification.findAll({
        where: {
            [Op.or]: [{ user_id: 0 }, { user_id: user.id }],
        },
        order: [["id", "DESC"]],
    });

    const responseArray = notifications.map((noti) => ({
        id: noti.id,
        title: noti.title,
        message: noti.message,
        notificationDate: noti.created,
    }));

    return {
        error: false,
        statusCode: 200,
        response: responseArray,
    };
};
