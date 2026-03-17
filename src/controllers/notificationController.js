

const notificationServices = require('../services/notificationServices');


/**
 * @ author Vishal Shinde
 * @ date 2026-02-05 17:30:00
 * @ description This controller handles the retrieval of notifications for a user based on their login token. 
 * It validates the token, calls the service to fetch notifications, and returns the response to the client.
 * 
 * @param {Object} req - Express request object containing the authorization header with Bearer token
 * @param {Object} res - Express response object used to send the response back to the client
 * @returns {Promise<void>} Returns JSON response with status code and notification data or error message
 * 
 * @ route GET /api/v1/notifications
 * @ access Private (JWT required)
 * 
 */
exports.getNotificationList = async (req, res) => {
    try {
        // const { userLoginToken } = req.body;
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(400).json({
                title: "Server Error",
                message: "We are unable to process the request at the moment",
            });
        }
        const userLoginToken = authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : authHeader;

        const result = await notificationServices.getNotificationListByUserLoginToken(userLoginToken);
        return res.status(result.statusCode).json(result.response);
    } catch (error) {
        console.error("getNotificationList Error:", error);
        return res.status(500).json({
            title: "Server Error",
            message: "Something went wrong",
        });
    }
}