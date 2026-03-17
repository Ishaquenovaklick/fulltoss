/**
 * @file mediaController.js
 * @description: Controller for handling player media-related operations, such as retrieving audio lists based on type.
 * @author Saikat Roy
 * @version 1.0
 * @lastEditTime 2026-02-19
 * @lastEditedBy Saikat Roy
 */

const mediaService = require("../../services/player/mediaService");

/**
 * Gets a list of audio files based on the specified type (e.g., "small", "background") and returns the list to the client.
 * @param {Object} req - The request object containing the type query parameter and user login token in the headers.
 * @param {Object} res - The response object to send back to the client with the list of audio files or an error message.
 * @return {Object} - An object containing the status code and response message with the list of audio files or an error message if the operation fails.
 * @author Saikat Roy
 * @date 2026-02-19
 */
exports.getAudioListByType = async (req, res) => {
  try {
    const result = await mediaService.getAudioListByType({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getAudioListByType:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Gets a list of buffering videos for the player and returns the list to the client.
 * @param {Object} req - The request object containing the user login token in the headers.
 * @param {Object} res - The response object to send back to the client with the list of buffering videos or an error message.
 * @return {Object} - An object containing the status code and response message with the list of buffering videos or an error message if the operation fails.
 * @author Saikat Roy
 * @date 2026-02-19
 */
exports.getBufferingVideosList = async (req, res) => {
  try {
    const result = await mediaService.getBufferingVideosList({
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getBufferingVideosList:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Increments the click count for a specific topic video when a user clicks on it.
 * @param {Object} req - The request object containing the topic video ID in the body and user login token in the headers.
 * @param {Object} res - The response object to send back to the client with a success message or an error message if the operation fails.
 * @return {Object} - An object containing the status code and response message indicating the success or failure of the operation.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.incrementTopicVideoClick = async (req, res) => {
  try {
    const result = await mediaService.incrementTopicVideoClick({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in incrementTopicVideoClick:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Increments the view count for a specific topic video when a user views it.
 * @param {*} req - The request object containing the topic video ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with a success message or an error message if the operation fails.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of the operation.
 * @author Saikat Roy
 * @date 2026-02-24 
 */
exports.topicVideoView = async (req, res) => {
  try {
    const result = await mediaService.topicVideoView({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in topicVideoView:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}