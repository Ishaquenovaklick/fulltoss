/*
 * @Author: Saikat Roy Saikat@novaklickglobal.com
 * @Date: 2026-02-12 12:53:55
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-24 16:24:45
 * @FilePath: \blackbuck-main-server\src\services\presenterService.js
 * @Description: Presenter controller for handling presenter related operations
 */

const path = require("path");
const bcrypt = require("bcrypt");

const AudioMaster = require("../models/audioMasterModel");
const QuizContestTopics = require("../models/quizContestTopicsModel");
const QuizTopicQuestions = require("../models/quizTopicQuestionsModel");
const QuizContestMaster = require("../models/quizContestMasterModel");

const { hashPassword, comparePassword } = require("../utils/bcryptUtils");
const { generateToken, generateOTP } = require("../utils/authUtils");
const forgetPasswordOtpTemplate = require("../templates/forgetPasswordOtpTemplate");
const sendMail = require("../utils/mailUtils/sendMailUtils");
const { TOPIC_SCHEDULED } = require("../config/topicStatus");
const { Op } = require('sequelize');
const { getSignedUrlForS3 } = require("../utils/s3Utils");
const awsConfig = require("../config/aws");
const Player = require("../models/playerModel");
const PlayerTopicsPlayed = require("../models/playerTopicsPlayedModel");
const PlayersKicked = require("../models/playersKickedModel");
const PrizeTemplateMaster = require("../models/prizeTemplateMasterModel");
const IMAGE_BASE_URL = awsConfig.urls.images;

/**
 * Presenter Login Service
 * Validates the presenter credentials and returns a login token if successful
 * @param {Object} payload - The login payload containing username and password
 * @returns {Object} - An object containing statusCode and response to be sent to the client
 */
