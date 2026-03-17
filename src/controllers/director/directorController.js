/*
 * @Author: vishal shinde
 * @Date: 2026-02-16 22:50:03
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-27 11:37:33
 * @Description: this is director controller file which will handle all the business logic related to director
 */

/**
 * @param {*} req - Express request object
 * @param {*} res - Express response object
 * @return {*} : JSON response with status code
 * @description: this function will handle the director login operation and return the response to the client,
 *  it will validate the request body and call the service function to perform the login operation, and return the response to the client
 *
 * @route POST /api/v1/director/login
 * @access Public
 */

const directorService = require("../../services/director/directorService");

exports.loginDirector = async (req, res) => {
  try {
    const result = await directorService.directorLogin(req.body);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in directorLogin:", error);

    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @Author: Abhishek Aringale
 * @Date: 2026-02-17
 * @LastEditors: Abhishek Aringale
 * @Description: Handles director logout request.
 * Extracts the Bearer token from the Authorization header,
 * validates the active session via service layer,
 * and clears the stored login token from the database.
 *
 * @route POST /api/v1/director/logout
 * @access Private (JWT required)
 *
 * @param {Object} req - Express request object
 * @param {Object} req.headers - Contains authorization header with Bearer token
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with appropriate status code
 */

exports.directorLogout = async (req, res) => {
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

    const result = await directorService.logoutDirector(userLoginToken);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("directorLogout ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: error.message || "Internal server error",
    });
  }
};

/*
 * @Author: Abhishek Aringale
 * @Date: 2026-02-19
 */
exports.directorDetails = async (req, res) => {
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

    const result = await directorService.getDirectorDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getDirectorDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: error.message || "Internal server error",
    });
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-04 10:53:58
 */

