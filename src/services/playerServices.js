/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Description: player services file
 */

const Player = require("../models/playerModel");
const AppShare = require("../models/appShareModel");
const BufferingVideoMaster = require("../models/bufferingVideoMasterModel");
const PlayerTopicsPlayed = require("../models/playerTopicsPlayedModel");
const PlayerPrizeClaims = require("../models/playerPrizeClaimsModel");
const QuizContestMaster = require("../models/quizContestMasterModel");
const QuizContestTopics = require("../models/quizContestTopicsModel");
const ContactEnquiry = require("../models/contactEnquiryModel");
const PlayersKicked = require("../models/playersKickedModel");
const PlayerUnkickRequest = require("../models/playerUnkickRequestModel");

const PrizeTemplateMaster = require("../models/prizeTemplateMasterModel");
const bcrypt = require("bcrypt");
const sharp = require("sharp");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { hashPassword, comparePassword } = require("../utils/bcryptUtils");
const { generateToken } = require("../utils/authUtils");
const { generateOTP } = require("../utils/authUtils");
const { uploadToS3, getSignedUrlForS3, uploadIdProofToS3 } = require("../utils/s3Utils");
const path = require("path");
const awsConfig = require("../config/aws");
const agoraService = require("./agoraService");
const crypto = require("crypto");
const loginOtpTemplate = require("../templates/loginOtpTemplate");
const sendMail = require("../utils/mailUtils/sendMailUtils");
const forgetPasswordOtpTemplate = require("../templates/forgetPasswordOtpTemplate");
const ChargesMaster = require("../models/ChargeMasterModel");
const {
  TOPIC_SCHEDULED,
  TOPIC_PRIZE_CLAIMED,
} = require("../config/topicStatus");
const moment = require("moment");
const UserChat = require("../models/userChatModel");
const PlayerContests = require("../models/playerContestsModel");
const QuizContestPrizeMaster = require("../models/quizContestPrizeMasterModel");

