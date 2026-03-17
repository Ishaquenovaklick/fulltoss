/*
 * @Author: Vishal Shinde
 * @Date: 2026-02-03 23:16:32
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-25 10:42:38
 * @FilePath: \blackbuck-main-server\src\controllers\playereController.js
 * @Description: player controller file used to handle player related operations
 *
 */

const ChargesMaster = require("../models/ChargeMasterModel");
const Player = require("../models/playerModel");
const playerService = require("../services/playerServices");
const contestService = require("../services/player/contestService");

exports.playerSignUp = async (req, res) => {
  try {
    const result = await playerService.signUpPlayer(req.body, req.user || null);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("playerSignUp ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: error.message,
    });
  }
};

/**
 * @auther Vishal Shinde
 * @description: player login controller to handle player login operation,
 * it will validate the request body and call the service function to perform the login operation,
 * and return the response to the client
 *
 * @route POST /api/v1/player/login
 * @access Public: No authentication required to access this route
 *
 * Note: The login controller validates the request body, calls the service function to perform the login operation, and returns the response to the client.
 * It also handles errors gracefully and returns appropriate status codes and messages.
 *
 * @param {*} req: Express request object containing the login credentials in the body
 * @param {*} res: Express response object used to send the response back to the client
 * @returns {Promise<void>} Returns a JSON response with status code and message indicating the result of the login operation
 *
 */
