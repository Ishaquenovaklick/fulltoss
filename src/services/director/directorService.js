/**
 * @Author: vishal shinde
 * @Date: 2026-02-16 22:50:03
 * @LastEditors: vishal shinde
 * @LastEditTime: 2026-02-16 23:48:51
 * @FilePath: \blackbuck-main-server\src\controllers\directorController\directorController.js
 * @Description: this is director controller file which will handle all the business logic related to director
 */

const DirectorMaster = require("../../models/director/directorModel");
const { generateToken, generateOTP } = require("../../utils/authUtils");
const { hashPassword, comparePassword } = require("../../utils/bcryptUtils");
const { getSignedUrlForS3 } = require("../../utils/s3Utils");
const path = require("path");
const awsConfig = require("../../config/aws");
const topicStatus = require("../../config/topicStatus");

const { uploadToS3 } = require("../../utils/s3Utils");
const sharp = require("sharp");
const QuizContestMaster = require("../../models/quizContestMasterModel");
const QuizContestTopics = require("../../models/quizContestTopicsModel");
const QuizTopicQuestions = require("../../models/quizTopicQuestionsModel");
const QuizQuestionsDificulties = require("../../models/quizQuestionsDificultiesModel");
const PlayersKicked = require("../../models/playersKickedModel");
const AppShare = require("../../models/appShareModel");
const QuizContestPrizeMaster = require("../../models/quizContestPrizeMasterModel");
const PlayerPrizeClaims = require("../../models/playerPrizeClaimsModel");
const { Op, fn, col } = require("sequelize");
const sequelize = require("../../config/dbConnect");
const moment = require("moment");
const {
  TOPIC_COMPLETED,
  TOPIC_CANCELLED,
  TOPIC_SCHEDULED,
  TOPIC_PRIZE_CLAIMED,
} = require("../../config/topicStatus");
const DirectorPresenterChat = require("../../models/director/directorPresenterChatModel");
const PlayerTopicsPlayed = require("../../models/playerTopicsPlayedModel");
const PrizeTemplateMaster = require("../../models/prizeTemplateMasterModel");
const Player = require("../../models/playerModel");
const AudioMaster = require("../../models/audioMasterModel");
const AgoraChatToken = require("../../models/agoraChatTokenModel");
const axios = require("axios");
const { time } = require("console");
const orgName = (process.env.AGORA_ORG_NAME || "").trim();
const appName = (process.env.AGORA_APP_NAME || "").trim();
const chatHost = (process.env.AGORA_CHAT_HOST || "https://a61.chat.agora.io")
  .trim()
  .replace(/\/$/, "");

/**
 *
 * @param {*} req : request object
 * @param {*} res : response object
 * @param {*} next : next middleware function
git * @returns {Promise<void>} : JSON response with status code
 * @description: this function will handle the director login operation and return the response to the client
 * 
 * @route POST /api/v1/director/login
 * @access Public 
 * 
 * Note: The login function validates the request body, 
 * checks the director's credentials, and returns a JWT token upon successful authentication. 
 * It also updates the last login time and FCM token in the database.
 */

const updateLastLoginTimeAndLoginToken = async (userId, data, loginToken) => {
  const updateData = {
    app_login_token: loginToken,
  };

  // SAME AS PHP
  if (data.FCMToken && String(data.FCMToken).trim() !== "") {
    updateData.fcm_token = String(data.FCMToken).trim();
  }

  await DirectorMaster.update(updateData, {
    where: { id: userId },
  });
  return loginToken;
};

