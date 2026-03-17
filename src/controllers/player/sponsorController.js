/**
 * @file sponsorController.js
 * @description Controller for handling sponsor-related operations in the player module, such as adding topics.
 * @author Saikat Roy
 * @date 2026-02-19
 * @version 1.0
 */

const sponsorService = require("../../services/player/sponsorService");

/**
 * Adds a new topic based on the provided topic details and returns the result to the client.
 * @param {Object} req - The request object containing the topic details in the body and user login token in the headers.
 * @param {Object} res - The response object to send back to the client with the result of adding the topic or an error message.
 * @return {Object} - An object containing the status code and response message with the result of adding the topic or an error message if the operation fails.
 */
exports.addTopic = async (req, res) => {
  try {
    const result = await sponsorService.addTopic({
      userLoginToken: req.headers.authorization,
      ...req.body,
      sponsorImage: req.file,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in addTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Deletes a topic based on the provided topic ID and returns the result to the client.
 * @param {*} req - The request object containing the topic ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of deleting the topic or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of deleting the topic or an error message if the operation fails.
 */
exports.deleteTopic = async (req, res) => {
  try {
    const result = await sponsorService.deleteTopic({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in deleteTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Duplicates a topic based on the provided topic ID and returns the result to the client.
 * @param {*} req - The request object containing the topic ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of duplicating the topic or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of duplicating the topic or an error message if the operation fails.
 */
exports.duplicateTopic = async (req, res) => {
  try {
    const result = await sponsorService.duplicateTopic({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in duplicateTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves duplicate contest dates based on the provided topic ID and returns the result to the client.
 * @param {*} req - The request object containing the topic ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of retrieving duplicate contest dates or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of retrieving duplicate contest dates or an error message if the operation fails.
 */
exports.getDuplicateContestDates = async (req, res) => {
  try {
    const result = await sponsorService.getDuplicateContestDates({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getDuplicateContestDates:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the prize template for a sponsor and returns the result to the client.
 * @param {*} req - The request object containing the user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of retrieving the prize template or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of retrieving the prize template or an error message if the operation fails.
 */
exports.getPrizeTemplate = async (req, res) => {
  try {
    const result = await sponsorService.getPrizeTemplate({
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getPrizeTemplate:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves question details for a sponsor and returns the result to the client.
 * @param {*} req - The request object containing the user login token in the headers and any necessary query parameters.
 * @param {*} res - The response object to send back to the client with the result of retrieving question details or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of retrieving question details or an error message if the operation fails.
 */
exports.getQuestionDetails = async (req, res) => {
  try {
    const result = await sponsorService.getQuestionDetails({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getQuestionDetails:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the list of questions for a specific topic and returns the result to the client.
 * @param {*} req - The request object containing the user login token in the headers and any necessary query parameters.
 * @param {*} res - The response object to send back to the client with the result of retrieving topic question list or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of retrieving topic question list or an error message if the operation fails.
 */
exports.getTopicQuestionList = async (req, res) => {
  try {
    const result = await sponsorService.getTopicQuestionList({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getTopicQuestionList:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Settles a claim for a sponsor based on the provided claim details and returns the result to the client.
 * @param {*} req - The request object containing the claim details in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of settling the claim or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of settling the claim or an error message if the operation fails.
 */
exports.settleClaim = async (req, res) => {
  try {
    const result = await sponsorService.settleClaim({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in settleClaim:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Confirms a topic for a sponsor based on the provided topic ID and returns the result to the client.
 * @param {*} req - The request object containing the topic ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of confirming the topic or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of confirming the topic or an error message if the operation fails.
 */
exports.confirmTopic = async (req, res) => {
  try {
    const result = await sponsorService.confirmTopic({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in confirmTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Updates a topic based on the provided topic details and returns the result to the client.
 * @param {*} req - The request object containing the topic details in the body, user login token in the headers, and sponsor image file if provided.
 * @param {*} res - The response object to send back to the client with the result of updating the topic or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of updating the topic or an error message if the operation fails.
 */
exports.updateTopic = async (req, res) => {
  try {
    const result = await sponsorService.updateTopic({
      userLoginToken: req.headers.authorization,
      sponsorImage: req.file,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in updateTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Updates the prize details for a topic based on the provided prize details and returns the result to the client.
 * @param {*} req - The request object containing the prize details in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of updating the topic prize or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of updating the topic prize or an error message if the operation fails.
 */
exports.updateTopicPrize = async (req, res) => {
  try {
    const result = await sponsorService.updateTopicPrize({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in updateTopicPrize:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Updates the question details for a topic based on the provided question details and returns the result to the client.
 * @param {*} req - The request object containing the question details in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of updating the topic question or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of updating the topic question or an error message if the operation fails.
 */
exports.updateTopicQuestion = async (req, res) => {
  try {
    const result = await sponsorService.updateTopicQuestion({
      userLoginToken: req.headers.authorization,
      questionAudio:
        req.files && req.files.questionAudio
          ? req.files.questionAudio[0]
          : null,
      questionVideo:
        req.files && req.files.questionVideo
          ? req.files.questionVideo[0]
          : null,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in updateTopicQuestion:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}

/**
 * Updates the video details for a topic based on the provided video details and returns the result to the client.
 * @param {*} req - The request object containing the video details in the body, user login token in the headers, and topic video file if provided.
 * @param {*} res - The response object to send back to the client with the result of updating the topic video or an error message.
 * @returns {Object} - An object containing the status code and response message with the result of updating the topic video or an error message if the operation fails.
 */
exports.updateTopicVideo = async (req, res) => {
  try {
    const result = await sponsorService.updateTopicVideo({
      userLoginToken: req.headers.authorization,
      video_file: req.file,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in updateTopicVideo:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}

/**
 * Retrieves the available dates for a sponsor and returns the result to the client.
 * @param {*} req - The request object containing the user login token in the headers and any necessary query parameters.
 * @param {*} res - The response object to send back to the client with the result of retrieving the available sponsor dates or an error message.
 * @returns {Object} - An object containing the status code and response message with the list of available sponsor dates for upcoming quiz contests or an error message if the operation fails.
 */
exports.getSponsorAvailableDates = async (req, res) => {
  try {
    const result = await sponsorService.getSponsorAvailableDates({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getSponsorAvailableDates:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}

/**
 * Retrieves the topic details for a sponsor based on the provided topic ID and returns the result to the client.
 * @param {*} req - The request object containing the topic ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the result of retrieving the sponsor topic details or an error message.
 * @returns {Object} - An object containing the status code and response message with the sponsor topic details or an error message if the operation fails.
 */
exports.getSponsorTopicDetails = async (req, res) => {
  try {
    const result = await sponsorService.getSponsorTopicDetails({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getSponsorTopicDetails:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}

/**
 * Retrieves the list of topics for a sponsor and returns the result to the client.
 * @param {*} req - The request object containing the user login token in the headers and any necessary query parameters.
 * @param {*} res - The response object to send back to the client with the result of retrieving the sponsor topic list or an error message.
 * @returns {Object} - An object containing the status code and response message with the list of sponsor topics or an error message if the operation fails.
 */
exports.getSponsorTopicList = async (req, res) => {
  try {
    const result = await sponsorService.getSponsorTopicList({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getSponsorTopicList:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}