exports.playerLogin = async (req, res) => {
  try {
    const result = await playerService.loginPlayer(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in playerLogin:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

// Reset Password controller to handle reset password operation for player
exports.resetPassword = async (req, res) => {
  try {
    // Get authenticated user from token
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

    // Pass token and new password
    const result = await playerService.resetPassword({
      userLoginToken,
      newPassword: req.body.password, // Rename to be clear
    });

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

// Share App controller to handle app sharing operation for player
exports.shareApp = async (req, res) => {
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

    const result = await playerService.shareApp({ userLoginToken });

    // Handle 401 - PHP sends just status code with NO JSON
    if (result.statusCode === 401) {
      return res.status(401).end(); // No JSON, just 401 status
    }

    // Return the response with appropriate status code
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("shareApp ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/*
 * @Author: Abhishek Aringale Abhishekaringale@novaklickglobal.com
 * @Description: logout player controller to handle player logout operation
 */

exports.playerLogout = async (req, res) => {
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

    const result = await playerService.logoutPlayer(userLoginToken);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("playerLogout ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Something went wrong",
    });
  }
};

exports.PlayerDetails = async (req, res) => {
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

    const result = await playerService.getPlayerDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getPlayerDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/*
 * @Author: Abhishek Aringale Abhishekaringale@novaklickglobal.com
 * @Description: request account delete controller to handle player account deletion request operation. make is_delete=1 in database
 */
exports.requestAccountDelete = async (req, res) => {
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
    const result = await playerService.requestAccountDelete({
      userLoginToken,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * Retrievess a chat ID between the authenticated player and another user.
 * Validates the authorization token and request payload before processing.
 *
 * @param {Object} req - The request object containing authorization header and receiver details in the body.
 * @param {Object} res - The response object used to send the result back to the client.
 * @returns {Object} - An object containing the status code and response with chat ID details or error message.
 *
 * @author Abhishek Aringale
 * @date 2026-02-23
 */

exports.getContestChatroom = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const { contestId } = req.body;
    if (!authHeader || !contestId) {
      return res.status(400).json({
        title: "Server Error",
        message: "we are unable to process the request at the moment",
      });
    }
    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await playerService.contestChatroom(
      userLoginToken,
      contestId,
    );
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("GetContestChatroom ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**

 * @route POST /api/player/forget-password/send-otp
 * @access Public
 * 
 * @param {Object} req - Express request object
 * @param {Object} req.body : JSON object containing the player's email address for which the OTP needs to be sent
 * @param {string} req.body.email - Player email address
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with status and message
 * 
 * @author Vishal Shinde
 * @description This controller validates the email input, calls the service to send OTP, and handles errors gracefully.
 *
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
    const result = await playerService.sendForgetPasswordOtp({ email });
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

/*
 * @Author: Abhijit Suryawanshi Abhijitsuryawanshi@novaklickglobal.com
 * @Date: 2026-02-04 10:53:58
 */
exports.updatePlayerProfile = async (req, res) => {
  try {
    const result = await playerService.updatePlayerProfile({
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
};
exports.updatePlayerPic = async (req, res) => {
  try {
    const result = await playerService.updatePlayerPic({
      userLoginToken: req.headers.authorization,
      file: req.file,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("updatePlayerPic Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
};
exports.playerOtpVerification = async (req, res) => {
  try {
    const result = await playerService.otpVerify(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in playerOtpVerification:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Buffers an ad view for a given ad ID by incrementing the total_views count in the database.
 * Validates the input and checks if the ad exists before updating.
 * @param {Object} req - The request object containing type query parameter and authorization header
 * @param {Object} res - The response object to send the response back to client
 * @return {Object} - An object containing the status code and response message indicating success or failure of the operation.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.bufferingAdViews = async (req, res) => {
  try {
    const result = await playerService.bufferingAdViews(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in bufferingAdViews:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Checks if the player has any pending prize claims and returns the status.
 * Validates the player's login token and retrieves any pending claims from the database, returning relevant contest details if applicable.
 * @param {Object} req - The request object containing the userLoginToken in the headers.
 * @param {Object} res - The response object to send back to the client.
 * @return {Object} - An object containing the status code and response message indicating whether there are pending claims or not, along with relevant contest details if applicable.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.checkPendingPrizeClaim = async (req, res) => {
  try {
    const result = await playerService.checkPendingPrizeClaim({
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in checkPendingPrizeClaim:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Checks if the player exists based on social login details and returns the player information.
 * @param {Object} req - The request object containing social login details in the body.
 * @param {Object} res - The response object to send back to the client.
 * @return {Object} - An object containing the status code and response message indicating whether the player exists or not, along with player information if applicable.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.checkPlayerSocialLogin = async (req, res) => {
  try {
    const result = await playerService.checkPlayerSocialLogin(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in checkPlayerSocialLogin:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Eliminates a player from the topic based on the provided player ID and topic ID.
 * @param {Object} req - The request object containing the player ID and topic ID in the body, along with the user login token in the headers.
 * @param {Object} res - The response object to send back to the client.
 * @return {Object} - An object containing the status code and response message indicating whether the player was successfully eliminated or not.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.eliminatePlayer = async (req, res) => {
  try {
    const result = await playerService.eliminatePlayer({
      ...req.body,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in eliminatePlayer:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Ends a contest for a given topic ID and performs necessary cleanup and prize distribution.
 * @param {*} req - The request object containing the topic ID and user login token in the body and headers respectively.
 * @param {*} res - The response object to send back to the client with the result of the operation.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of ending the contest.
 * @author Saikat Roy
 * @date 2026-02-19
 */
exports.endContest = async (req, res) => {
  try {
    const result = await playerService.endContest({
      ...req.body,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in endContest:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @route GET /api/v1/player/getKickedDetails
 * @desc Get details if the player is kicked
 * @access Private
 * @author Sanket Dhengre
 * @date 2026-02-23
 */
exports.getKickedDetails = async (req, res) => {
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

    const result = await playerService.getKickedDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getKickedDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

// charge master controller to get the charges for the contest

/**
 * @author vishal shinde
 * @description This controller retrieves all quiz charges from the database and returns them in the response. It handles errors gracefully and returns appropriate status codes and messages based on the result of the operation.
 *
 * @route GET /api/player/get-charges
 * @access Public: No authentication required to access this route
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns a JSON response with status, message, and data containing quiz charges if found, or an error message if not found or if there is a server error.
 *
 */
exports.getQuizCharges = async (req, res) => {
  try {
    const result = await playerService.getAllQuizCharges();

    if (!result || Object.keys(result).length === 0) {
      return res.status(404).json({
        status: false,
        message: "No quiz charges found",
      });
    }
    return res.status(200).json({
      status: true,
      message: "Quiz charges retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error in getQuizCharges:", error);

    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
};

/**
 * @route GET /api/v1/player/getPresenterContests
 * @desc Get presenter contests
 * @access Private
 */
exports.getPresenterContests = async (req, res) => {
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

    const sortBy = req.query.sortBy;

    const result = await playerService.getPresenterContests(
      userLoginToken,
      sortBy,
    );

    if (result.statusCode === 200) {
      return res.status(200).json(result.response);
    }
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getPresenterContests ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * @author Abhishek Aringale
 * @date 2026-02-23
 * @function getMonthlyPresenterContestsWinners
 * @description
 * Handles the API request to fetch all contests for the logged-in presenter
 * for the current month where topics were played with status = 2.
 *s @route POST /player/monthlyPresenterContestsWinners
 * @access Private (JWT Required)
 */
exports.getMonthlyPresenterContestsWinners = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(400).json({
        title: "Server Error",
        message: "Authorization token is required",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result =
      await playerService.monthlyPresenterContestsWinners(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getMonthlyPresenterContestsWinners ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-23
 *
 * @summary
 * Handles request to fetch joined contest details for a user,
 * including topics, winners, prizes, images, and claim status.
 *
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request payload
 * @param {string} req.body.userLoginToken - User authentication token
 * @param {number} req.body.contestId - Contest ID to retrieve joined details
 * @param {Object} res - Express response object
 *
 * @returns {JSON} Returns joined contest details or error response
 */

exports.getJoinedContestDetails = async (req, res) => {
  try {
    const payload = {
      userLoginToken: req.headers.authorization,
      contestId: req.body.contestId,
    };

    if (!payload.userLoginToken || !payload.contestId) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Token and contestId are required",
      });
    }

    const data = await playerService.getJoinedContestDetails(payload);

    return res.status(data.statusCode).json(data.response);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-24
 * * @param {string} req.body.userLoginToken - User authentication token
 * @description
 * Fetches the most recent completed contest (before today)
 * and returns topic-wise winner details for that contest.
 */

exports.getPreviousContestWinners = async (req, res) => {
  try {
    const userLoginToken = req.headers.authorization;

    if (!userLoginToken) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }
    const data = await playerService.getPreviousContestWinners(userLoginToken);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || "Internal Server Error",
    });
  }
};

/**
 * @route GET /api/v1/player/getKickedDetails
 * @desc Get details if the player is kicked
 * @access Private
 */
exports.getKickedDetails = async (req, res) => {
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

    const result = await playerService.getKickedDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getKickedDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

// charge master controller to get the charges for the contest

/**
 * @author vishal shinde
 * @description This controller retrieves all quiz charges from the database and returns them in the response. It handles errors gracefully and returns appropriate status codes and messages based on the result of the operation.
 *
 * @route GET /api/player/get-charges
 * @access Public: No authentication required to access this route
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns a JSON response with status, message, and data containing quiz charges if found, or an error message if not found or if there is a server error.
 *
 */
exports.getQuizCharges = async (req, res) => {
  try {
    const result = await playerService.getAllQuizCharges();

    if (!result || Object.keys(result).length === 0) {
      return res.status(404).json({
        status: false,
        message: "No quiz charges found",
      });
    }
    return res.status(200).json({
      status: true,
      message: "Quiz charges retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error in getQuizCharges:", error);

    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
};

/**
 * @route GET /api/v1/player/getPresenterContests
 * @desc Get presenter contests
 * @access Private
 */
exports.getPresenterContests = async (req, res) => {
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

    const sortBy = req.query.sortBy;

    const result = await playerService.getPresenterContests(
      userLoginToken,
      sortBy,
    );

    if (result.statusCode === 200) {
      return res.status(200).json(result.response);
    }
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getPresenterContests ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-23
 *
 * @summary
 * Handles request to fetch joined contest details for a user,
 * including topics, winners, prizes, images, and claim status.
 *
 * @param {Object} req - Express request object
 * @param {Object} req.body - Request payload
 * @param {string} req.body.userLoginToken - User authentication token
 * @param {number} req.body.contestId - Contest ID to retrieve joined details
 * @param {Object} res - Express response object
 *
 * @returns {JSON} Returns joined contest details or error response
 */

exports.getJoinedContestDetails = async (req, res) => {
  try {
    const payload = {
      userLoginToken: req.headers.authorization,
      contestId: req.body.contestId,
    };

    if (!payload.userLoginToken || !payload.contestId) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Token and contestId are required",
      });
    }

    const data = await playerService.getJoinedContestDetails(payload);

    return res.status(data.statusCode).json(data.response);
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-24
 * * @param {string} req.body.userLoginToken - User authentication token
 * @description
 * Fetches the most recent completed contest (before today)
 * and returns topic-wise winner details for that contest.
 */

exports.getPreviousContestWinners = async (req, res) => {
  try {
    const userLoginToken = req.headers.authorization;

    if (!userLoginToken) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }
    const data = await playerService.getPreviousContestWinners(userLoginToken);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || "Internal Server Error",
    });
  }
};

/**
 * Retrieves detailed information about a specific topic, including its status, participants, and related media.
 * @param {*} req - The request object containing the topic ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the topic details or error message.
 * @returns {Object} - An object containing the status code and response message with the topic details or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getTopicDetails = async (req, res) => {
  try {
    const result = await contestService.getTopicDetails({
      topicId: req.query.topicId,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getTopicDetails:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};
5;
/**
 * Retrieves detailed information about a specific topic, including its status, participants, and related media.
 * @param {*} req - The request object containing the topic ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the topic questions or error message.
 * @returns {Object} - An object containing the status code and response message with the topic questions or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getTopicQuestions = async (req, res) => {
  try {
    const result = await contestService.getTopicQuestions({
      topicId: req.query.topicId,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getTopicQuestions:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the list of topics for a specific contest, including topic details and status.
 * @param {*} req - The request object containing the contest ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the list of topics or error message.
 * @returns {Object} - An object containing the status code and response message with the list of topics or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getTopicsByContestId = async (req, res) => {
  try {
    const result = await contestService.getTopicsByContestId({
      contestId: req.query.contestId,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getTopicsByContestId:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the details of upcoming quizzes, including quiz information, schedule, and related media.
 * @param {*} req - The request object containing the user login token in the headers.
 * @param {*} res - The response object to send back to the client with the upcoming quiz details or error message.
 * @returns {Object} - An object containing the status code and response message with the upcoming quiz details or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getUpcomingQuizDetails = async (req, res) => {
  try {
    const result = await contestService.getUpcomingQuizDetails({
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getUpcomingQuizDetails:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the list of contests that the user has joined, including contest details and participation status.
 * @param {*} req - The request object containing the user login token in the headers.
 * @param {*} res - The response object to send back to the client with the user joined contests or error message.
 * @returns {Object} - An object containing the status code and response message with the user joined contests or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getUserJoinedContests = async (req, res) => {
  try {
    const result = await contestService.getUserJoinedContests({
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getUserJoinedContests:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Retrieves the list of winners for a specific contest, including winner details and prize information.
 * @param {*} req - The request object containing the contest ID in the query parameters and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the winner selection list or error message.
 * @returns {Object} - An object containing the status code and response message with the winner selection list or error information.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getWinnerSelectionList = async (req, res) => {
  try {
    const result = await contestService.getWinnerSelectionList({
      userLoginToken: req.headers.authorization,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getWinnerSelectionList:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Allows a user to join a contest by providing the necessary details such as contest ID and user login token. Validates the input and checks if the user is eligible to join the contest before processing the request.
 * @param {*} req - The request object containing the contest ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the join contest result or error message.
 * @return {Object} - An object containing the status code and response message indicating the success or failure of joining the contest, along with any relevant details or error information.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.joinContest = async (req, res) => {
  try {
    const result = await contestService.joinContest({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in joinContest:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Allows a user to join a specific topic within a contest by providing the necessary details such as topic ID and user login token. Validates the input and checks if the user is eligible to join the topic before processing the request.
 * @param {*} req - The request object containing the topic ID in the body and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the join contest topic result or error message.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of joining the contest topic, along with any relevant details or error information.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.joinContestTopic = async (req, res) => {
  try {
    const result = await contestService.joinContestTopic({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in joinContestTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * Allows a user to submit their answers for a specific topic within a contest by providing the necessary details such as topic ID, answers, and user login token. Validates the input and checks if the user is eligible to submit answers for the topic before processing the request.
 * @param {*} req - The request object containing the topic ID and answers in the body, and user login token in the headers.
 * @param {*} res - The response object to send back to the client with the submit topic answers result or error message.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of submitting topic answers, along with any relevant details or error information.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.submitTopicAnswers = async (req, res) => {
  try {
    const result = await contestService.submitTopicAnswers({
      userLoginToken: req.headers.authorization,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in submitTopicAnswers:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @author vishal shinde
 * @description : this is SaveChat controller which will save the chat messages in the database for a specific contest and topic.
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns a JSON response with status and message indicating the success or failure of saving the chat message.
 *
 * @route POST /api/player/saveChat
 * @access Private: Requires authentication token in the request header
 *
 */

exports.saveChat = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        status: "false",
        message: "Authorization header missing",
      });
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const result = await playerService.submitChat({
      userLoginToken: token,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in saveChat:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @author Abhishek Aringale
 * @date 2026-02-25
 * @function unkickRequest
 * @description
 * Handles unkick request submission for a kicked player.
 *
 * @route POST /player/submitUnkickRequest
 * @access Private
 */

exports.unkickRequest = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const { kickId, message } = req.body;

    if (!authHeader || !kickId) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await playerService.unkickRequestPlayer(
      userLoginToken,
      kickId,
      message,
    );

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("unkickRequest ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * Retrieves the prize details for the authenticated player.
 * @desc Validates the user's login token and retrieves the prize information from the database, returning relevant details if applicable.
 * @param {*} req - The request object containing the user login token in the headers and any additional query parameters for filtering or sorting the prize details.
 * @param {*} res - The response object to send back to the client with the prize details or error message.
 * @returns {Object} - An object containing the status code and response message with the prize details or error information.
 * 
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.getMyPrizeDetails = async (req, res) => {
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

    const result = await playerService.getMyPrizeDetails({
      userLoginToken,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getMyPrizeDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
}

/**
 * Retrieves the list of prizes won by the authenticated player, including prize details and claim status.
 * @desc Validates the user's login token and retrieves the list of prizes from the database, returning relevant details if applicable.
 * @param {*} req - The request object containing the user login token in the headers and any additional query parameters for filtering or sorting the prize list.
 * @param {*} res - The response object to send back to the client with the list of prizes or error message.
 * @returns {Object} - An object containing the status code and response message with the list of prizes or error information.
 * 
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.getMyPrizesList = async (req, res) => {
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

    const result = await playerService.getMyPrizesList({
      userLoginToken,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getMyPrizesList ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
}

/**
 * Submits a prize claim for the authenticated player based on the provided prize details and claim information.
 * @desc Validates the user's login token and processes the prize claim request, updating the database accordingly and returning the result of the operation.
 * @param {*} req - The request object containing the user login token in the headers and the prize claim details in the body, such as prize ID, claim information, and any additional required fields.
 * @param {*} res - The response object to send back to the client with the result of the prize claim submission or error message.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of the prize claim submission, along with any relevant details or error information.
 * 
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.submitPrizeClaim = async (req, res) => {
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

    const result = await playerService.submitPrizeClaim({
      userLoginToken,
      ...req.body,
      ...req.files
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("submitPrizeClaim ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
}