exports.signUpPlayer = async (payload, loggedInUser = null) => {
  try {
    const { firstName, lastName, email, mobile, username, password, gender, dob, country, area } = payload;
    if (!firstName || !lastName || !email || !mobile || !password) {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Required fields are missing",
        },
      };
    }
    if (String(firstName).trim() === "") {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Enter First Name",
          message: "Please enter first name",
        },
      };
    }

    const emailExists = await Player.findOne({
      where: { email },
      attributes: ["id"],
    });

    if (emailExists) {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Player already exists",
          message: "Player already exists with this email id",
        },
      };
    }

    const mobileExists = await Player.findOne({
      where: { mobile },
      attributes: ["id"],
    });

    if (mobileExists) {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Player already exists",
          message: "Player already exists with this mobile number",
        },
      };
    }
    if (username && String(username).trim() !== "") {
      const usernameExists = await Player.findOne({
        where: { username },
        attributes: ["id"],
      });
      if (usernameExists) {
        return {
          error: true,
          statusCode: 400,
          response: {
            title: "Player already exists",
            message: "Player already exists with this username",
          },
        };
      }
    }

    const hashedPassword = await hashPassword(password);

    const otp = generateOTP(4);

    // Create player first
    const player = await Player.create({
      first_name: firstName,
      last_name: lastName,
      email,
      mobile,
      username: username || null,
      password: hashedPassword,
      otp,
      active: 0,
      created_by: loggedInUser ? loggedInUser.id : 0,
      udid: payload.udid || null,
      gender: payload.gender || null,
      dob: payload.dob || null,
      country: payload.country || null,
      area: payload.area || null,
    });

    const html = loginOtpTemplate({
      siteName: process.env.SITE_NAME,
      username: player.username || playerfirstName,
      otp,
    });

    const emailResult = await sendMail({
      to: [email],
      subject: `${process.env.SITE_NAME} - Signup OTP Verification`,
      html,
    });

    if (!emailResult.success) {
      console.error(
        `[Signup] OTP email failed for Player ${player.id}:`,
        emailResult.error,
      );
    }
    // Register user in Agora system
    // Agora requires a username. If not provided in payload, use mobile as fallback.
    const agoraUsername =
      username && String(username).trim() !== "" ? username : mobile;

    // Call Agora registration
    const agoraResult = await agoraService.registerUserInAgora(
      agoraUsername,
      "104gameapp", // Hardcoded default password
      agoraUsername, // Nickname should match username
    );

    if (!agoraResult || !agoraResult.success) {
      console.error(`[Signup] Agora registration failed for user ${player.id}`);

      const playerSafe = player.toJSON();
      delete playerSafe.password;

      return {
        error: false,
        statusCode: 200,
        response: {
          status: true,
          title: "Registration Successful",
          message: "Registration Successful",
          otp,
          player: playerSafe,
        },
      };
    }

    // Agora registration successful
    // Update player with Agora fields
    await player.update({
      agora_uuid: agoraResult.uuid,
      agora_response: agoraResult.response,
      udid: agoraResult.uuid,
    });

    const playerSafe = player.toJSON();
    delete playerSafe.password;

    // Return success response
    return {
      error: false,
      statusCode: 200,
      response: {
        status: true,
        title: "Registration Successful",
        message: "Registration Successful",
        otp,
        player: playerSafe,
      },
    };
  } catch (error) {
    console.error("signUpPlayer ERROR =>", error);
    // Return server error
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

// Login user
const updateLastLoginTimeAndLoginToken = async (userId, data, loginToken) => {
  const updateData = {
    app_login_token: loginToken,
  };

  if (data.FCMToken && String(data.FCMToken).trim() !== "") {
    updateData.fcm_token = String(data.FCMToken).trim();
  }

  if (data.udid && String(data.udid).trim() !== "") {
    updateData.udid = String(data.udid).trim();
  }
  await Player.update(updateData, {
    where: { id: userId },
  });
  return loginToken;
};

exports.loginPlayer = async (payload) => {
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
          message: "Please enter valid username",
        },
      };
    }

    // const player = await Player.findOne({
    //   where: { username },
    // });
    const player = await Player.findOne({
      where: { username: String(username).trim(), is_deleted: 0 },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    const isMatch = await comparePassword(String(password), player.password);
    if (!isMatch) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid Login",
        },
      };
    }

    // Account inactive
    if (String(player.active) !== "1") {
      return {
        statusCode: 403,
        response: {
          status: "false",
          message: "Account is not active",
        },
      };
    }

    const jwtToken = await generateToken(player);
    // const loginToken = await generateToken(player);
    // await player.update({ app_login_token: loginToken });
    await updateLastLoginTimeAndLoginToken(player.id, payload, jwtToken);

    const userData = player.toJSON();
    delete userData.password;

    // return token in response + userData
    userData.app_login_token = jwtToken;

    return {
      statusCode: 200,
      response: {
        status: "true",
        message: "Login Successfull",
        userData,
        loginToken: jwtToken,
      },
    };
  } catch (error) {
    console.error("loginPlayer ERROR =>", error);
    // throw error
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

// forget password send otp

exports.sendForgetPasswordOtp = async ({ email }) => {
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
  await Player.update({ otp }, { where: { id: user.id } });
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

// Reset Password for user
exports.resetPassword = async (payload) => {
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

    // Find user by token (must be logged in)
    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
        active: 1,
      },
    });

    if (!player) {
      // User not found - "Invalid Account Details"
      return {
        statusCode: 401,
        response: null, // 401 with empty body
      };
    }

    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password in database
    await player.update({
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

// Share App service to handle app sharing operation for player
exports.shareApp = async (payload) => {
  try {
    const { userLoginToken } = payload;

    // Validate required field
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

    // Check if token is empty string
    if (String(userLoginToken).trim() === "") {
      return {
        error: true,
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "We are unable to process the request at the moment",
        },
      };
    }

    // Find user by token
    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken.trim(),
        is_deleted: 0, // CRITICAL: Matches PHP's is_deleted=0 check
      },
    });

    if (!player) {
      // User not found - matches PHP's http_response_code(HTTP_401)
      // PHP just sends 401 status with NO JSON response
      return {
        error: true,
        statusCode: 401,
        response: null, // NO JSON RESPONSE - just 401 status
      };
    }

    // Insert into app_share_details table
    await AppShare.create({
      player_id: player.id,
      // created will be automatically set to CURRENT_TIMESTAMP
    });

    // Return success response
    return {
      error: false,
      statusCode: 200,
      response: {
        status: "true",
        title: "Share Success",
        message: "App Shared successfully",
      },
    };
  } catch (error) {
    console.err("shareApp ERROR =>", error);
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

/*
 * @Author: Abhishek Aringale Abhishekaringale@novaklickglobal.com
 * @Description: logout player service to handle player logout operation
 */

//logout user
exports.logoutPlayer = async (userLoginToken) => {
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

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Session expired",
          message: "Please login again",
        },
      };
    }

    // Clear token
    await player.update({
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
    console.error("logoutPlayer ERROR =>", error);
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
 * Fetches authenticated player profile details.
 *
 * This function:
 * - Validates the decoded JWT payload
 * - Verifies the player exists and is not deleted
 * - Builds the public S3 profile image URL dynamically
 * - Returns sanitized player profile data for the app
 *
 * @author Abhishek Aringale
 *
 * @param {Object} playerPayload - Decoded JWT payload attached to the request
 * @param {number} playerPayload.id - Unique ID of the authenticated player
 */
exports.getPlayerDetails = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized" },
      };
    }

    // PHP-equivalent DB validation
    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: { message: "Session expired" },
      };
    }

    let profilePic = "";
    if (player.profile_pic) {
      const ext = path.extname(player.profile_pic);
      const name = path.basename(player.profile_pic, ext).toLowerCase();
      const croppedFileName = `${name}_crop${ext}`;

      profilePic =
        (await getSignedUrlForS3(croppedFileName, awsConfig.folders.images)) ||
        "";
    }

    const playerData = player.toJSON();

    return {
      statusCode: 200,
      response: playerData,
    };
  } catch (error) {
    console.error("getPlayerDetails SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};

// Submits an account deletion request for a player
exports.requestAccountDelete = async (payload) => {
  const { userLoginToken, message: deleteMessage } = payload;
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: {
          title: "Session expired",
          message: "Please login again",
        },
      };
    }

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Session expired",
          message: "Please login again",
        },
      };
    }

    await ContactEnquiry.create({
      player_id: player.id,
      first_name: player.first_name,
      last_name: player.last_name,
      email: player.email,
      mobile: player.mobile,
      purpose: "Request to Delete Account",
      message: deleteMessage || "",
    });

    // Soft delete player
    await player.update({
      is_deleted: 1,
      app_login_token: "",
      fcm_token: "",
    });

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Request Submitted Successfully",
        message:
          "We have received your account deletion request, It will be process within 48 hours.",
      },
    };
  } catch (error) {
    console.error("requestAccountDelete SERVICE ERROR =>", error);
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
 * Retrieves a unique chat ID.
 * Validates user existence and ensures a single chat session is maintained.
 *
 * @param {Object} payload - The input payload containing sender and receiver details.
 * @param {number} payload.senderId - The ID of the authenticated player.
 * @param {number} payload.receiverId - The ID of the other user to initiate or retrieve chat with.
 *
 * @returns {Object} - An object containing the status code and response with chat ID data or failure message.
 *
 * @author Abhishek Aringale
 * @date 2026-02-23
 */

exports.contestChatroom = async (userLoginToken, contestId) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized" },
      };
    }

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: { message: "Session expired" },
      };
    }

    const contest = await QuizContestMaster.findOne({
      where: { id: contestId },
    });

    if (!contest) {
      return {
        statusCode: 404,
        response: { message: "Contest not found" },
      };
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        chatroom_id: contest.chatroom_id,
      },
    };
  } catch (error) {
    console.error("getContestChatroom SERVICE ERROR =>", error);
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
 * @Date: 2026-02-04 10:53:58
 */
exports.updatePlayerProfile = async (payload) => {
  try {
    const { userLoginToken, firstName, lastName, dob, country, password, gender, area } = payload;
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

    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });

    if (!player) {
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
    if (dob) updateData.dob = dob;
    if (country) updateData.country = country;
    if (password) updateData.password = await bcrypt.hash(password, 10);
    if (gender) updateData.gender = gender;
    if (area) updateData.area = area;

    await player.update(updateData);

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

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-04 10:53:58
 */
exports.updatePlayerPic = async ({ userLoginToken, file }) => {
  let response = {};
  const token = userLoginToken.replace("Bearer ", "");
  try {
    if (!token || !file) {
      response.title = "Server Error";
      response.message = "userLoginToken and file are required fields";
      return { statusCode: 400, response };
    }
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!player) {
      response.title = "Unauthorized";
      response.message = "Unauthorized user";
      return { statusCode: 401, response };
    }
    const username = player.username.toLowerCase();
    const baseName = `${username}_${Date.now()}`;
    const croppedWebp = await sharp(file.buffer)
      .resize({ width: 200 })
      .webp({ quality: 90 })
      .toBuffer();
    const croppedFileName = `${baseName}_crop.webp`;
    const s3Key = `images/${croppedFileName}`;
    const imageUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_S3_REGION}.amazonaws.com/${s3Key}`;

    await uploadToS3({
      buffer: croppedWebp,
      key: s3Key,
      contentType: "image/webp",
    });
    await player.update({
      profile_pic: `${baseName}.webp`,
    });
    response.status = "true";
    response.title = "Update Success";
    response.message = "Profile Pic updated successfully";
    response.profile_pic = imageUrl;
    return { statusCode: 200, response };
  } catch (error) {
    console.error("updatePlayerPic Service Error:", error);
    response.title = "Server Error";
    response.message = "Internal server error";
    return { statusCode: 500, response };
  }
};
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
    const player = await Player.findOne({
      where: {
        email,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 404,
        response: {
          status: "false",
          message: "Player not found",
        },
      };
    }
    if (String(player.otp) !== String(otp)) {
      return {
        statusCode: 401,
        response: {
          status: "false",
          message: "Invalid OTP",
        },
      };
    }
    const loginToken = await generateToken(player);
    player.active = true;
    player.app_login_token = loginToken;
    if (fcmToken) {
      player.fcm_token = fcmToken;
    }
    await player.save();
    return {
      statusCode: 200,
      response: {
        status: "true",
        message: "Login Successfull",
        userData: {
          ...player.toJSON(),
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
 * Buffers an ad view for a given ad ID by incrementing the total_views count in the database.
 * Validates the input and checks if the ad exists before updating.
 * @param {Object} payload - The input payload containing the adId.
 * @param {number} payload.adId - The ID of the ad to buffer the view for.
 * @return {Object} - An object containing the status code and response message indicating success or failure of the operation.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.bufferingAdViews = async (payload) => {
  try {
    const { adId } = payload;

    if (!adId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "adId is required",
        },
      };
    }

    if (isNaN(adId) || Number(adId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "adId is not valid",
        },
      };
    }

    const ad = await BufferingVideoMaster.findOne({
      where: {
        id: adId,
      },
    });

    if (!ad) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Ad not found",
        },
      };
    }

    await ad.update({
      total_views: ad.total_views + 1,
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "View Updated Successfully",
        message: "View Updated Successfully",
      },
    };
  } catch (error) {
    console.error("bufferingAdViews Service Error:", error);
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
 * Checks for any pending prize claims for a player based on their login token.
 * @param {Object} payload - The input payload containing the userLoginToken.
 * @param {string} payload.userLoginToken - The login token of the player to check for pending prize claims.
 * @return {Object} - An object containing the status code and response message indicating whether there are pending claims or not, along with relevant contest details if applicable.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.checkPendingPrizeClaim = async (payload) => {
  try {
    const { userLoginToken } = payload;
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

    const player = await Player.findOne({
      where: {
        app_login_token: token,
        active: 1,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    // Fetch all claimed topic IDs for the player
    const claims = await PlayerPrizeClaims.findAll({
      attributes: ["topic_id"],
      where: {
        player_id: player.id,
      },
    });
    const claimedTopicIds = claims.map((claim) => claim.topic_id);

    // Fetch pending claims where status=2 and topic_id is not in claimedTopicIds
    const pendingClaim = await PlayerTopicsPlayed.findAll({
      where: {
        status: 2,
        player_id: player.id,
        topic_id: {
          [Op.notIn]: claimedTopicIds.length > 0 ? claimedTopicIds : [0],
        },
      },
      order: [["id", "DESC"]],
    });

    if (pendingClaim && pendingClaim.length > 0) {
      // return all the pending claims with contest details
      const claims = pendingClaim.map((claim) => {
        return {
          ...claim.toJSON(),
        };
      });
      return {
        statusCode: 200,
        response: {
          status: "true",
          claims,
        },
      };
    }

    return {
      statusCode: 200,
      response: {
        status: "false",
        title: "No Pending Claims",
        message: "No Pending Claims",
      },
    };
  } catch (error) {
    console.error("checkPendingPrizeClaim Service Error:", error);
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
 * Checks if a player with the given email exists for social login and returns appropriate response.
 * @param {Object} payload - The input payload containing the email for social login check.
 * @param {string} payload.email - The email address to check for existing player.
 * @return {Object} - An object containing the status code and response message indicating whether the player exists or not, along with player details if applicable.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.checkPlayerSocialLogin = async (payload) => {
  try {
    const { email } = payload;

    if (!email) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Email is required",
        },
      };
    }

    const emailTrimmed = String(email).trim();
    if (
      emailTrimmed === "" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)
    ) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Email is not valid",
        },
      };
    }

    const player = await Player.findOne({
      where: {
        email: emailTrimmed,
        is_deleted: 0,
      },
    });
    if (player) {
      if (player.user_type == "player") {
        if (player.active === 1) {
          const loginToken = await generateToken(player);
          await player.update({ app_login_token: loginToken });

          return {
            statusCode: 200,
            response: {
              status: "true",
              existingUser: "true",
              message: "Login Successful",
              userData: player,
              loginToken,
            },
          };
        } else {
          return {
            statusCode: 400,
            response: {
              status: "false",
              message: "Account not active",
            },
          };
        }
      } else {
        return {
          statusCode: 400,
          response: {
            status: "false",
            message: "Only player can login using social login",
          },
        };
      }
    } else {
      return {
        statusCode: 200,
        response: {
          status: "true",
          existingUser: "false",
          message: "New User",
        },
      };
    }
  } catch (error) {
    console.error("checkPlayerSocialLogin Service Error:", error);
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
 * Eliminates a player from a contest by updating their status in the player_topics_played table based on the provided topic ID and user login token.
 * @param {Object} payload - The input payload containing the user login token and topic ID for elimination.
 * @param {string} payload.userLoginToken - The login token of the player to be eliminated.
 * @param {number} payload.topicId - The ID of the topic for which the player is to be eliminated.
 * @return {Object} - An object containing the status code and response message indicating the success or failure of the elimination operation.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.eliminatePlayer = async (payload) => {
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

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const playerTopic = await PlayerTopicsPlayed.findOne({
      where: {
        topic_id: topicId,
        player_id: player.id,
      },
    });
    if (!playerTopic) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Player topic record not found",
        },
      };
    }

    await playerTopic.update({
      status: 3, // Set status to '3' for elimination
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Player Eliminated",
        message: "Player Eliminated Successfully",
      },
    };
  } catch (error) {
    console.error("eliminatePlayer Service Error:", error);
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
 * Ends a contest by updating the contest_endtime, contest_end, ended_by, and status fields in the quiz_contest_master table based on the provided contest ID and user login token.
 * @param {Object} payload - The input payload containing the user login token and contest ID for ending the contest.
 * @param {string} payload.userLoginToken - The login token of the presenter requesting to end the contest.
 * @param {number} payload.contestId - The ID of the contest to be ended.
 * @return {Object} - An object containing the status code and response message indicating the success or failure of the contest ending operation.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.endContest = async (payload) => {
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
          message: "contestId is not valid",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    if (player.user_type !== "presenter") {
      return {
        statusCode: 403,
        response: {
          title: "Forbidden",
          message: "Only presenter can end the contest",
        },
      };
    }

    const contest = await QuizContestMaster.findOne({
      where: {
        id: contestId,
      },
    });
    if (!contest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Contest not found",
        },
      };
    }

    const now = new Date().toISOString().slice(0, 19).replace("T", " ");

    await contest.update({
      contest_endtime: now,
      contest_end: 1,
      ended_by: "presenter",
      status: "Quiz Completed",
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Contest Ended",
        message: "Contest Ended Successfully",
      },
    };
  } catch (error) {
    console.error("endContest Service Error:", error);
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
 * Get details if the player is kicked
 * @author Sanket Dhengre
 * @date 2026-02-23
 * @param {string} userLoginToken - Player's login token
 */
exports.getKickedDetails = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized" },
      };
    }

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
      attributes: ["id", "kicked"],
    });

    if (!player) {
      return {
        statusCode: 401,
        response: { message: "Session expired" },
      };
    }

    if (player.kicked === 1) {
      const kickRow = await PlayersKicked.findOne({
        where: { player_id: player.id },
        order: [["id", "DESC"]],
      });

      if (!kickRow) {
        return {
          statusCode: 200,
          response: {
            status: "false",
            title: "Not kicked",
            message: "Not kicked",
          },
        };
      }

      const responseObj = {
        status: "true",
        kick_id: kickRow.id,
        kicked_reason: kickRow.kicked_reason,
      };

      const checkUnkickRS = await PlayerUnkickRequest.count({
        where: { kick_id: kickRow.id },
      });

      responseObj.unkickRequestSubmitted =
        checkUnkickRS === 0 ? "false" : "true";

      return {
        statusCode: 200,
        response: responseObj,
      };
    } else {
      return {
        statusCode: 200,
        response: {
          status: "false",
          title: "Not kicked",
          message: "Not kicked",
        },
      };
    }
  } catch (error) {
    console.error("getKickedDetails SERVICE ERROR =>", error);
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
 * @param {string} type - The type of quiz charge to retrieve (e.g., 'weekday', 'weekend').
 * @returns {Object|null} - An object containing the quiz charge details for the specified type, or null if not found.
 * @description This function retrieves a unique quiz charge record from the ChargesMaster table based on the provided charge type.
 * It returns the charge details as a plain JavaScript object if found, or null if no matching record exists.
 *
 * @route GET /api/get-charges/
 * @access Public
 *
 *
 * @author vishal shinde
 * @date 2026-02-18
 * */

// get charges api services

const buildChargeObject = (row) => {
  const charge = {
    sponsor_logo_charge: row.sponsor_logo_charge,
    basic_charge: row.basic_charge,
    video_link_charge: row.video_link_charge,
    min_sponsorship_charge: row.min_sponsorship_charge,
  };

  for (let i = 0; i <= 5; i++) {
    charge[`presenterAudio${i}Charge`] = row[`presenter_audio${i}_charge`];
    charge[`presenterAudioVideo${i}Charge`] =
      row[`presenter_audio_video${i}_charge`];
  }

  return charge;
};

exports.getUniqueQuizChargeByType = async (type) => {
  return await ChargesMaster.findOne({
    where: { charge_type: type },
    raw: true,
  });
};

exports.getAllQuizCharges = async () => {
  const response = {};
  const weekdayRow = await exports.getUniqueQuizChargeByType("weekday");
  if (weekdayRow) {
    response.weekday = buildChargeObject(weekdayRow);
  }
  const weekendRow = await exports.getUniqueQuizChargeByType("weekend");
  if (weekendRow) {
    response.weekend = buildChargeObject(weekendRow);
  }
  return response;
};

/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-23
 *
 * @summary
 * Fetches joined contest details for a user, including topics,
 * winners, prizes, images, and claim status.
 */

const AWS_LINK = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_S3_REGION}.amazonaws.com/${process.env.AWS_S3_BUCKET_IMAGES_FOLDER}/`;

function formatPlayerTopicStatus(status) {
  const map = {
    1: "Joined",
    2: "Winner",
    3: "Eliminated",
    4: "Kicked",
  };
  return map[status] || "";
}

function buildImageURL(fileName) {
  if (!fileName) return "";

  const name = fileName.split(".")[0].toLowerCase().replace(/\s+/g, "-");

  const ext = fileName.split(".").pop();

  return `${AWS_LINK}${name}_crop.${ext}`;
}

exports.getJoinedContestDetails = async (payload) => {
  try {
    const { userLoginToken, contestId } = payload || {};

    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Token missing",
        },
      };
    }

    const token = userLoginToken?.replace("Bearer ", "").trim();

    if (!token) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid token format",
        },
      };
    }
    const player = await Player.findOne({
      where: { app_login_token: token, is_deleted: 0 },
    });

    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user token",
        },
      };
    }

    const playedTopics = await PlayerTopicsPlayed.findAll({
      where: {
        player_id: player.id,
        contest_id: contestId,
      },
    });

    const response = [];

    for (const played of playedTopics) {
      const topic = await QuizContestTopics.findByPk(played.topic_id);
      if (!topic) continue;

      const topicObj = {
        topicNo: topic.topic_no,
        status: formatPlayerTopicStatus(played.status),
        winnerNo: played.winner_no,
        winnerVideo: topic.winner_video ? VIDEO_URL + topic.winner_video : "",
      };

      const template = await PrizeTemplateMaster.findByPk(
        topic.prize_template_id,
      );

      topicObj.templateImageURL = template?.template
        ? buildImageURL(template.template, IMAGE_URL)
        : "";

      topicObj.sponsorImageURL = topic.sponsor_image
        ? buildImageURL(topic.sponsor_image, IMAGE_URL)
        : "";

      const winners = await PlayerTopicsPlayed.findAll({
        where: {
          topic_id: played.topic_id,
          winner_no: { [Op.gt]: 0 },
        },
        order: [["winner_no", "ASC"]],
      });

      const winnerList = [];

      for (const winner of winners) {
        const winnerPlayer = await Player.findByPk(winner.player_id);
        if (!winnerPlayer) continue;

        const claim = await PlayerPrizeClaims.findOne({
          where: {
            topic_id: topic.id,
            player_id: winnerPlayer.id,
          },
        });

        winnerList.push({
          name: `${winnerPlayer.first_name} ${winnerPlayer.last_name}`,
          prize: topic[`prize${winner.winner_no}`],
          playerPic: winnerPlayer.profile_pic
            ? buildImageURL(winnerPlayer.profile_pic, IMAGE_URL)
            : "",
          claimSubmitted: !!claim,
        });
      }
      topicObj.winnerList = winnerList;
      response.push(topicObj);
    }

    return {
      statusCode: 200,
      response: {
        title: "Success",
        data: response,
      },
    };
  } catch (error) {
    console.error("getJoinedContestDetails Error:", error);

    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: error.message || "Something went wrong",
      },
    };
  }
};