// director login function which will handle the director login operation and return the response to the client
exports.directorLogin = async (payload) => {
  try {
    const { username, password } = payload;
    if (!username || !password) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    if (String(username).trim() === "") {
      return {
        statusCode: 400,
        response: {
          title: "Unable to login",
          message: "Please enter a valid username ",
        },
      };
    }

    const director = await DirectorMaster.findOne({
      where: {
        email: String(username).trim(),
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    const isMatch = await comparePassword(String(password), director.password);
    if (!isMatch) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    if (director.active !== 1) {
      return {
        statusCode: 403,
        response: {
          status: "false",
          message: "Account  not active",
        },
      };
    }

    // ✅ JWT token
    const jwtToken = await generateToken(director);
    await updateLastLoginTimeAndLoginToken(director.id, payload, jwtToken);

    const directorData = director.toJSON();
    delete directorData.password;
    // delete directorData.otp;
    directorData.app_login_token = jwtToken;

    return {
      statusCode: 200,
      response: {
        status: "true",
        message: "Login Successful",
        directorData: directorData,
        loginToken: jwtToken,
      },
    };
  } catch (error) {
    console.error("Error in director login:", error);
    // throw error; // Let the error be handled by the global error handler
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

/**
 * @Author: Abhishek Aringale
 * @Date: 2026-02-16
 * @LastEditors: Abhishek Aringale
 * @Description: Logs out director by clearing stored login token and fcm token in the database.
 *
 * @param {string} userLoginToken - JWT token stored in database
 * @returns {Object} Response object with statusCode and response
 */

//logout user
exports.logoutDirector = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token",
        },
      };
    }

    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Session expired",
          message: "Please login again",
        },
      };
    }

    // Clear token
    await director.update({
      app_login_token: "",
      fcm_token: "",
    });

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Logout Successful",
        message: "Logout Successful",
      },
    };
  } catch (error) {
    console.error("logoutDirector ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

/*
 * @Author: Abhishek Aringale
 * @Date: 2026-02-19
 */
exports.getDirectorDetails = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }
    // Find director by token
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          message: "Session expired",
        },
      };
    }

    // Profile Pic Logic (PHP equivalent)
    let profilePic = "";

    if (director.image_name) {
      const ext = path.extname(director.image_name);
      const name = path.basename(director.image_name, ext).toLowerCase();

      const croppedFileName = `${name}_crop${ext}`;

      // If using signed URL
      profilePic =
        (await getSignedUrlForS3(croppedFileName, awsConfig.folders.images)) ||
        "";
    }

    return {
      statusCode: 200,
      response: {
        id: director.id,
        firstName: director.first_name,
        lastName: director.last_name,
        mobile: director.mobile,
        email: director.email,
        profile_pic: profilePic,
      },
    };
  } catch (error) {
    console.error("getDirectorDetails SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};
/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-16
 */
/*
 * @service updateDirectorProfile
 * @description Update director profile details
 * @param {Object} payload
 * @param {string} payload.userLoginToken
 * @param {string} payload.firstName
 * @param {string} [payload.lastName]
 * @param {string} [payload.password]
 * @returns {Promise<{statusCode:number,response:Object}>}
 */

exports.updateDirectorProfile = async (payload) => {
  try {
    const { userLoginToken, firstName, lastName, password } = payload;

    if (!userLoginToken || !firstName?.trim()) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and firstName are required",
        },
      };
    }
    const token = userLoginToken.replace("Bearer ", "");
    const updateData = {
      first_name: firstName.trim(),
    };

    if (lastName) updateData.last_name = lastName.trim();

    if (password) {
      updateData.password = await hashPassword(password);
    }

    const [updatedRows] = await DirectorMaster.update(updateData, {
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!updatedRows) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token",
        },
      };
    }
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Update Success",
        message: "Profile updated successfully",
      },
    };
  } catch (error) {
    console.error("updateDirectorProfile ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-19
 */
/*
/*
 * @service updateDirectorProfilePic
 * @description Upload and update director profile picture in S3
 * @param {Object} payload
 * @param {string} payload.userLoginToken
 * @param {Object} payload.file
 * @param {Buffer} payload.file.buffer
 * @returns {Promise<{statusCode:number,response:Object}>}
 */
exports.updateDirectorProfilePic = async ({ userLoginToken, file }) => {
  try {
    const token = userLoginToken?.replace("Bearer ", "").trim();
    if (!token || !file) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and file are required",
        },
      };
    }
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }
    const baseName = `${Date.now()}`;
    const croppedFileName = `${baseName}_crop.webp`;
    const s3Key = `images/${croppedFileName}`;
    const croppedWebp = await sharp(file.buffer)
      .resize({ width: 200 })
      .webp({ quality: 90 })
      .toBuffer();
    await uploadToS3({
      buffer: croppedWebp,
      key: s3Key,
      contentType: "image/webp",
    });
    const imageUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_S3_REGION}.amazonaws.com/${s3Key}`;
    await director.update({
      image_name: croppedFileName,
    });
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Profile picture updated successfully",
        image_name: imageUrl,
      },
    };
  } catch (error) {
    console.error("updateDirectorProfilePic Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Something went wrong",
      },
    };
  }
};

/**
 * @author: vishal shinde
 * @description: this function will handle the forget password operation for director, 
 * it will validate the email and send the reset password link to the director email if the email is valid and registered with us.
 * 
 * @route POST /api/v1/director/forget-password
 * @access Public
 * 
 *  @param {Object} payload - The request payload containing the email of the director
 * @param {string} payload.email - The email address of the director for which the OTP needs to be sent
 * @returns {Promise<{statusCode: number, response: Object}>} - The response object containing the status code and response message 
 *  

 */

exports.forgetDirectorPassword = async (email) => {
  try {
    email = String(email).trim().toLowerCase();
    const director = await DirectorMaster.findOne({
      where: {
        email: email,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!director) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "No active account found with the provided email",
        },
      };
    }

    // Generate OTP
    const otp = await generateOTP(4);

    // Update OTP in DB
    await DirectorMaster.update({ otp: otp }, { where: { id: director.id } });
    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "User Exists",
        email: director.email,
        otp: otp,
      },
    };
  } catch (error) {
    console.error("forgetDirectorPassword ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-25
 * @description: this function will handle the end contest operation for director
 *
 * @param {Object} payload - The request payload containing the contestId and userLoginToken
 * @param {string} payload.contestId - The ID of the contest to be ended
 * @param {string} payload.userLoginToken - The token of the director
 * @returns {Promise<{statusCode: number, response: Object}>} - The response object
 */
exports.endContest = async ({ contestId, userLoginToken }) => {
  try {
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired or user not active",
        },
      };
    }

    const currentDateTime = moment().format("YYYY-MM-DD HH:mm:ss");
    let status = "Quiz Completed";

    // Check if there are topics with status less than completed
    const topics = await QuizContestTopics.findAll({
      where: {
        contest_id: contestId,
        status: {
          [Op.lt]: TOPIC_COMPLETED,
        },
      },
    });

    if (topics.length > 0) {
      status = "Contest Ended by Director";

      // Update topics that are scheduled
      await QuizContestTopics.update(
        {
          status: TOPIC_CANCELLED,
          topic_endtime: currentDateTime,
        },
        {
          where: {
            contest_id: contestId,
            status: TOPIC_SCHEDULED,
          },
        },
      );
    }

    // Update contest
    await QuizContestMaster.update(
      {
        contest_endtime: currentDateTime,
        contest_end: 1,
        ended_by: "director",
        status: status,
      },
      {
        where: { id: contestId },
      },
    );

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Contest Ended",
        message: "Contest Ended Successfully",
      },
    };
  } catch (error) {
    console.error("endContest SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @author Abhijit Suryawanshi
 * @Date: 2026-02-25
 * @description Handles the topic completion operation for a director.
 * This function validates the director using the provided login token
 * and updates the topic status to "completed" along with the end timestamp.
 * @param {Object} payload - The request payload object.
 * @param {string} payload.userLoginToken - The login token used to authenticate the director.
 * @param {number|string} payload.topicId - The unique identifier of the topic to be marked as completed.
 * @returns {Promise<{statusCode: number, response: Object}>}
 */

const getISTDateTime = () => {
  const now = new Date();
  const istDate = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  );

  const year = istDate.getFullYear();
  const month = String(istDate.getMonth() + 1).padStart(2, "0");
  const day = String(istDate.getDate()).padStart(2, "0");
  const hours = String(istDate.getHours()).padStart(2, "0");
  const minutes = String(istDate.getMinutes()).padStart(2, "0");
  const seconds = String(istDate.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};
exports.endTopic = async (payload) => {
  try {
    const { userLoginToken, topicId } = payload;
    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }
    const token = userLoginToken?.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const formattedDate = getISTDateTime();
    const [updatedRows] = await QuizContestTopics.update(
      {
        status: topicStatus.TOPIC_COMPLETED,
        topic_endtime: formattedDate,
      },
      {
        where: { id: topicId },
      },
    );
    if (!updatedRows) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Topic Ended",
        message: "Topic Ended Successfully",
      },
    };
  } catch (error) {
    console.error("Topic Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Something went wrong",
      },
    };
  }
};

/**
 * @title getPresenterChatByTopic
 * @description This function retrieves the chat messages of presenters for a specific topic. It validates the director's login token and checks if the topic exists. If valid, it fetches and returns the chat messages associated with the topic.
 * @author Saikat Roy
 * @param {*} payload - The request payload containing the user login token and topic ID
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.topicId - The unique identifier of the topic for which presenter chat messages are to be retrieved
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the presenter chat messages or an error message if the operation fails
 */
exports.getPresenterChatByTopic = async ({ userLoginToken, topicId }) => {
  try {
    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "User login token and topic ID are required",
        },
      };
    }

    if (isNaN(topicId) || Number(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Invalid topic ID",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const chats = await DirectorPresenterChat.findAll({
      attributes: ["id", "message", "created"],
      where: {
        director_id: director.id,
        topic_id: topicId,
      },
      order: [["created", "ASC"]],
    });

    const response = chats.map((chat) => ({
      id: chat.id,
      message: chat.message,
      chatDate: moment(chat.created).format("D MMM YYYY h:mm A"),
    }));

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "Presenter chat messages retrieved successfully",
        chats: response,
      },
    };
  } catch (error) {
    console.error("Error in getPresenterChatByTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

exports.getPreviousContestWinnerList = async ({ userLoginToken }) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "User login token is required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const currentDate = moment().format("YYYY-MM-DD");
    const previousContest = await QuizContestMaster.findOne({
      where: {
        contest_date: {
          [Op.lt]: currentDate,
        },
        contest_end: 1,
      },
      order: [["contest_date", "DESC"]],
    });
    if (!previousContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "No previous contest found",
        },
      };
    }

    const userTopics = await QuizContestTopics.findAll({
      where: {
        contest_id: previousContest.id,
        status: {
          [Op.gte]: TOPIC_SCHEDULED,
        },
      },
      include: [
        {
          model: PlayerTopicsPlayed,
          as: "player_topics_played",
          where: {
            winner_no: { [Op.gt]: 0 },
          },
          required: false,
          order: [["winner_no", "ASC"]],
          include: [
            {
              model: Player,
              attributes: [
                "id",
                "first_name",
                "last_name",
                "username",
                "profile_pic",
              ],
            },
          ],
        },
        {
          model: PrizeTemplateMaster,
          as: "prize_template",
          attributes: ["template"],
        },
      ],
    });

    const formattedTopics = userTopics.map(async (topic) => {
      const winners = topic.player_topics_played.map(async (play) => ({
        name: `${play["10_4_user_master"].first_name} ${play["10_4_user_master"].last_name}`,
        username: play["10_4_user_master"].username,
        id: play["10_4_user_master"].id,
        prize: topic[`prize${play.winner_no}`],
        playerPic: await getSignedUrlForS3(
          play["10_4_user_master"].profile_pic,
          awsConfig.folders.images,
        ),
      }));

      return {
        topicNo: topic.topic_no,
        templateImageURL: await getSignedUrlForS3(
          topic.prize_template?.template,
          awsConfig.folders.images,
        ),
        sponsorImageURL: await getSignedUrlForS3(
          topic.sponsor_image,
          awsConfig.folders.images,
        ),
        winnerList: await Promise.all(winners),
      };
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "Previous contest winner list retrieved successfully",
        contestDate: previousContest.contest_date,
        contestId: previousContest.id,
        topicDetails: await Promise.all(formattedTopics),
      },
    };
  } catch (error) {
    console.error(`getPreviousContestWinnerList SERVICE ERROR =>`, error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title getTopicDetails
 * @description This function retrieves the details of a specific topic based on the provided topic ID. It validates the director's login token and checks if the topic exists. If valid, it fetches and returns the topic details along with the associated prize template information.
 * @param {Object} payload - The request payload containing the user login token and topic ID
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.topicId - The unique identifier of the topic for which details are to be retrieved
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the topic details or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-25
 */
exports.getTopicDetails = async ({ userLoginToken, topicId }) => {
  try {
    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "User login token and topic ID are required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findOne({
      where: {
        id: topicId,
      },
      include: [
        {
          model: PrizeTemplateMaster,
          as: "prize_template",
          attributes: ["template"],
        },
      ],
    });

    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic details not found",
        },
      };
    }

    const sponsorImageURL = await getSignedUrlForS3(
      topicDetails.sponsor_image,
      awsConfig.folders.images,
    );

    const templateImageURL = await getSignedUrlForS3(
      topicDetails.prize_template?.template,
      awsConfig.folders.images,
    );

    const responseData = {
      ...topicDetails.toJSON(),
      sponsorImageURL,
      templateImageURL,
    };

    delete responseData.prize_template;
    delete responseData.sponsor_image;

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "Topic details retrieved successfully",
        topicDetails: responseData,
      },
    };
  } catch (error) {
    console.error(`getTopicDetails SERVICE ERROR =>`, error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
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
exports.getAudioList = async ({ userLoginToken, audioType }) => {
  try {
    if (!userLoginToken || !audioType) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const audioRecords = await AudioMaster.findAll({
      where: {
        audio_type: audioType,
        active: 1,
      },
    });

    const AWS_S3_BUCKET_AUDIO_LINK = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_S3_REGION}.amazonaws.com/${process.env.AWS_S3_BUCKET_AUDIO_FOLDER}/`;
    const responseArray = audioRecords.map((audio) => {
      let audioIcon = "";

      if (audioType === "small" && audio.audio_icon) {
        const parsed = path.parse(audio.audio_icon);

        const fileName = parsed.name.toLowerCase().replace(/\s+/g, "-");

        audioIcon = `${AWS_S3_BUCKET_AUDIO_LINK}${fileName}_crop${parsed.ext}`;
      }
      return {
        id: audio.id,
        name: audio.name,
        audioIcon: audioIcon,
        audioFile: `${AWS_S3_BUCKET_AUDIO_LINK}${audio.audio_filename}`,
      };
    });

    return {
      statusCode: 200,
      response: responseArray,
    };
  } catch (error) {
    console.error("Service Error:", error);
    throw {
      statusCode: 500,
      message: "Something went wrong",
    };
  }
};
/**
 * @author Abhishek Aringale
 * @date 2026-02-25
 * @function getActivePresenterDetails
 * @description
 * Fetches active presenter details for authenticated director.
 */

