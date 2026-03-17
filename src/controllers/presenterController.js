/*
 * @Author: Saikat Roy Saikat@novaklickglobal.com
 * @Date: 2026-02-12 12:53:55
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-24 16:09:53
 * @FilePath: \blackbuck-main-server\src\controllers\presenterController.js
 * @Description: Presenter controller for handling presenter related operations
 */

const presenterService = require("../services/presenterService");
const contestService = require("../services/player/contestService");

/**
 * Presenter Login Controller
 * Handles the presenter login request and returns appropriate response
 * @param {Object} req - The request object containing login credentials
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 */
exports.presenterLogin = async (req, res) => {
  try {
    const result = await presenterService.presenterLogin(req.body);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in presenterLogin:", error);

    return res.status(500).json({
      status: "false",
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * Get Presenter Details Controller
 * Handles the request to fetch presenter details and returns appropriate response
 * @param {Object} req - The request object containing authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and presenter details
 */
exports.getPresenterDetails = async (req, res) => {
  try {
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

    const result = await presenterService.getPresenterDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getPresenterDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * Forget Password Send OTP Controller
 * Handles the request to send OTP for forget password and returns appropriate response
 * @param {Object} req - The request object containing email
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 */
exports.forgetPasswordSendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        status: false,
        title: "Validation Error",
        message: "Email is required",
      });
    }
    const result = await presenterService.forgetPasswordSendOtp({ email });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("forgetPasswordSendOtp Error:", error);

    return res.status(500).json({
      status: false,
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * Presenter OTP Verification Controller
 * Handles the request to verify OTP for presenter operations and returns appropriate response
 * @param {Object} req - The request object containing email and OTP
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 */
exports.presenterOtpVerification = async (req, res) => {
  try {
    const result = await presenterService.otpVerify(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in presenterOtpVerification:", error);

    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}

/**
 * Reset Password Controller
 * Handles the request to reset presenter password and returns appropriate response
 * @param {Object} req - The request object containing email, OTP and new password
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 */
exports.resetPassword = async (req, res) => {
  try {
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

    const result = await presenterService.resetPassword({
      ...req.body,
      userLoginToken,
    });

    // Return the response with appropriate status code
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("resetPassword ERROR =>", error);
    // Return server error
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * Update Profile Controller
 * Handles the request to update presenter profile details and returns appropriate response
 * @param {Object} req - The request object containing profile details and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 * Note: This is a placeholder function. Implementation is pending.
 */
exports.updateProfile = async (req, res) => {
  try {
    const result = await presenterService.updateProfile({
      ...req.body,
      userLoginToken: req.headers.authorization,
    });

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: error.message,
    });
  }
}

/**
 * Update Profile Picture Controller
 * Handles the request to update presenter profile picture and returns appropriate response
 * @param {Object} req - The request object containing profile picture file and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and message
 */
exports.updateProfilePic = async (req, res) => {
  try {
    const result = await presenterService.updateProfilePic({
      userLoginToken: req.headers.authorization,
      file: req.file,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("updateProfilePic Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**
 * Get Audio List By Type Controller
 * Handles the request to get audio list by type for presenter and returns appropriate response
 * @param {Object} req - The request object containing type query parameter and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and audio list
 */
exports.getAudioListByType = async (req, res) => {
  try {
    const result = await presenterService.getAudioListByType({
      userLoginToken: req.headers.authorization,
      type: req.query.type,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getAudioListByType Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**
 * Get Topic Details Controller
 * Handles the request to get topic details for presenter and returns appropriate response
 * @param {Object} req - The request object containing topicId query parameter and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and topic details
 */
exports.getTopicDetails = async (req, res) => {
  try {
    const result = await presenterService.getTopicDetails({
      userLoginToken: req.headers.authorization,
      topicId: req.query.topicId,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getTopicDetails Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**
 * Get Topic Questions Controller
 * Handles the request to get topic questions for presenter and returns appropriate response
 * @param {Object} req - The request object containing topicId query parameter and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and topic questions list
 */
exports.getTopicQuestions = async (req, res) => {
  try {
    const result = await presenterService.getTopicQuestions({
      userLoginToken: req.headers.authorization,
      topicId: req.query.topicId,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getTopicQuestions Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**
 * Get Topics By Contest ID Controller
 * Handles the request to get topics by contest ID for presenter and returns appropriate response
 * @param {Object} req - The request object containing contestId query parameter and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and topics list
 */
exports.getTopicsByContestId = async (req, res) => {
  try {
    const result = await presenterService.getTopicsByContestId({
      userLoginToken: req.headers.authorization,
      contestId: req.query.contestId,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getTopicsByContestId Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**
 * Get Upcoming Quiz Details Controller
 * Handles the request to get upcoming quiz details for presenter and returns appropriate response
 * @param {Object} req - The request object containing authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and upcoming quiz details
 */
exports.getUpcomingQuizDetails = async (req, res) => {
  try {
    const result = await presenterService.getUpcomingQuizDetails();
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getUpcomingQuizDetails Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
}

/**   
 * @auther vishal shinde
 * @description: Get presenter contest details controller
 * 
 * @route POST /presenter/getPresenterContestDetails
 * @desc Get presenter contest details
 * @access Private
 * 
 * @param {Object} req - The request object containing contestId in body and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - JSON response with status and presenter contest details
 * 
 */

exports.getPresenterContestDetails = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "Invalid or missing authorization token",
      });
    }

    const userLoginToken = authHeader.split(" ")[1];
    const { contestId } = req.body;

    if (!contestId) {
      return res.status(400).json({
        title: "Validation Error",
        message: "contestId is required",
      });
    }

    // Check userType (coming from your verifyToken middleware)
    // if (!req.player || req.player.userType !== "presenter") {
    //   return res.status(403).json({
    //     title: "Access Denied",
    //     message: "Only presenters are allowed to access this API",
    //   });
    // }

    const result = await presenterService.getPresenterContestDetails({
      userLoginToken,
      contestId,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getPresenterContestDetails Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
};

/**
 * Allows a presenter to join a specific contest by providing the necessary details such as contest ID and user login token. Validates the input and checks if the presenter is eligible to join the contest before processing the request.
 * @param {*} req - The request object containing the contest ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the presenter join contest result or error message.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of the presenter joining the contest, along with any relevant details or error information.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.presenterJoinContest = async (req, res) => {
  try {
    const result = await contestService.presenterJoinContest({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in presenterJoinContest:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
}