exports.updateDirectorProfile = async (req, res) => {
  try {
    const result = await directorService.updateDirectorProfile({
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

exports.updateDirectorProfilePic = async (req, res) => {
  try {
    const result = await directorService.updateDirectorProfilePic({
      userLoginToken: req.headers.authorization,
      file: req.file,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("updateDirectorProfilePic Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
};

/**
 * @author: vishal shinde
 * @description: this function will handle the forget password operation for director, 
 * it will validate the request body and call the service function to perform the forget password operation, and return the response to the client
 *
 * @route POST /api/v1/director/forgetPassword
 * @access Public
 
 * @param {Object} req - Express request object
 * @param {Object} req.body - JSON object containing the director's email for which the OTP needs to be sent
 * @param {string} req.body.email - Director email address
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with status and message 
 * 
 */

// forget password controller for director
exports.forgetPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || email.trim() === "") {
      return res.status(400).json({
        status: "false",
        message: "Email is required",
      });
    }
    const result = await directorService.forgetDirectorPassword(email);
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in forgetPassword:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @author Abhijit Suryawanshi
 * @Date: 2026-02-25
 *
 *  */

exports.endTopic = async (req, res) => {
  try {
    const result = await directorService.endTopic({
      topicId: req.body.topicId,
      userLoginToken: req.headers.authorization,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Controller Error:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Something went wrong",
    });
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-25
 * @description: this function will handle the end contest operation by director
 * @route POST /api/v1/director/endContest
 * @access Private
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with status code
 */
exports.endContest = async (req, res) => {
  try {
    const { contestId } = req.body;
    if (!contestId) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      });
    }

    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.endContest({
      contestId,
      userLoginToken,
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
 * @title Retrieves presenter chat messages based on a specific topic.
 * @description This function handles the GET request to fetch presenter chat messages for a given topic. It validates the user's authentication token, extracts the topic ID from the query parameters, and calls the service layer to retrieve the chat messages. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the topic ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and presenter chat messages or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-25
 */
exports.getPresenterChatByTopic = async (req, res) => {
  try {
    const { topicId } = req.query;
    const userLoginToken = req.headers.authorization;

    if (!topicId || !userLoginToken) {
      return res.status(400).json({
        status: "false",
        message: "Topic ID and User Login Token are required",
      });
    }

    const result = await directorService.getPresenterChatByTopic({
      topicId,
      userLoginToken,
    });

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getPresenterChatByTopic:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @title Retrieves the list of winners from previous contests.
 * @description This function handles the GET request to fetch the list of winners from previous contests. It validates the user's authentication token and calls the service layer to retrieve the winner list. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and winner list or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-25
 */
exports.getPreviousContestWinnerList = async (req, res) => {
  try {
    const userLoginToken = req.headers.authorization;

    if (!userLoginToken) {
      return res.status(400).json({
        status: "false",
        message: "User Login Token is required",
      });
    }

    const result = await directorService.getPreviousContestWinnerList({
      userLoginToken,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getPreviousContestWinnerList:", error);
    return res.status(500).json({
      status: "false",
      message: "Internal server error",
    });
  }
};

/**
 * @title Retrieves details of a specific topic based on the topic ID.
 * @description This function handles the GET request to fetch details of a specific topic. It validates the user's authentication token, extracts the topic ID from the query parameters, and calls the service layer to retrieve the topic details. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the topic ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and topic details or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-25
 */
exports.getTopicDetails = async (req, res) => {
  try {
    const { topicId } = req.query;
    const userLoginToken = req.headers.authorization;

    if (!topicId || !userLoginToken) {
      return res.status(400).json({
        status: "false",
        message: "Topic ID and User Login Token are required",
      });
    }

    const result = await directorService.getTopicDetails({
      topicId,
      userLoginToken,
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

/**
 * @title getAudioList
 * @description This function retrieves the list of audio records based on the provided audio type. It validates the user's login token and checks whether the user exists. If valid, it fetches all active audio records for the specified audio type and returns the formatted response including audio icon and audio file URLs.
 * @param {Object} payload - The request payload containing the user login token and audio type
 * @param {string} payload.userLoginToken - The login token of the user
 * @param {string} payload.audioType - The type of audio (e.g., small, large) used to filter the audio records
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the audio list or an error message if the operation fails
 *
 * @author Abhijit Suryawanshi
 * @date 2026-02-26
 */

exports.getAudioList = async (req, res) => {
  try {
    const payload = {
      userLoginToken: req.headers.authorization,
      audioType: req.body.audioType,
    };

    const result = await directorService.getAudioList(payload);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("AudioList Error:", error);

    return res.status(error.statusCode || 500).json({
      title: "Server Error",
      message: error.message || "Something went wrong",
    });
  }
};
/**
 * @author Abhishek Aringale
 * @date 2026-02-25
 * @function getActivePresenterDetails
 * @description
 * Returns active presenter details for authenticated director.
 * @route POST /director/getActivePresenterDetails
 * @access Private (Director Only)
 */

exports.getActivePresenterDetails = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.activePresenterDetails(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getActivePresenterDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Allows a director to join a contest by providing the contest ID.
 * @description This function handles the POST request for a director to join a contest. It validates the presence of the authorization token and contest ID in the request, extracts the token, and calls the service layer to perform the join operation. The response is then sent back to the client with the appropriate status code and message.
 * @param {*} req - Express request object containing the contest ID in the body and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and message indicating the result of the join operation
 *
 * @auther vishal shinde
 * @date  2026-02-25
 **/

exports.joinContest = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !req.body.contestId) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Authorization token and contestId are required",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const { contestId } = req.body;

    const result = await directorService.joinContestService(
      userLoginToken,
      contestId,
    );

    return res.json({
      status: "true",
      chatroom_id: result.chatroom_id,
      title: "Update Success",
      message: "Contest Joined Successfully",
    });
  } catch (error) {
    if (error.statusCode === 401) {
      return res.sendStatus(401);
    }

    console.error("Join contest Error", error);

    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * @title Allows a director to save chat messages for a specific topic.
 * @description This function handles the POST request for a director to save chat messages. It validates the presence of the authorization token, topic ID, and chat messages in the request, extracts the token, and calls the service layer to perform the save operation. The response is then sent back to the client with the appropriate status code and message.
 *
 * @param {*} req - Express request object containing the topic ID and chat messages in the body and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and message indicating the result of the save operation
 *
 * @author vishal shinde
 * @date 2026-02-25
 */

exports.saveChat = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Authorization token is required",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const { topicId, chatMessages } = req.body;

    if (!topicId || !chatMessages) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Topic ID and chat messages are required",
      });
    }

    const result = await directorService.saveChatService(
      userLoginToken,
      topicId,
      chatMessages,
    );
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    if (error.statusCode === 401) {
      return res.sendStatus(401);
    }
    console.error("Save chat Error", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-26
 * @description: this function will handle the request to retrieve contests with winners for the current month
 * @route POST /api/v1/director/getCurrentMonthWinners
 * @access Private
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with contest list
 */
exports.getCurrentMonthWinners = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.getCurrentMonthWinners({
      userLoginToken,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("Error in getCurrentMonthWinners controller:", error);
    return res.status(500).json({
      title: "Server Error",
      message: "Internal server error",
    });
  }
};

/**
 * @title Allows a director to save chat messages between the director and the presenter for a specific topic.
 * @description This function handles the POST request for a director to save chat messages between the director and the presenter. It validates the presence of the authorization token, topic ID, presenter ID, and chat messages in the request, extracts the token, and calls the service layer to perform the save operation. The response is then sent back to the client with the appropriate status code and message.
 * @param {*} req - Express request object containing the topic ID, presenter ID, and chat messages in the body and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and message indicating the result of the save operation
 *
 * @author vishal shinde
 * @date 2026-02-26
 * */

exports.saveDirectorPresenterChat = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Authorization token is required",
      });
    }
    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const { topicId, presenterId, chatMessages } = req.body;

    if (!topicId || !presenterId || !chatMessages) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Topic ID, Presenter ID, and chat messages are required",
      });
    }
    const result = await directorService.saveDirectorPresenterChatService(
      userLoginToken,
      topicId,
      presenterId,
      chatMessages,
    );
    return res.status(200).json(result);
  } catch (error) {
    console.error("Save director presenter chat Error:", error);
    return res.status(error.statusCode || 500).json({
      status: "false",
      title: error.title || "Error",
      message: error.message || "Internal Server Error",
    });
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-27
 * @description: Handles the reset password request for a director.
 * Uses token-based authentication (via verifyToken middleware) to identify the director.
 *
 * @route POST /api/v1/director/resetPassword
 * @access Private (JWT required)
 *
 * @param {Object} req - Express request object
 * @param {Object} req.body - JSON body containing the new password
 * @param {string} req.body.password - New password to set
 * @param {Object} res - Express response object
 * @returns {Promise<void>} Returns JSON response with status code
 */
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
    const result = await directorService.resetDirectorPassword({
      userLoginToken,
      newPassword: req.body.password,
    });

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("resetPassword ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment",
    });
  }
};

/**
 * @title Retrieves the list of questions for a specific topic.
 * @description This function handles the GET request to fetch the list of questions for a given topic. It validates the user's authentication token, extracts the topic ID from the query parameters, and calls the service layer to retrieve the questions. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the topic ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and list of questions or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-26
 */
exports.getTopicQuestions = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const topicId = req.query.topicId;

    if (
      !topicId ||
      topicId.trim() === "" ||
      isNaN(topicId) ||
      parseInt(topicId, 10) <= 0
    ) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Invalid topicId",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.getTopicQuestions({
      topicId: parseInt(topicId, 10),
      userLoginToken: userLoginToken,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getTopicQuestions ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Retrieves the list of topics associated with a specific contest.
 * @description This function handles the GET request to fetch the list of topics for a given contest. It validates the user's authentication token, extracts the contest ID from the query parameters, and calls the service layer to retrieve the topics. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the contest ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and list of topics or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-26
 */
exports.getTopicsByContestId = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const contestId = req.query.contestId;

    if (
      !contestId ||
      contestId.trim() === "" ||
      isNaN(contestId) ||
      parseInt(contestId, 10) <= 0
    ) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Invalid contestId",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.getTopicsByContestId({
      contestId: parseInt(contestId, 10),
      userLoginToken: userLoginToken,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getTopicsByContestId ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Retrieves details of the upcoming quiz contest.
 * @description This function handles the GET request to fetch details of the upcoming quiz contest. It validates the user's authentication token and calls the service layer to retrieve the quiz details. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and upcoming quiz details or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-26
 */
exports.getUpcomingQuizDetails = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }
    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.getUpcomingQuizDetails({
      userLoginToken,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getUpcomingQuizDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Retrieves the list of winners for selection in a specific topic.
 * @description This function handles the GET request to fetch the list of winners for selection in a given topic. It validates the user's authentication token, extracts the topic ID from the query parameters, and calls the service layer to retrieve the winner selection list. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the topic ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and winner selection list or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-27
 */
exports.getWinnerSelectionList = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const topicId = req.query.topicId;

    if (
      !topicId ||
      topicId.trim() === "" ||
      isNaN(topicId) ||
      parseInt(topicId, 10) <= 0
    ) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Invalid topicId",
      });
    }

    const result = await directorService.getWinnerSelectionList({
      userLoginToken,
      topicId: parseInt(topicId, 10),
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getWinnerSelectionList ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Allows a director to kick a player from a specific topic.
 * @description This function handles the POST request for a director to kick a player from a topic. It validates the presence of the authorization token, topic ID, and player username in the request, extracts the token, and calls the service layer to perform the kick operation. The response is then sent back to the client with the appropriate status code and message.
 * @param {*} req - Express request object containing the topic ID, player username, reason for kicking, and chat details in the body, as well as the user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and success message or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-27
 */
exports.kickPlayer = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const { topicId, playerUsername, reason, chatDetails } = req.body;

    if (!topicId || !playerUsername || playerUsername.trim() === "") {
      return res.status(400).json({
        title: "Validation Error",
        message: "topicId and playerUsername are required",
      });
    }

    const result = await directorService.kickPlayer({
      userLoginToken,
      topicId: parseInt(topicId, 10),
      playerUsername: playerUsername.trim(),
      reason: reason ? reason.trim() : "Kicked by director",
      chatDetails: Array.isArray(chatDetails) ? chatDetails : null,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("kickPlayer ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Allows a director to start a specific topic.
 * @description This function handles the POST request for a director to start a topic. It validates the presence of the authorization token and topic ID in the request, extracts the token, and calls the service layer to perform the start operation. The response is then sent back to the client with the appropriate status code and message.
 * @param {*} req - Express request object containing the topic ID in the body, and the user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and success message or error message
 *
 * @author: Saikat Roy
 * @date: 2026-02-27
 */
exports.startTopic = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;
    const { topicId } = req.body;

    if (!topicId) {
      return res.status(400).json({
        title: "Validation Error",
        message: "topicId is required",
      });
    }

    const result = await directorService.startTopic({
      userLoginToken,
      topicId: parseInt(topicId, 10),
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("startTopic ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Retrieves details of a specific contest that the director has joined.
 * @description This function handles the GET request to fetch details of a specific contest that the director has joined. It validates the user's authentication token, extracts the contest ID from the query parameters, and calls the service layer to retrieve the contest details. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the contest ID and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and contest details or error message
 *
 * @author: Saikat Roy
 * @date 2026-02-27
 */
exports.getJoinedContestDetails = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const contestId = req.query.contestId;

    if (
      !contestId ||
      contestId.trim() === "" ||
      isNaN(contestId) ||
      parseInt(contestId, 10) <= 0
    ) {
      return res.status(400).json({
        title: "Validation Error",
        message: "Invalid contestId",
      });
    }

    const result = await directorService.getJoinedContestDetails({
      userLoginToken,
      contestId: parseInt(contestId, 10),
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getJoinedContestDetails ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Retrieves the list of contests that the director has joined.
 * @description This function handles the GET request to fetch the list of contests that the director has joined. It validates the user's authentication token and calls the service layer to retrieve the list of joined contests. The response is then sent back to the client with the appropriate status code and data.
 * @param {*} req - Express request object containing the user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and list of joined contests or error message
 *
 * @author: Saikat Roy
 * @date 2026-02-27
 */
exports.getJoinedContests = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        title: "Unauthorized",
        message: "We are unable to process the request at the moment",
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    const result = await directorService.getJoinedContests({
      userLoginToken,
      ...req.query,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getJoinedContests ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};
/**
 * @author Abhishek Aringale
 * @date 2026-02-26
 * @function getDirectorChatTemplates
 * @description
 * Fetches all predefined chat templates for director.
 *
 * @route POST /director/chatTemplates
 * @access Private
 */

exports.getDirectorChatTemplates = async (req, res) => {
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

    const result = await directorService.directorChatTemplates(userLoginToken);

    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("getDirectorChatTemplates ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
};

/**
 * @title Allows a director to select a winner for a specific topic.
 * @description This function handles the POST request for a director to select a winner for a topic. It validates the presence of the authorization token, topic ID, and winner details in the request, extracts the token, and calls the service layer to perform the winner selection operation. The response is then sent back to the client with the appropriate status code and message.
 * @param {*} req - Express request object containing the topic ID, winner details in the body, and user login token in the headers
 * @param {*} res - Express response object used to send the JSON response back to the client
 * @returns {Object} JSON response with status code and success message or error message
 * 
 * @author: Saikat Roy
 * @date: 2026-03-06
 */
exports.selectWinner = async (req, res) => {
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
      
    const result = await directorService.selectWinner({
      userLoginToken,
      ...req.body,
    });
    return res.status(result.statusCode).json(result.response);
  } catch (error) {
    console.error("selectWinner ERROR =>", error);
    return res.status(500).json({
      title: "Server Error",
      message: "An unexpected error occurred",
    });
  }
}