exports.activePresenterDetails = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized access" },
      };
    }

    // Validate director
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: { message: "Session expired. Please login again." },
      };
    }

    // Fetch active presenter
    const presenter = await Player.findOne({
      where: {
        user_type: "presenter",
        active: 1,
        is_deleted: 0,
      },
    });

    if (!presenter) {
      return {
        statusCode: 404,
        response: { message: "No active presenter found" },
      };
    }

    let profilePic = "";

    if (presenter.profile_pic) {
      const ext = path.extname(presenter.profile_pic);
      const name = path.basename(presenter.profile_pic, ext).toLowerCase();

      const croppedFileName = `${name}_crop${ext}`;

      // If using signed URL
      profilePic =
        (await getSignedUrlForS3(croppedFileName, awsConfig.folders.images)) ||
        "";
    }
    return {
      statusCode: 200,
      response: {
        id: presenter.id,
        firstName: presenter.first_name,
        lastName: presenter.last_name,
        mobile: presenter.mobile,
        email: presenter.email,
        profile_pic: profilePic,
      },
    };
  } catch (error) {
    console.error("getActivePresenterDetails SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

/**
 * @author vishal shinde
 * @date 2026-02-25
 * @description This function allows a director to join a contest by associating the director with the contest and creating a chatroom if it doesn't exist.
 * It validates the director's login token, checks if the contest exists, and then updates the contest with the director's ID.
 * If the contest doesn't have a chatroom, it creates one using Agora's API and updates the contest with the new chatroom ID.
 * @param {string} userLoginToken - The login token of the director
 * @param {number|string} contestId - The unique identifier of the contest to join
 * @returns {Promise<{statusCode: number, response: Object}>} - The response object containing the status code and chatroom ID or an error message if the operation fails
 */

exports.joinContestService = async (userLoginToken, contestId) => {
  const director = await DirectorMaster.findOne({
    where: {
      app_login_token: userLoginToken,
      is_deleted: 0,
    },
  });

  if (!director) {
    throw { statusCode: 401 };
  }
  const director_id = director.id;
  const contest = await QuizContestMaster.findOne({
    where: { id: contestId },
  });
  if (!contest) {
    throw {
      statusCode: 400,
      message: "Contest not found",
    };
  }

  await contest.update({ director_id });
  let chatroom_id = contest.chatroom_id;

  if (!chatroom_id) {
    const tokenRow = await AgoraChatToken.findOne({
      where: {
        token_expiry: {
          [Op.gt]: new Date(),
        },
      },
      order: [["token_expiry", "DESC"]],
    });

    if (!tokenRow) {
      throw {
        statusCode: 500,
        message: "No valid Agora token found",
      };
    }
    const agoraResponse = await axios.post(
      `${chatHost}/${orgName}/${appName}/chatrooms`,
      {
        name: `Contest ${contest.id}`,
        description: `Contest ${contest.id}`,
        owner: `director${director.id}`,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenRow.token}`,
        },
      },
    );

    chatroom_id = agoraResponse.data?.data?.id;

    await contest.update({ chatroom_id });
  }

  return { chatroom_id };
};

/**
 * Save chat messages for a topic by director token
 * @param {string} userLoginToken
 * @param {number} topicId
 * @param {string} chatMessages
 * @returns {Promise<{statusCode: number, response: object}>}
 *
 * @description This function saves chat messages for a specific topic by validating the director's login token and then inserting the chat message into the database. It returns a success response if the operation is successful or an error response if there are any issues.
 *
 * @route POST /api/v1/director/save-chat
 * @access Private
 *
 * @author vishal shinde
 * @date 2026-02-25
 */
exports.saveChatService = async (userLoginToken, topicId, chatMessages) => {
  try {
    // Validate user token
    const user = await DirectorMaster.findOne({
      where: { app_login_token: userLoginToken, is_deleted: 0 },
    });

    if (!user) {
      return {
        statusCode: 401,
        response: { title: "Unauthorized", message: "Invalid user token" },
      };
    }

    // Insert chat message
    await DirectorPresenterChat.create({
      topic_id: topicId,
      director_id: user.id,
      message: chatMessages,
      presenter_id: 0, // Assuming presenter_id is null for director messages, adjust if needed
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Message Submitted",
        message: "Chat message submitted Successfully",
      },
    };
  } catch (error) {
    console.error("saveChatService Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-26
 * @description: Retrieves the list of contests with winners for the current month for the authenticated director.
 * @param {Object} payload - The request payload containing the userLoginToken.
 * @param {string} payload.userLoginToken - The login token of the director.
 * @returns {Promise<{statusCode: number, response: Object}>} - The response object containing the contest list.
 */
exports.getCurrentMonthWinners = async ({ userLoginToken }) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired or user not active",
        },
      };
    }

    const startOfMonth = moment()
      .startOf("month")
      .format("YYYY-MM-DD HH:mm:ss");
    const endOfMonth = moment().endOf("month").format("YYYY-MM-DD HH:mm:ss");

    const contests = await QuizContestMaster.findAll({
      where: {
        director_id: director.id,
        created: {
          [Op.between]: [startOfMonth, endOfMonth],
        },
      },
      include: [
        {
          model: PlayerTopicsPlayed,
          where: { status: 2 },
          attributes: [],
          required: true,
        },
      ],
      order: [["id", "ASC"]],
      group: ["10_4_quiz_contest_master.id"],
    });

    const responseData = contests.map((contest, index) => ({
      contestNo: index + 1,
      contestId: contest.id,
      contestDate: moment(contest.contest_starttime).format("DD MMM YYYY"),
      contestStartTime: moment(contest.contest_starttime).format("hh:mm a"),
      contestEndTime: moment(contest.contest_endtime).format("hh:mm a"),
    }));

    return {
      statusCode: 200,
      response: responseData,
    };
  } catch (error) {
    console.error("getCurrentMonthWinners SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

/**
 * @description Saves chat messages from the director to the presenter for a specific topic. It validates the director's login token, checks if the director exists, and then inserts the chat message into the DirectorPresenterChat table. Finally, it returns a success response.
 * @param {string} userLoginToken - The login token of the director
 * @param {number} topicId - The ID of the topic for which the chat message is being saved
 * @param {number} presenterId - The ID of the presenter to whom the chat message is directed
 *  @param {string} message - The chat message content
 * @returns {Promise<{status: string, title: string, message: string}>} - The response object indicating the success of the operation
 * @author vishal shinde
 * @date 2026-02-26
 */

exports.saveDirectorPresenterChatService = async (
  userLoginToken,
  topicId,
  presenterId,
  message,
) => {
  try {
    if (!userLoginToken || !topicId || !presenterId) {
      throw {
        statusCode: 400,
        title: "Validation Error",
        message: "Required fields are missing",
      };
    }
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!director) {
      throw {
        statusCode: 401,
        title: "Unauthorized",
        message: "Invalid user login token",
      };
    }
    await DirectorPresenterChat.create({
      topic_id: topicId,
      director_id: director.id,
      presenter_id: presenterId,
      message: message || "",
    });
    return {
      status: "true",
      title: "Success",
      message: "Chat Submitted Successfully",
    };
  } catch (error) {
    console.error("Error in saveDirectorPresenterChatService:", error);
    throw {
      statusCode: error.statusCode || 500,
      title: error.title || "Error",
      message: error.message || "Internal Server Error",
    };
  }
};

/**
 * @author: Sanket Dhengre
 * @date: 2026-02-27
 * @description: Resets the password for a director account.
 * Uses token-based authentication (via verifyToken middleware) to identify the director,
 * then updates their password with the new hashed password.
 *
 * @param {Object} payload - The request payload
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {string} payload.newPassword - The new password to set
 * @returns {Promise<{statusCode: number, response: Object}>} - The response object
 */
exports.resetDirectorPassword = async (payload) => {
  try {
    const { userLoginToken, newPassword } = payload;

    if (!userLoginToken || !newPassword) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    // Find the director by token (must be active and not deleted)
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: null,
      };
    }

    // Hash the new password using bcrypt (equivalent to PHP's password_hash with PASSWORD_DEFAULT)
    const hashedPassword = await hashPassword(newPassword);

    // Update the password in the database
    await director.update({
      password: hashedPassword,
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Password reset success",
        message: "Password updated successfully",
      },
    };
  } catch (error) {
    console.error("resetDirectorPassword ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title getTopicQuestions
 * @description This function retrieves the list of questions for a specific topic. It validates the director's login token and checks if the topic exists. If valid, it fetches all questions associated with the topic, including their details and media URLs if applicable, and returns them in a formatted response.
 * @param {*} param0 - The request payload containing the user login token and topic ID
 * @param {string} param0.userLoginToken - The login token of the director
 * @param {number|string} param0.topicId - The unique identifier of the topic for which questions are to be retrieved
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the list of questions or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-26
 */

exports.getTopicQuestions = async ({ userLoginToken, topicId }) => {
  try {
    const token = userLoginToken.replace("Bearer ", "").trim();

    // ✅ Validate Director
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    // ✅ Fetch Questions
    const questions = await QuizTopicQuestions.findAll({
      attributes: [
        "id",
        "contest_id",
        "topic_id",
        "question_no",
        "question",
        "option1",
        "option2",
        "option3",
        "option4",
        "question_type",
        "correct_option",
        "question_time",
        "audio_file",
        "video_file",
        "images_file",
        "dificulty_id",
        "sq1",
        "sq2",
        "sq3",
        "sq4",
      ],
      where: {
        topic_id: topicId,
      },
      order: [["question_no", "ASC"]],
      include: [
        {
          model: QuizQuestionsDificulties,
          as: "difficulty", // ✅ MUST match model
          attributes: ["dificulty_name"],
          required: false, // ✅ prevents crash if no match
        },
      ],
    });



    const formattedQuestions = await Promise.all(
  questions.map(async (q) => {
    let audioUrl = null;
    let videoUrl = null;
    let imageUrl = null;

    // media handling
    if (q.question_type === 1 && q.audio_file) {
      audioUrl = await getSignedUrlForS3(
        q.audio_file,
        awsConfig.folders.audios
      );
    }

    if (q.question_type === 2 && q.video_file) {
      videoUrl = await getSignedUrlForS3(
        q.video_file,
        awsConfig.folders.videos
      );
    }

    if (q.question_type === 0 && q.images_file) {
      imageUrl = await getSignedUrlForS3(
        q.images_file,
        awsConfig.folders.images
      );
    }

    return {
      id: q.id,
      contest_id: q.contest_id,
      topic_id: q.topic_id,

      questionNo: q.question_no,
      questionText: q.question,

      // ✅ flatten options
      option1: q.option1 || "",
      option2: q.option2 || "",
      option3: q.option3 || "",
      option4: q.option4 || "",

      correctOption: q.correct_option,
      questionTime: q.question_time,

      // ✅ type
      questionType: q.question_type || 0,
      // ✅ difficulty
      dificulty_id: q.dificulty_id,
      difficultyLevel: q.difficulty?.dificulty_name || "",

      // ✅ media (still included but flat response kept)
      audioFile: audioUrl,
      videoFile: videoUrl,
      imageFile: imageUrl,

      // ✅ sq fields (flat)
      sq1: q.sq1 || null,
      sq2: q.sq2 || null,
      sq3: q.sq3 || null,
      sq4: q.sq4 || null,
    };
  })
);

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topic questions retrieved successfully",
        count: formattedQuestions.length,
        data: formattedQuestions,
      },
    };
  } catch (error) {
    console.error("getTopicQuestions SERVICE ERROR =>", error);

    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};


/**
 * @title getTopicsByContestId
 * @description This function retrieves the list of topics associated with a specific contest. It validates the director's login token and checks if the contest exists. If valid, it fetches all topics for the contest that are scheduled or active, including their details and media URLs if applicable, and returns them in a formatted response.
 * @param {*} param0 - The request payload containing the user login token and contest ID
 * @param {string} param0.userLoginToken - The login token of the director
 * @param {number|string} param0.contestId - The unique identifier of the contest for which topics are to be retrieved
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the list of topics or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-26
 */
exports.getTopicsByContestId = async ({ userLoginToken, contestId }) => {
  try {
    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }
    const topics = await QuizContestTopics.findAll({
      where: {
        contest_id: contestId,
        status: {
          [Op.gte]: "scheduled",
        },
      },
      order: [["topic_no", "ASC"]],
    });

    const formattedTopics = await Promise.all(
      topics.map(async (topic) => {
        const videoUrl = await getSignedUrlForS3(
          topic.video_filename,
          awsConfig.folders.videos,
        );
        const sponsorImageUrl = await getSignedUrlForS3(
          topic.sponsor_image,
          awsConfig.folders.images,
        );
        const prizeTemplate = await PrizeTemplateMaster.findByPk(
          topic.prize_template_id,
        );
        const templateImageUrl = await getSignedUrlForS3(
          prizeTemplate.template,
          awsConfig.folders.images,
        );
        return {
          id: topic.id,
          campaignName: topic.campaign_name,
          totalPrizes: topic.total_prizes,
          videoText: topic.video_text,
          videoURL: videoUrl,
          videoLink: topic.video_link,
          status: topic.status,
          prize1: topic.prize1,
          prize2: topic.prize2,
          prize3: topic.prize3,
          sponsorId: topic.sponsor_id,
          presenter_interview: topic.presenter_interview,
          presenter_time: topic.presenter_time,
          sponsor_image: sponsorImageUrl,
          templateImageURL: templateImageUrl,
        };
      }),
    );

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topics retrieved successfully",
        data: formattedTopics,
      },
    };
  } catch (error) {
    console.error("getTopicsByContestId SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title getUpcomingQuizDetails
 * @description This function retrieves the details of upcoming quizzes for a director. It validates the director's login token and checks if the director exists. If valid, it fetches all upcoming contests that have a start time in the future and are not ended, along with their associated topics that are scheduled. The function then formats the response to include contest details and topic videos with their respective URLs.
 * @param {*} param0 - The request payload containing the user login token
 * @param {string} param0.userLoginToken - The login token of the director
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the list of upcoming quizzes or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-26
 */
exports.getUpcomingQuizDetails = async ({ userLoginToken }) => {
  try {
    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const upcomingContests = await QuizContestMaster.findAll({
      where: {
        contest_starttime: {
          [Op.gt]: new Date(),
        },
        contest_end: 0,
      },
      include: [
        {
          model: QuizContestTopics,
          where: {
            status: TOPIC_SCHEDULED,
          },
        },
      ],
      order: [["contest_starttime", "ASC"]],
    });

    if (upcomingContests.length === 0) {
      return {
        statusCode: 200,
        response: {
          title: "Success",
          message: "No upcoming quizzes found",
          data: [],
        },
      };
    }

    const responseData = await Promise.all(
      upcomingContests.map(async (contest) => {
        const topicVideos = await Promise.all(
          contest.QuizContestTopics.map(async (topic) => {
            const videoUrl = await getSignedUrlForS3(
              topic.video_filename,
              awsConfig.folders.videos,
            );
            const sponsorImageUrl = await getSignedUrlForS3(
              topic.sponsor_image,
              awsConfig.folders.images,
            );
            return {
              topicId: topic.id,
              videoText: topic.video_text,
              videoURL: videoUrl,
              videoLink: topic.video_link,
              campaignName: topic.campaign_name,
              sponsor_image: sponsorImageUrl,
            };
          }),
        );
        return {
          id: contest.id,
          contestStartTime: contest.contest_starttime,
          videoStartTime: contest.video_start_datetime,
          videoEndTime: contest.video_end_datetime,
          totalTopics: contest.total_topics,
          maxParticipants: contest.max_participants,
          luckyDrawPrize: contest.lucky_draw_prize,
          topicVideos: topicVideos,
        };
      }),
    );

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Upcoming quizzes retrieved successfully",
        data: responseData,
      },
    };
  } catch (error) {
    console.error("getUpcomingQuizDetails SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * Retrieves the list of winners for a specific topic, including their details and participation status.
 * @param {*} payload - An object containing the necessary parameters to identify the topic and retrieve its winners.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {int} payload.topicId - The ID of the topic for which winners are being requested.
 * @returns {Object} An object containing the list of winners for the specified topic, including their details and participation status.
 * @throws {Error} Throws an error if there is an issue retrieving the winners for the topic.
 *
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getWinnerSelectionList = async (payload) => {
  try {
    const { userLoginToken, topicId } = payload;

    // Validate input parameters
    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameters: userLoginToken and topicId",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Invalid topicId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await DirectorMaster.findOne({
      where: { app_login_token: token, is_deleted: 0 },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const winners = await Player.findAll({
      attributes: [
        "id",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "profile_pic",
      ],
      where: {
        id: {
          [Op.in]: sequelize.literal(
            `(SELECT player_id FROM 10_4_player_topics_played WHERE topic_id = ${topicId} AND status = 2 AND player_id IN (SELECT player_id FROM 10_4_player_topic_answers WHERE topic_id = ${topicId}))`,
          ),
        },
      },
      include: [
        {
          model: AppShare,
          as: "appShares",
          attributes: ["id"],
          required: false,
        },
      ],
    });

    const formattedWinners = winners.map(async (winner) => ({
      id: winner.id,
      firstName: winner.first_name,
      lastName: winner.last_name,
      email: winner.email,
      mobile: winner.mobile,
      appShared:
        winner.appShares && winner.appShares.length > 0 ? "true" : "false",
      isBot: "false",
      playerPic: winner.profile_pic
        ? await getSignedUrlForS3(winner.profile_pic, aws.folders.images)
        : "",
    }));

    const resolvedWinners = await Promise.all(formattedWinners);

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Winner selection list retrieved successfully",
        data: resolvedWinners,
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * @title kickPlayer
 * @description This function allows a director to kick a player from a specific topic. It validates the director's login token, checks if the topic and player exist, and then creates a record in the PlayersKicked table with the reason for kicking. It also updates the player's status to kicked and updates the PlayerTopicsPlayed status to indicate that the player has been kicked. Finally, it returns a success response if the operation is successful or an appropriate error message if it fails.
 * @param {*} payload - The request payload containing the user login token, topic ID, player username, reason for kicking, and optional chat details
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.topicId - The unique identifier of the topic from which the player is to be kicked
 * @param {string} payload.playerUsername - The username of the player to be kicked
 * @param {string} payload.reason - The reason for kicking the player
 * @param {Array} [payload.chatDetails] - Optional array of chat details related to the kicking action
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes a success message or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-27
 */
exports.kickPlayer = async (payload) => {
  try {
    const { userLoginToken, topicId, playerUsername, reason } = payload;

    if (!userLoginToken || !topicId || !playerUsername) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken, topicId, and playerUsername are required",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Invalid topicId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: { app_login_token: token, is_deleted: 0 },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const topic = await QuizContestTopics.findByPk(topicId);
    if (!topic) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const player = await Player.findOne({
      where: { username: playerUsername },
    });
    if (!player) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Player not found",
        },
      };
    }

    let chatDetails = null;
    if (payload.chatDetails && Array.isArray(payload.chatDetails)) {
      chatDetails = JSON.stringify(payload.chatDetails);
    }

    await PlayersKicked.create({
      player_id: player.id,
      topic_id: topicId,
      contest_id: topic.contest_id,
      kicked_reason: reason,
      chat_details: chatDetails,
    });

    await player.update({ kicked: 1 });

    await PlayerTopicsPlayed.update(
      { status: 4 },
      {
        where: {
          topic_id: topicId,
          player_id: player.id,
        },
      },
    );

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "Player kicked successfully",
      },
    };
  } catch (error) {
    console.error("kickPlayer SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title startTopic
 * @description This function allows a director to start a topic by updating the topic's start time. It validates the director's login token, checks if the topic exists, and then updates the topic's start time to the current time in IST. If successful, it returns a success response; otherwise, it returns an appropriate error message.
 * @param {*} payload - The request payload containing the user login token and topic ID
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.topicId - The unique identifier of the topic to be started
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes a success message or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-27
 */
exports.startTopic = async (payload) => {
  try {
    const { userLoginToken, topicId } = payload;

    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and topicId are required",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Invalid topicId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: { app_login_token: token, is_deleted: 0 },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const topic = await QuizContestTopics.findByPk(topicId);
    if (!topic) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const currentTime = getISTDateTime();
    await topic.update({ topic_starttime: currentTime });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Success",
        message: "Topic started successfully",
      },
    };
  } catch (error) {
    console.error("startTopic SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title getJoinedContestDetails
 * @description This function retrieves the details of a joined contest for a director. It validates the director's login token, checks if the contest exists, and then fetches the associated topics along with their details, including the number of bot users, player participation, elimination status, and winners. The function formats the response to include all relevant information about the contest and its topics.
 * @param {*} payload - The request payload containing the user login token and contest ID
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.contestId - The unique identifier of the contest for which details are to be retrieved
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the details of the joined contest or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-27
 */
exports.getJoinedContestDetails = async (payload) => {
  try {
    const { userLoginToken, contestId } = payload;

    if (!userLoginToken || !contestId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and contestId are required",
        },
      };
    }

    if (isNaN(contestId) || parseInt(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Invalid contestId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: { app_login_token: token, is_deleted: 0 },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const botUsersCount = await Player.count({
      where: { is_bot: 1, active: 1 },
    });

    const topics = await QuizContestTopics.findAll({
      where: { contest_id: contestId },
      order: [["topic_no", "ASC"]],
      include: [
        {
          model: PrizeTemplateMaster,
          as: "prize_template",
          attributes: ["id", "template"],
        },
        {
          model: QuizContestMaster,
          attributes: ["id", "presenter_id"],
          include: [
            {
              model: Player,
              as: "presenter",
              attributes: ["id", "first_name", "last_name"],
            },
          ],
        },
      ],
    });

    const topicIds = topics.map((t) => t.id);
    const allPlayed = await PlayerTopicsPlayed.findAll({
      where: { topic_id: { [Op.in]: topicIds } },
      include: [
        {
          model: Player,
          attributes: ["id", "first_name", "last_name", "profile_pic"],
        },
      ],
    });

    const kickedCountsRaw = await PlayersKicked.findAll({
      where: { topic_id: { [Op.in]: topicIds } },
      attributes: ["topic_id", [fn("COUNT", col("id")), "kickedCount"]],
      group: ["topic_id"],
      raw: true,
    });
    const kickedCounts = {};
    kickedCountsRaw.forEach((k) => {
      kickedCounts[k.topic_id] = parseInt(k.kickedCount);
    });

    const topicStats = {};
    allPlayed.forEach((entry) => {
      const topicId = entry.topic_id;

      if (!topicStats[topicId]) {
        topicStats[topicId] = {
          totalPlayers: 0,
          totalEliminated: 0,
          winners: [],
        };
      }

      topicStats[topicId].totalPlayers++;

      if (entry.status === 3) {
        topicStats[topicId].totalEliminated++;
      }

      if (entry.winner_no > 0) {
        topicStats[topicId].winners.push(entry);
      }
    });

    const responseArray = topics.map(async (topic) => {
      const stats = topicStats[topic.id] || {
        totalPlayers: 0,
        totalEliminated: 0,
        winners: [],
      };

      const presenter = topic["10_4_quiz_contest_master"].presenter;
      const presenterName = presenter
        ? presenter.first_name + " " + presenter.last_name
        : "";

      // Sort winners by winner_no
      const sortedWinners = stats.winners.sort(
        (a, b) => a.winner_no - b.winner_no,
      );

      const winnerList = sortedWinners.map(async (winner) => {
        const player = winner["10_4_user_master"];

        let playerPic = "";
        if (player.profile_pic) {
          // const ext = path.extname(player.profile_pic);
          // const name = path.basename(player.profile_pic, ext).toLowerCase();

          // playerPic = AWS_S3_BUCKET_IMAGE_LINK + name + "_crop" + ext;
          playerPic = await getSignedUrlForS3(
            player.profile_pic,
            awsConfig.folders.images,
          );
        }

        return {
          name: player.first_name + " " + player.last_name,
          prize: topic["prize" + winner.winner_no],
          playerPic,
        };
      });

      // Template image
      let templateImageURL = "";
      if (topic.prize_template?.template) {
        // const ext = path.extname(topic.PrizeTemplateMaster.template);
        // const name = path
        //   .basename(topic.PrizeTemplateMaster.template, ext)
        //   .toLowerCase();

        // templateImageURL = AWS_S3_BUCKET_IMAGE_LINK + name + "_crop" + ext;
        templateImageURL = await getSignedUrlForS3(
          topic.prize_template.template,
          awsConfig.folders.images,
        );
      }

      // Sponsor image
      let sponsorImageURL = "";
      if (topic.sponsor_image) {
        // const ext = path.extname(topic.sponsor_image);
        // const name = path.basename(topic.sponsor_image, ext).toLowerCase();

        // sponsorImageURL = AWS_S3_BUCKET_IMAGE_LINK + name + "_crop" + ext;
        sponsorImageURL = await getSignedUrlForS3(
          topic.sponsor_image,
          awsConfig.folders.images,
        );
      }

      return {
        topicNo: topic.topic_no,
        topicId: topic.id,
        timeSpent: "",
        presenterName,
        templateImageURL,
        sponsorImageURL,
        totalPlayers: stats.totalPlayers,
        totalEliminated: stats.totalEliminated,
        kickedUsers: kickedCounts[topic.id] || 0,
        botUsers: botUsersCount,
        winnerList: await Promise.all(winnerList),
      };
    });

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topics retrieved successfully",
        data: await Promise.all(responseArray),
      },
    };
  } catch (error) {
    console.error("getJoinedContestDetails SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @title getJoinedContests
 * @description This function retrieves the list of contests that a director has joined. It validates the director's login token, checks if the director exists, and then fetches all contests associated with the director that have ended. The function also allows sorting the contests by current month. The response includes contest details such as contest number, date, start time, end time, and associated topic details.
 * @param {*} payload - The request payload containing the user login token and optional sorting parameter
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {string} [payload.sortBy] - Optional sorting parameter to filter contests by current month (value: "currentMonth")
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes the list of joined contests or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-27
 */
exports.getJoinedContests = async (payload) => {
  try {
    const { userLoginToken, sortBy } = payload;

    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken is required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const director = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!director) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const whereClause = {
      director_id: director.id,
      contest_end: 1,
    };

    if (sortBy === "currentMonth") {
      const currentMonthStart = new Date();
      currentMonthStart.setDate(1);
      currentMonthStart.setHours(0, 0, 0, 0);
      const nextMonthStart = new Date(currentMonthStart);
      nextMonthStart.setMonth(nextMonthStart.getMonth() + 1);
      whereClause.contest_starttime = {
        [Op.gte]: currentMonthStart,
        [Op.lt]: nextMonthStart,
      };
    }

    const contests = await QuizContestMaster.findAll({
      where: whereClause,
      order: [["id", "ASC"]],
      include: [
        {
          model: QuizContestTopics,
          attributes: ["id", "topic_no"],
          where: {
            status: {
              [Op.gte]: TOPIC_SCHEDULED,
            },
          },
          required: false,
        },
      ],
    });

    const responseArray = contests.map((contest, index) => ({
      contestNo: index + 1,
      contestId: contest.id,
      contestDate: contest.contest_starttime
        ? new Date(contest.contest_starttime).toLocaleDateString("en-IN")
        : "",
      contestStartTime: contest.contest_starttime
        ? new Date(contest.contest_starttime).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
        : "",
      contestEndTime: contest.contest_endtime
        ? new Date(contest.contest_endtime).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
        : "",
      topicDetails: contest.QuizContestTopics.map((topic) => ({
        topicId: topic.id,
        topicNo: topic.topic_no,
      })),
    }));

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Joined contests retrieved successfully",
        data: responseArray,
      },
    };
  } catch (error) {
    console.error("getJoinedContests SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @author Abhishek Aringale
 * @date 2026-02-26
 * @function getDirectorChatTemplates
 * @description
 * Validates director token and returns all chat templates.
 */

exports.directorChatTemplates = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized access" },
      };
    }

    const user = await DirectorMaster.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!user) {
      return {
        statusCode: 401,
        response: { message: "Session expired. Please login again." },
      };
    }

    const templates = await DirectorChatTemplates.findAll({
      attributes: ["id", "message"],
      order: [["id", "ASC"]],
    });

    return {
      statusCode: 200,
      response: templates,
    };
  } catch (error) {
    console.error("getDirectorChatTemplates SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

/**
 * @title selectWinner
 * @description This function allows a director to select a winner for a specific topic. It validates the director's login token, checks if the topic and player exist, and then updates the player's status to indicate that they are a winner. If the player is a bot, it also creates a prize claim record and updates the topic status accordingly. Finally, it returns a success response if the operation is successful or an appropriate error message if it fails.
 * @param {*} payload - The request payload containing the user login token, topic ID, player ID, and winner number
 * @param {string} payload.userLoginToken - The login token of the director
 * @param {number|string} payload.topicId - The unique identifier of the topic for which the winner is to be selected
 * @param {number|string} payload.playerId - The unique identifier of the player who is being selected as the winner
 * @param {number|string} payload.winnerNo - The winner number indicating the position of the winner (e.g., 1 for first place, 2 for second place, etc.)
 * @returns {Object} - A promise that resolves to an object containing the HTTP status code and the response data, which includes a success message or an error message if the operation fails
 *
 * @author Saikat Roy
 * @date 2026-02-27
 */
exports.selectWinner = async (payload) => {
  try {
    const { userLoginToken, topicId, playerId, winnerNo } = payload;

    if (!userLoginToken || !topicId || !playerId || !winnerNo) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, playerId, and winnerNo are required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const user = await DirectorMaster.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!user) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid login token",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findOne({
      where: {
        id: topicId,
      },
      include: [
        {
          model: QuizContestPrizeMaster,
          as: "prizes",
        },
      ],
    });
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }
    const prizeDetails = topicDetails.prizes.find(
      (prize) => winnerNo >= prize.prize_from && winnerNo <= prize.prize_to,
    );
    if (!prizeDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Winner Not Selected",
          message: "All winners selected for this topic",
        },
      };
    }

    const playerDetails = await Player.findOne({
      where: {
        id: playerId,
      },
    });
    if (!playerDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Player not found",
        },
      };
    }

    if (playerDetails.is_bot == 1) {
      await PlayerTopicsPlayed.create({
        player_id: playerId,
        topic_id: topicId,
        contest_id: topicDetails.contest_id,
        status: 2,
        winner_no: winnerNo,
      });
      const player_address = playerDetails.address || "Test address";
      await PlayerPrizeClaims.create({
        topic_id: topicId,
        player_id: playerId,
        mobile: playerDetails.mobile,
        email: playerDetails.email,
        address: player_address,
      });
      await topicDetails.update({ status: TOPIC_PRIZE_CLAIMED, bot_winner: 1 });
    } else {
      console.log(
        "Winner selected => Player ID:",
        playerId,
        "Topic ID:",
        topicId,
        "Winner No:",
        winnerNo,
        "Prize ID:",
        prizeDetails.id,
      );
      await PlayerTopicsPlayed.update(
        { status: 2, winner_no: winnerNo, q_prize_id: prizeDetails.id },
        {
          where: {
            topic_id: topicId,
            player_id: playerId,
          },
        },
      );
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Winner Selected",
        message: "Winner Selected Successfully",
      },
    };
  } catch (error) {
    console.error("selectWinner SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};