/**
 * Get presenter contests
 * @param {string} userLoginToken - Player's login token
 * @param {string} sortBy - Sort order filter
 * @author Sanket Dhengre
 * @date 2026-02-23
 */
exports.getPresenterContests = async (userLoginToken, sortBy) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized" },
      };
    }

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
      attributes: ["id"],
    });

    if (!player) {
      return {
        statusCode: 401,
        response: { message: "Session expired" },
      };
    }

    const presenter_id = player.id.toString();

    let whereCond = {
      presenter_id: presenter_id,
      contest_end: 1,
    };

    if (sortBy === "currentMonth") {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = String(currentDate.getMonth() + 1).padStart(2, "0");
      whereCond.contest_date = {
        [Op.startsWith]: `${currentYear}-${currentMonth}`,
      };
    }

    const userContests = await QuizContestMaster.findAll({
      where: whereCond,
      order: [["id", "ASC"]],
    });

    const formatDateTimeStrings = (dateTimeStr) => {
      if (!dateTimeStr) return { dateStr: "", timeStr: "" };
      let dStr = dateTimeStr;
      if (typeof dStr === "string" && dStr.includes(" ")) {
        dStr = dStr.replace(" ", "T");
      }
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return { dateStr: "", timeStr: "" };

      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      const dateStr = `${dd}/${mm}/${yyyy}`;

      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const ampm = hours >= 12 ? "pm" : "am";
      hours = hours % 12;
      hours = hours ? hours : 12;
      const timeStr = `${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;

      return { dateStr, timeStr };
    };

    const responseArray = [];
    let i = 1;

    for (const contest of userContests) {
      const topics = await QuizContestTopics.findAll({
        where: {
          contest_id: contest.id,
          status: {
            [Op.gte]: parseInt(TOPIC_SCHEDULED, 10),
          },
        },
        attributes: ["topic_no"],
        order: [["topic_no", "ASC"]],
      });

      const contestStartParams = formatDateTimeStrings(
        contest.contest_starttime,
      );
      const contestEndParams = formatDateTimeStrings(contest.contest_endtime);

      const responseObj = {
        contestNo: i++,
        contestId: contest.id,
        contestDate: contestStartParams.dateStr,
        contestStartTime: contestStartParams.timeStr,
        contestEndTime: contestEndParams.timeStr,
        topicDetails: topics.map((topic) => ({
          topicNo: topic.topic_no,
        })),
      };

      responseArray.push(responseObj);
    }

    return {
      statusCode: 200,
      response: responseArray,
    };
  } catch (error) {
    console.error("getPresenterContests SERVICE ERROR =>", error);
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
 * @author Abhishek Aringale
 * @date 2026-02-23
 * @function monthlyPresenterContestsWinners
 * @description
 * Retrieves all quiz contests created by the authenticated presenter
 * within the current calendar month where at least one topic has been
 * played with status = 2.
 *
 * Business Logic:
 * - Validates login token
 * - Fetches presenter details
 * - Filters contests by:
 *     • presenter_id
 *     • created date within current month
 *     • related PlayerTopicsPlayed.status = 2
 * - Returns formatted contest data
 *
 * @param {string} userLoginToken - Bearer authentication token
 * @returns {Object} statusCode and response payload
 */

exports.monthlyPresenterContestsWinners = async (userLoginToken) => {
  try {
    if (!userLoginToken) {
      return {
        statusCode: 401,
        response: { message: "Unauthorized access" },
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
        statusCode: 401,
        response: { message: "Session expired. Please login again." },
      };
    }

    const presenterId = user.id;

    // Use formatted IST string to match MySQL DATETIME
    const startOfMonth = moment()
      .startOf("month")
      .format("YYYY-MM-DD HH:mm:ss");

    const endOfMonth = moment().endOf("month").format("YYYY-MM-DD HH:mm:ss");

    const contests = await QuizContestMaster.findAll({
      where: {
        presenter_id: presenterId,
        created: {
          [Op.between]: [startOfMonth, endOfMonth],
        },
      },
      include: [
        //quiz_contest_master WHERE id IN (SELECT contest_id FROM player_topics_played WHERE status=2)
        {
          model: PlayerTopicsPlayed,
          where: { status: 2 },
          attributes: [],
          required: true,
        },
      ],
      order: [["id", "ASC"]],
    });

    let i = 1;

    const responseArray = contests.map((contest) => ({
      contestNo: i++,
      contestId: contest.id,
      contestDate: moment(contest.contest_starttime).format("DD MMM YYYY"),
      contestStartTime: moment(contest.contest_starttime).format("hh:mm a"),
      contestEndTime: moment(contest.contest_endtime).format("hh:mm a"),
    }));

    return {
      statusCode: 200,
      response: responseArray,
    };
  } catch (error) {
    console.error("monthlyPresenterContestsWinners SERVICE ERROR =>", error);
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
 * @author Abhijit Suryawanshi
 * @date 2026-02-24
 * @function getPreviousContestWinners
 * @description
 * Fetches the most recent completed contest (before today)
 * and returns topic-wise winner details for that contest.
 */
exports.getPreviousContestWinners = async (userToken) => {
  const token = userToken?.replace("Bearer ", "").trim();
  const TOPIC_SCHEDULED = 7;

  const playerRecord = await Player.findOne({
    where: {
      app_login_token: token,
      is_deleted: 0,
    },
  });

  if (!playerRecord) {
    return {
      statusCode: 401,
      response: {
        title: "Unauthorized",
        message: "Invalid user token",
      },
    };
  }

  const todayDate = new Date().toISOString().split("T")[0];

  const previousContest = await QuizContestMaster.findOne({
    where: {
      contest_date: { [Op.lt]: todayDate },
      contest_end: 1,
    },
    order: [["contest_date", "DESC"]],
  });

  if (!previousContest) return {};

  const result = {
    contestDate: previousContest.contest_date,
    contestId: previousContest.id,
    topicDetails: [],
  };

  const topicList = await QuizContestTopics.findAll({
    where: {
      contest_id: previousContest.id,
      status: { [Op.gte]: TOPIC_SCHEDULED },
    },
  });

  for (const topicRow of topicList) {
    const templateRecord = await PrizeTemplateMaster.findByPk(
      topicRow.prize_template_id,
    );

    const topicData = {
      topicNo: topicRow.topic_no,
      templateImageURL: templateRecord
        ? buildImageURL(templateRecord.template)
        : "",
      sponsorImageURL: buildImageURL(topicRow.sponsor_image),
      winnerList: [],
    };

    const winnerRows = await PlayerTopicsPlayed.findAll({
      where: {
        topic_id: topicRow.topic_no,
        winner_no: { [Op.gt]: 0 },
      },
      order: [["winner_no", "ASC"]],
    });
    for (const winnerRow of winnerRows) {
      const winnerPlayer = await Player.findByPk(winnerRow.player_id);

      topicData.winnerList.push({
        name: winnerPlayer
          ? `${winnerPlayer.first_name} ${winnerPlayer.last_name}`
          : "",
        prize: topicRow[`prize${winnerRow.winner_no}`],
        playerPic: winnerPlayer?.profile_pic
          ? buildImageURL(winnerPlayer.profile_pic)
          : "",
      });
    }

    result.topicDetails.push(topicData);
  }

  return result;
};

/**
 * @auther vishal shinde
 * @description this service is used to saveChat history of player  in database
 * 
 * @param {Object} payload - The input payload containing the user login token, contest ID, topic ID, and chat message to be saved.
 * @param {string} payload.userLoginToken - The login token of the player whose chat history is to be saved.
  * @param {number} payload.contestId - The ID of the contest associated with the chat message.
  * @param {number} payload.topicId - The ID of the topic associated with the chat message.
  * @param {string} payload.message - The chat message to be saved in the database.
  * @return {Object} - An object containing the status code and response message indicating the success or failure of the chat history saving operation.
  *
  *@route POST /api/saveChat
  * @access Private
  
 */

exports.submitChat = async ({ userLoginToken, topicId, message }) => {
  try {
    const user = await Player.findOne({
      where: {
        app_login_token: userLoginToken,
        is_deleted: 0,
      },
    });

    if (!user) {
      return {
        statusCode: 401,
        response: {
          title: "unauthorized",
          message: "invalid user token",
        },
      };
    }

    const chatMessage = await UserChat.create({
      topic_id: topicId,
      player_id: user.id,
      message,
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "message submitted",
        message: "Chat message save successfully",
      },
    };
  } catch (error) {
    console.error("Chat services Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "server error",
        message: "we are unable to process the request at the moment",
      },
    };
  }
};

/**
 * @author Abhishek Aringale
 * @date 2026-02-25
 * @function unkickRequestPlayer
 * @description
 * Creates a new unkick request if not already submitted
 * with status = 0 for the given kickId.
 */

exports.unkickRequestPlayer = async (userLoginToken, kickId, message) => {
  try {
    if (!userLoginToken || !kickId) {
      return {
        statusCode: 400,
        response: {
          title: "Server Error",
          message: "Invalid request parameters",
        },
      };
    }

    // Validate user
    const user = await Player.findOne({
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

    // Check if request already exists
    const existingRequest = await PlayerUnkickRequest.findOne({
      where: {
        kick_id: kickId,
        status: 0,
      },
    });

    if (existingRequest) {
      return {
        statusCode: 409,
        response: {
          status: "false",
          title: "Request Submit Failed",
          message: "Unkick request already submitted",
        },
      };
    }

    await PlayerUnkickRequest.create({
      kick_id: kickId,
      message: message || "",
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Request Submitted",
        message: "Unkick request submitted Successfully",
      },
    };
  } catch (error) {
    console.error("submitUnkickRequest SERVICE ERROR =>", error);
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
 * Retrieves the prize details for the authenticated player.
 * @param {Object} payload - The input payload containing the user login token and any additional query parameters.
 * @param {string} payload.userLoginToken - The login token of the player for whom the prize details are to be retrieved.
 * @returns {Object} - An object containing the status code and response message with the prize details or error information.
 *
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.getMyPrizeDetails = async (payload) => {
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

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const playerTopics = await PlayerTopicsPlayed.findAll({
      attributes: ["winner_no"],
      where: {
        player_id: player.id,
        contest_id: contestId,
        status: 2,
      },
      include: [
        {
          model: QuizContestTopics,
          attributes: ["id", "topic_no"],
          include: [
            {
              model: PlayerPrizeClaims,
              attributes: ["id", "status"],
              as: "prizeClaims",
              where: {
                player_id: player.id,
              },
              required: false,
            },
          ],
        },
      ],
    });

    const response = playerTopics.map((pt) => {
      const topic = pt.QuizContestTopic;
      const claim = topic.prizeClaims[0];
      return {
        topicId: topic.id,
        topicNo: topic.topic_no,
        winnerNo: pt.winner_no,
        claimSubmitted: !!claim,
        claimStatus: claim
          ? claim.status === 0
            ? "Claim Submitted"
            : "Claim Settled"
          : "No Claim",
        prizeClaimDetails: claim || {},
      };
    });

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Prize Details Retrieved",
        message: "Prize details retrieved successfully",
        data: response,
      },
    };
  } catch (error) {
    console.error("getMyPrizeDetails SERVICE ERROR =>", error);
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
 * Retrieves a list of prizes won by the authenticated player, with optional sorting by current month.
 * @param {Object} payload - The input payload containing the user login token and sorting preference.
 * @param {string} payload.userLoginToken - The login token of the player for whom the prize list is to be retrieved.
 * @param {string} [payload.sortBy] - Optional sorting parameter (e.g., "currentMonth") to filter prizes by the current month.
 * @return {Object} - An object containing the status code and response message with the list of prizes or error information.
 *
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.getMyPrizesList = async (payload) => {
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
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,
      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const playerId = player.id;

    let whereCond = {
      player_id: playerId,
    };
    if (sortBy === "currentMonth") {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = String(currentDate.getMonth() + 1).padStart(2, "0");
      whereCond.created = {
        [Op.startsWith]: `${currentYear}-${currentMonth}`,
      };
    }

    const playerContests = await PlayerContests.findAll({
      where: whereCond,
      include: [
        {
          model: QuizContestMaster,
          attributes: ["contest_starttime"],
        },
        {
          model: PlayerTopicsPlayed,
          as: "PlayerTopicsPlayed",
          where: {
            player_id: playerId,
          },
          attributes: ["id"],
          required: true,
          include: [
            {
              model: QuizContestPrizeMaster,
              as: "prize_details",
              attributes: ["prize_type", "prize"],
            },
          ],
        },
      ],
    });

    const response = playerContests.map((pc, index) => ({
      contestNo: index + 1,
      contestId: pc.contest_id,
      contestDate: pc["10_4_quiz_contest_master"]
        ? new Date(
            pc["10_4_quiz_contest_master"].contest_starttime,
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "",
      prize_details:
        pc.PlayerTopicsPlayed &&
        pc.PlayerTopicsPlayed.map((pt) => pt.prize_details || {}),
    }));

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "My Prizes List",
        message: "My prizes list retrieved successfully",
        data: response,
      },
    };
  } catch (error) {
    console.error("getMyPrizesList SERVICE ERROR =>", error);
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
 * Submits a prize claim for a player based on the provided details and updates the topic status to "Prize Claimed".
 * @param {Object} payload - The input payload containing the user login token, topic ID, and prize claim details.
 * @param {string} payload.userLoginToken - The login token of the player submitting the prize claim.
 * @param {number} payload.topicId - The ID of the topic for which the prize claim is being submitted.
 * @param {string} [payload.mobile] - The mobile number of the player (optional).
 * @param {string} [payload.email] - The email address of the player (optional).
 * @param {string} [payload.address] - The address of the player (optional).
 * @param {Object} [payload.id_proof] - The ID proof file object containing the file data and metadata (optional).
 * @param {string} [payload.bank_name] - The name of the player's bank (optional, required if UPI ID is not provided).
 * @param {string} [payload.bank_account_no] - The bank account number of the player (optional, required if UPI ID is not provided).
 * @param {string} [payload.ifsc_code] - The IFSC code of the player's bank branch (optional, required if UPI ID is not provided).
 * @param {string} [payload.bank_branch] - The branch of the player's bank (optional, required if UPI ID is not provided).
 * @param {string} [payload.upi_id] - The UPI ID of the player (optional, required if bank details are not provided).
 * @return {Object} - An object containing the status code and response message indicating the success or failure of the prize claim submission.
 * 
 * @route POST /api/submitPrizeClaim
 * @access Private
 *
 * @author Saikat Roy
 * @date 2026-03-06
 */
exports.submitPrizeClaim = async (payload) => {
  try {
    const {
      userLoginToken,
      topicId,
      mobile,
      email,
      address,
      id_proof,
      bank_name,
      bank_account_no,
      ifsc_code,
      bank_branch,
      upi_id,
    } = payload;

    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and topicId are required",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({
      where: {
        app_login_token: token,
        is_deleted: 0,      },
    });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const existingClaim = await PlayerPrizeClaims.findOne({
      where: {
        topic_id: topicId,
        player_id: player.id,
      },
    });
    if (existingClaim) {
      return {
        statusCode: 409,
        response: {
          status: "false",
          title: "Claim Submission Failed",
          message: "Prize claim already submitted for this topic",
        },
      };
    }

    if (!bank_name && !upi_id) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Either bank details or UPI ID is required",
        },
      };
    }

    const newClaim = await PlayerPrizeClaims.create({
      topic_id: topicId,
      player_id: player.id,
      mobile,
      email,
      address,
      bank_name: bank_name || null,
      bank_account_no: bank_account_no || null,
      ifsc_code: ifsc_code || null,
      bank_branch: bank_branch || null,
      upi_id: upi_id || null,
      id_proof: '',
      status: 0,
    });

    const claimId = newClaim.id;

    // Handle ID proof upload if provided
    if (id_proof) {
      const idProof = id_proof[0] || id_proof; // Handle both single and multiple file uploads
      const fileName = `claim_${claimId}_id_proof.${idProof.originalname.split(".").pop()}`;
      const filePath = `${awsConfig.folders.images}/${fileName}`;
      console.log("Uploading ID proof to S3 with filePath:", filePath);
      await uploadToS3({ buffer: idProof.buffer, filePath, mimetype: idProof.mimetype });

      await newClaim.update({ id_proof: fileName });
    }

    await QuizContestTopics.update(
      { status: TOPIC_PRIZE_CLAIMED },
      { where: { id: topicId } },
    );

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Claim Submitted",
        message: "Prize claim submitted successfully",
      },
    };
  } catch (error) {
    console.error("submitPrizeClaim SERVICE ERROR =>", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "An unexpected error occurred",
      },
    };
  }
};