exports.presenterLogin = async (payload) => {
  try {
    const { username, password } = payload;

    // Basic Validations
    if (!username || !password) {
      return {
        statusCode: 400,
        response: {
          status: "false",
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    if (String(username).trim() === "" || String(password).trim() === "") {
      return {
        statusCode: 400,
        response: {
          status: "false",
          title: "Unable to login",
          message: "Please enter valid username and password",
        },
      };
    }

    const presenter = await Player.findOne({
      where: {
        username: username,
      },
    });

    if (!presenter || presenter.is_deleted === 1) {
      return {
        statusCode: 200,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    const isMatch = await comparePassword(password, presenter.password);
    if (!isMatch) {
      return {
        statusCode: 200,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    if (presenter.active !== 1) {
      return {
        statusCode: 200,
        response: {
          status: "false",
          message: "Account not active",
        },
      };
    }

    presenter.user_type = "presenter";
    const loginToken = await generateToken(presenter);
    await presenter.update({ app_login_token: loginToken });

    const userData = presenter.toJSON();
    delete userData.password;

    let profilePic = "";
    if (userData.image_name) {
      const ext = path.extname(userData.image_name);
      const name = path.basename(userData.image_name, ext).toLowerCase();

      const signedUrl = await getSignedUrlForS3(
        userData.image_name,
        awsConfig.folders.images || "images",
      );
      profilePic = signedUrl || "";
    }
    userData.image_name = profilePic;

    return {
      statusCode: 200,
      response: {
        status: "true",
        message: "Login Successful",
        userData,
        loginToken,
      },
    };
  } catch (error) {
    console.error("Error in presenterLogin:", error);

    return {
      statusCode: 500,
      response: {
        status: "false",
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

/**
 * Get Presenter Details Service
 * Handles the request to fetch presenter details based on login token
 * @param {string} loginToken - The login token of the presenter
 * @returns {Object} - An object containing statusCode and response with presenter details
 */
exports.getPresenterDetails = async (loginToken) => {
  try {
    if (!loginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized" },
      };
    }

    // PHP-equivalent DB validation
    const presenter = await Player.findOne({
      where: {
        app_login_token: loginToken,
        is_deleted: 0,
      },
    });

    if (!presenter) {
      return {
        statusCode: 401,
        response: { message: "Session expired" },
      };
    }

    let profilePic = "";
    if (presenter.image_name) {
      const signedUrl = await getSignedUrlForS3(
        presenter.image_name,
        awsConfig.folders.images || "images",
      );
      profilePic = signedUrl || "";
    }

    return {
      statusCode: 200,
      response: {
        id: presenter.id,
        firstName: presenter.first_name,
        lastName: presenter.last_name,
        mobile: presenter.mobile,
        email: presenter.email,
        username: presenter.username,
        profile_pic: profilePic,
      },
    };
  } catch (error) {
    console.error("getPresenterDetails SERVICE ERROR =>", error);
    throw error;
  }
};

/**
 * Forget Password Send OTP Service
 * Handles the request to send OTP for forget password and returns appropriate response
 * @param {Object} param0 - The request object containing email
 * @param {string} param0.email - The email of the user
 * @returns {Object} - An object containing statusCode and response with OTP details
 */
exports.forgetPasswordSendOtp = async ({ email }) => {
  const user = await Player.findOne({
    where: {
      email,
      active: 1,
      is_deleted: 0,
    },
  });
  if (!user) {
    return {
      error: true,
      statusCode: 400,
      response: {
        status: false,
        title: "Invalid Details",
        message: "Invalid Account Details",
      },
    };
  }
  const otp = generateOTP(4);
  user.otp = otp;
  await user.save();
  const html = forgetPasswordOtpTemplate({
    siteName: process.env.SITE_NAME,
    username: user.username,
    otp,
  });
  await sendMail({
    to: [email],
    subject: `${process.env.SITE_NAME} - Forget Password OTP`,
    html: html,
  });
  return {
    error: false,
    statusCode: 200,
    response: {
      otp,
      status: "true",
      title: "Success",
      message: "User Exists",
      email: user.email,
    },
  };
};

/**
 * OTP Verification Service
 * Handles the request to verify OTP for presenter operations and returns appropriate response
 * @param {Object} param0 - The request object containing email and otp
 * @param {string} param0.email - The email of the user
 * @param {string} param0.otp - The OTP to be verified
 * @returns {Object} - An object containing statusCode and response with verification result
 */
exports.otpVerify = async (payload) => {
  try {
    const { email, otp, fcmToken } = payload;
    if (!email || !otp) {
      return {
        statusCode: 400,
        response: {
          status: "false",
          message: "Email and OTP are required",
        },
      };
    }
    const presenter = await Player.findOne({
      where: {
        email,
        is_deleted: 0,
      },
    });
    if (!presenter) {
      return {
        statusCode: 404,
        response: {
          status: "false",
          message: "Presenter not found",
        },
      };
    }
    if (String(presenter.otp) !== String(otp)) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid OTP",
        },
      };
    }
    const loginToken = await generateToken(presenter);
    presenter.active = true;
    presenter.app_login_token = loginToken;
    if (fcmToken) {
      presenter.fcm_token = fcmToken;
    }
    await presenter.save();
    return {
      statusCode: 200,
      response: {
        status: "true",
        message: "Login Successfull",
        userData: {
          ...presenter.toJSON(),
          app_login_token: loginToken,
        },
        loginToken,
      },
    };
  } catch (error) {
    console.error("otpVerify Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Reset Password Service
 * Handles the request to reset password for a presenter and returns appropriate response
 * @param {Object} payload - The request object containing email and new password
 * @param {string} payload.email - The email of the presenter
 * @param {string} payload.password - The new password to be set
 * @return {Object} - An object containing statusCode and response with success or error message
 */
exports.resetPassword = async (payload) => {
  try {
    const { email, password, userLoginToken } = payload;

    // Validate required fields
    if (!email || !password || !userLoginToken) {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    // Check if email is empty string
    if (String(email).trim() === "") {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    // Find user by email
    const presenter = await Player.findOne({
      where: {
        email: email.trim(),
        app_login_token: userLoginToken,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!presenter) {
      // User not found - "Invalid Account Details"
      return {
        error: false,
        statusCode: 200,
        response: {
          status: "false",
          title: "Invalid Details",
          message: "Invalid Account Details",
        },
      };
    }

    // Hash the new password
    const hashedPassword = await hashPassword(password);

    // Update password in database
    await presenter.update({
      password: hashedPassword,
    });

    // Return success response
    return {
      error: false,
      statusCode: 200,
      response: {
        status: "true",
        title: "Password reset success",
        message: "Password updated successfully",
      },
    };
  } catch (error) {
    console.error("resetPassword ERROR =>", error);
    // Return server error response
    return {
      error: true,
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment",
      },
    };
  }
};

exports.updateProfile = async (payload) => {
  try {
    const { userLoginToken, firstName, lastName, password } = payload;
    if (!userLoginToken || !firstName) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and firstName are required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "");

    const presenter = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!presenter) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token",
        },
      };
    }

    const updateData = {};
    if (firstName) updateData.first_name = firstName;
    if (lastName) updateData.last_name = lastName;
    if (password) updateData.password = await bcrypt.hash(password, 10);

    await presenter.update(updateData);

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Update Success",
        message: "Profile updated successfully",
      },
    };
  } catch (error) {
    console.error(error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Update Profile Picture Service
 * Handles the request to update presenter profile picture and returns appropriate response
 * @param {Object} payload - The request object containing userLoginToken and file
 * @param {string} payload.userLoginToken - The login token of the presenter
 * @param {Object} payload.file - The file object containing the new profile picture
 * @return {Object} - An object containing statusCode and response with success or error message
 */
exports.updateProfilePic = async (payload) => {
  try {
    const { userLoginToken, file } = payload;
    if (!userLoginToken || !file) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and file are required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "");

    const presenter = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!presenter) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token",
        },
      };
    }

    const { uploadIdProofToS3 } = require("../utils/s3Utils");
    const imageName = await uploadIdProofToS3(file, "-profile-pic");
    await presenter.update({ image_name: imageName });
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Update Success",
        message: "Profile picture updated successfully",
      },
    };
  } catch (error) {
    console.error("updateProfilePic Service Error:", error);

    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Get Audio List By Type Service
 * Handles the request to get audio list by type for presenter and returns appropriate response
 * @param {Object} payload - The request object containing userLoginToken and type
 * @param {string} payload.userLoginToken - The login token of the presenter
 * @param {string} payload.type - The type of audio to be fetched (e.g., "small", "background")
 * @return {Object} - An object containing statusCode and response with audio list or error message
 */
exports.getAudioListByType = async (payload) => {
  try {
    const { userLoginToken, type } = payload;
    if (!userLoginToken || !type) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and type are required",
        },
      };
    }

    const audioList = await AudioMaster.findAll({
      attributes: ["id", "name", "audio_filename", "audio_icon", "audio_type"],
      where: {
        audio_type: type,
        active: 1,
      },
    });

    const responseArray = await Promise.all(
      audioList.map(async (audio) => {
        let audioIcon = "";
        if (type === "small" && audio.audio_icon) {
          const ext = path.extname(audio.audio_icon);
          const fileName = path.basename(audio.audio_icon, ext).toLowerCase();
          const audioIconKey = `${fileName}_crop${ext}`;
          audioIcon =
            (await getSignedUrlForS3(
              audioIconKey,
              awsConfig.folders.images || "images",
            )) || "";
        }
        const audioFile = await getSignedUrlForS3(
          audio.audio_filename,
          awsConfig.folders.audios || "audios",
        );

        return {
          id: audio.id,
          name: audio.name,
          audioIcon: audioIcon,
          audioFile: audioFile,
        };
      }),
    );

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Audio list retrieved successfully",
        data: responseArray,
      },
    };
  } catch (error) {
    console.error("getAudioListByType Service Error:", error);

    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Get Topic Details Service
 * Handles the request to get topic details for presenter and returns appropriate response
 * @param {Object} payload - The request object containing userLoginToken and topicId
 * @param {string} payload.userLoginToken - The login token of the presenter
 * @param {number} payload.topicId - The ID of the topic to fetch details for
 * @return {Object} - An object containing statusCode and response with topic details or error message
 */
exports.getTopicDetails = async (payload) => {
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

    if (isNaN(topicId) || Number(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findOne({
      attributes: [
        "id",
        "campaign_name",
        "total_prizes",
        "video_text",
        "video_link",
        "sponsor_image",
      ],
      where: {
        id: topicId,
      },
    });

    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          status: "false",
          message: "Topic not found",
        },
      };
    }

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Topic details retrieved successfully",
        data: {
          id: topicDetails.id,
          campaignName: topicDetails.campaign_name,
          totalPrizes: topicDetails.total_prizes,
          videoText: topicDetails.video_text,
          videoLink: topicDetails.video_link,
          sponsorImage:
            (await getSignedUrlForS3(
              topicDetails.sponsor_image,
              awsConfig.folders.images || "images",
            )) || "",
        },
      },
    };
  } catch (error) {
    console.error("getTopicDetails Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Get Topic Questions Service
 * Handles the request to get topic questions for presenter and returns appropriate response
 * @param {Object} payload - The request object containing userLoginToken and topicId
 * @param {string} payload.userLoginToken - The login token of the presenter
 * @param {number} payload.topicId - The ID of the topic to fetch questions for
 * @return {Object} - An object containing statusCode and response with topic questions or error message
 */
exports.getTopicQuestions = async (payload) => {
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

    if (isNaN(topicId) || Number(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
        },
      };
    }

    const questions = await QuizTopicQuestions.findAll({
      attributes: [
        "id",
        "question",
        "option1",
        "option2",
        "option3",
        "option4",
        "correct_option",
        "question_time",
      ],
      where: {
        topic_id: topicId,
      },
      order: [["question_no", "ASC"]],
    });
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Questions retrieved successfully",
        data: questions,
      },
    };
  } catch (error) {
    console.error("getTopicQuestions Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Get Topics By Contest ID Service
 * Handles the request to get topics by contest ID for presenter and returns appropriate response
 * @param {Object} payload - The request object containing userLoginToken and contestId
 * @param {string} payload.userLoginToken - The login token of the presenter
 * @param {number} payload.contestId - The ID of the contest to fetch topics for
 * @return {Object} - An object containing statusCode and response with topics list or error message
 */
exports.getTopicsByContestId = async (payload) => {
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

    if (isNaN(contestId) || Number(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "contestId must be a valid number",
        },
      };
    }

    const topics = await QuizContestTopics.findAll({
      attributes: [
        "id",
        "campaign_name",
        "total_prizes",
        "video_text",
        "video_filename",
        "video_link",
        "sponsor_image",
      ],
      where: {
        contest_id: contestId,
        status: TOPIC_SCHEDULED,
      },
      order: [["topic_no", "ASC"]],
    });

    const responseArray = await Promise.all(
      topics.map(async (topic) => {
        let sponsorImage = "";
        if (topic.sponsor_image) {
          const ext = path.extname(topic.sponsor_image);
          const fileName = path
            .basename(topic.sponsor_image, ext)
            .toLowerCase();
          const sponsorImageKey = `${fileName}_crop${ext}`;
          sponsorImage =
            (await getSignedUrlForS3(
              sponsorImageKey,
              awsConfig.folders.images || "images",
            )) || "";
        }
        let videoFile = "";
        if (topic.video_filename) {
          videoFile = await getSignedUrlForS3(
            topic.video_filename,
            awsConfig.folders.videos || "videos",
          );
        }

        return {
          id: topic.id,
          campaignName: topic.campaign_name,
          totalPrizes: topic.total_prizes,
          videoText: topic.video_text,
          videoLink: topic.video_link,
          videoFile,
          sponsorImage,
        };
      }),
    );

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Topics retrieved successfully",
        data: responseArray,
      },
    };
  } catch (error) {
    console.error("getTopicsByContestId Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};

/**
 * Get Upcoming Quiz Details Service
 * Handles the request to get upcoming quiz details for presenter and returns appropriate response
 * @return {Object} - An object containing statusCode and response with upcoming quiz details or error message
 */
exports.getUpcomingQuizDetails = async () => {
  try {
    const upcomingQuiz = await QuizContestMaster.findOne({
      attributes: [
        "id",
        "contest_starttime",
        "video_start_datetime",
        "video_end_datetime",
        "total_topics",
      ],
      where: {
        contest_starttime: {
          [Op.gt]: new Date(),
        },
      },
      include: [
        {
          model: QuizContestTopics,
          where: {
            status: TOPIC_SCHEDULED,
          },
          required: true,
        },
      ],
      order: [["contest_starttime", "ASC"]],
    });

    if (!upcomingQuiz) {
      return {
        statusCode: 200,
        response: {
          status: false,
          title: "No Upcoming Quiz",
          message: "There are no upcoming quizzes scheduled at the moment",
        },
      };
    }

    const topics = await QuizContestTopics.findAll({
      attributes: ["video_text", "video_link", "video_filename"],
      where: {
        contest_id: upcomingQuiz.id,
        status: TOPIC_SCHEDULED,
      },
      order: [["topic_no", "ASC"]],
    });

    const responseTopics = await Promise.all(
      topics.map(async (topic) => {
        return {
          "videoText": topic.video_text,
          "videoURL": (await getSignedUrlForS3(
            topic.video_filename,
            awsConfig.folders.videos || "videos",
          )) || "",
          "videoLink": topic.video_link
        };
      }),
    );

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Upcoming quiz details retrieved successfully",
        data: {
          id: upcomingQuiz.id,
          contestStartTime: upcomingQuiz.contest_starttime,
          videoStartDatetime: upcomingQuiz.video_start_datetime,
          videoEndDatetime: upcomingQuiz.video_end_datetime,
          totalTopics: upcomingQuiz.total_topics,
          topics: responseTopics,
        },
      },
    };
  } catch (error) {
    console.error("getUpcomingQuizDetails Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};


/**
 @param {Object} payload - The request object containing userLoginToken and contestId
 @param {string} payload.userLoginToken - The login token of the presenter
 @param {number} payload.contestId - The ID of the contest to fetch details for
 @return {Object} - An object containing statusCode and response with contest details or error message

 @description his service function retrieves the details of a quiz contest for a presenter based on the provided contest ID.
  It first validates the input parameters and checks if the presenter is authenticated using the login token. 
  If the presenter is valid, it fetches all topics associated with the specified contest that are scheduled. 
  
@auther  vishal shinde

@route POST /presenter/getPresenterContestDetails
@access Private
 */


exports.getPresenterContestDetails = async (payload) => {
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

    // check presenters login token is valid or not
    const presenter = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!presenter) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token",
        },
      };
    }
    // get Topics
    const topics = await QuizContestTopics.findAll({
      where: {
        contest_id: contestId,
        status: { [Op.gte]: TOPIC_SCHEDULED },
      },
    });
    const responseArray = [];
    for (const topic of topics) {
      const responseObj = {};
      responseObj.topicNo = topic.topic_no;
      responseObj.timeSpent = "";


      // Prize Template Image
      const prizeTemplate = await PrizeTemplateMaster.findByPk(
        topic.prize_template_id
      );

      if (prizeTemplate && prizeTemplate.template) {
        const fileName = prizeTemplate.template.split(".")[0].toLowerCase();
        const ext = prizeTemplate.template.split(".")[1];
        responseObj.templateImageURL =
          IMAGE_BASE_URL +
          fileName +
          "_crop." +
          ext;
      }

      // Sponsor Image
      if (topic.sponsor_image) {
        const fileName = topic.sponsor_image.split(".")[0].toLowerCase();
        const ext = topic.sponsor_image.split(".")[1];
        responseObj.sponsorImageURL =
          IMAGE_BASE_URL +
          fileName +
          "_crop." +
          ext;
      }
      // Total Players
      const totalPlayers = await PlayerTopicsPlayed.count({
        where: { topic_id: topic.id },
      });
      responseObj.totalPlayers = totalPlayers;

      // Total Eliminated (status = 3)
      const totalEliminated = await PlayerTopicsPlayed.count({
        where: {
          topic_id: topic.id,
          status: 3,
        },
      });
      responseObj.totalEliminated = totalEliminated;

      // Kicked Users
      const kickedUsers = await PlayersKicked.count({
        where: { topic_id: topic.id },
      });
      responseObj.kickedUsers = kickedUsers;

      // Winner List
      const winners = await PlayerTopicsPlayed.findAll({
        where: {
          topic_id: topic.id,
          winner_no: { [Op.gt]: 0 },
        },
        order: [["winner_no", "ASC"]],
      });

      const winnerArr = [];

      for (const winner of winners) {
        const playerDetails = await Player.findByPk(winner.player_id);
        if (!playerDetails) continue;
        const winnerObj = {};
        winnerObj.name =
          playerDetails.first_name + " " + playerDetails.last_name;
        winnerObj.prize = topic[`prize${winner.winner_no}`];
        winnerObj.playerPic = "";
        if (playerDetails.profile_pic) {
          const fileName = playerDetails.profile_pic
            .split(".")[0]
            .toLowerCase();
          const ext = playerDetails.profile_pic.split(".")[1];
          winnerObj.playerPic =
            IMAGE_BASE_URL +
            fileName +
            "_crop." +
            ext;
        }
        winnerArr.push(winnerObj);
      }
      responseObj.winnerList = winnerArr;
      responseArray.push(responseObj);
    }
    return {
      statusCode: 200,
      response: responseArray,
    };
  } catch (error) {
    console.error("Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
};
