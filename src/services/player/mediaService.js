/**
 * @file mediaService.js
 * @description: Service for handling player media-related operations, such as retrieving audio lists based on type.
 * @author Saikat Roy
 * @version 1.0
 * @lastEditTime 2026-02-18
 * @lastEditedBy Saikat Roy
 */

const path = require("path");

const Player = require("../../models/playerModel");
const AudioMaster = require("../../models/audioMasterModel");
const BufferingVideoMaster = require("../../models/bufferingVideoMasterModel");
const AdvertiserMaster = require("../../models/advertiserModel");
const AdPackageMaster = require("../../models/adPackageModel");
const TopicVideoClicks = require("../../models/topicVideoClicksModel");
const QuizContestTopics = require("../../models/quizContestTopicsModel");
const TopicVideoViews = require("../../models/topicVideoViewsModel");

const { getSignedUrlForS3 } = require("../../utils/s3Utils");
const awsConfig = require("../../config/aws");

/**
 * Fetches a list of audio files from the database based on the specified type and returns their details along with signed URLs for accessing the audio files and icons from S3.
 * @param {Object} payload - The input payload containing the user login token, audio type, page, and limit for fetching the audio list.
 * @param {string} payload.userLoginToken - The login token of the player requesting the audio list.
 * @param {string} payload.type - The type of audio files to fetch (e.g., "small", "background").
 * @param {number} [payload.page=1] - The page number for pagination (starting from 1).
 * @param {number} [payload.limit=10] - The number of items per page.
 * @return {Object} - An object containing the status code and response message along with the list of audio files and their details if the operation is successful, or an error message if it fails.
 * @author Saikat Roy
 * @date 2026-02-18
 */
exports.getAudioListByType = async (payload) => {
  try {
    const { userLoginToken, type, page = 1, limit = 10 } = payload;
    const parsedPage = parseInt(page, 10) || 1;
    const parsedLimit = parseInt(limit, 10) || 10;
    if (!userLoginToken || !type) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and type are required",
        },
      };
    }

    const player = await Player.findOne({
      where: {
        app_login_token: userLoginToken.replace("Bearer ", "").trim(),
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

    const offset = (parsedPage - 1) * parsedLimit;
    const totalCount = await AudioMaster.count({
      where: {
        audio_type: type,
        active: 1,
      },
    });

    const audioList = await AudioMaster.findAll({
      attributes: ["id", "name", "audio_filename", "audio_icon", "audio_type"],
      where: {
        audio_type: type,
        active: 1,
      },
      limit: parsedLimit,
      offset: offset,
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

    const totalPages = Math.ceil(totalCount / parsedLimit);

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Audio list retrieved successfully",
        data: responseArray,
        pagination: {
          totalCount,
          currentPage: parsedPage,
          totalPages,
          limit: parsedLimit,
        },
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
 * Fetches a list of buffering videos for a specific contest from the database and returns their details along with signed URLs for accessing the video files and images from S3.
 * @param {Object} payload - The input payload containing the contest ID for which to fetch the buffering videos.
 * @param {number} payload.contestId - The ID of the contest for which to retrieve the buffering videos.
 * @param {number} [payload.page=1] - The page number for pagination (starting from 1).
 * @param {number} [payload.limit=10] - The number of items per page.
 * @return {Object} - An object containing the status code and response message along with the list of buffering videos and their details if the operation is successful, or an error message if it fails.
 * @author Saikat Roy
 * @date 2026-02-19
 */
exports.getBufferingVideosList = async (payload) => {
  try {
    const { contestId, page = 1, limit = 10 } = payload;
    const parsedPage = parseInt(page, 10) || 1;
    const parsedLimit = parseInt(limit, 10) || 10;
    if (!contestId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "contestId is required",
        },
      };
    }

    if (isNaN(contestId) || parseInt(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "contestId must be a positive integer",
        },
      };
    }

    const offset = (parsedPage - 1) * parsedLimit;
    const totalCount = await BufferingVideoMaster.count({
      where: {
        contest_id: contestId,
      },
    });

    const bufferingVideos = await BufferingVideoMaster.findAll({
      where: {
        contest_id: contestId,
      },
      include: [
        {
          model: AdvertiserMaster,
          attributes: ["first_name", "last_name"],
          include: [
            {
              model: AdPackageMaster,
              attributes: ["display_time"],
            },
          ],
        },
      ],
      order: [["display_order", "ASC"]],
      limit: parsedLimit,
      offset: offset,
    });

    const responseArray = bufferingVideos.map(async (video) => {
      return {
        id: video.id,
        advertiserName: `${video.AdvertiserMaster.first_name} ${video.AdvertiserMaster.last_name}`,
        advType: video.file_type,
        adTitle: video.video_title,
        adDisplayTime: video.AdvertiserMaster.AdPackageMaster.display_time,
        ad:
          video.file_type === "image"
            ? await getSignedUrlForS3(
                `${path.parse(video.image_name).name}_crop${path.extname(video.image_name)}`,
                awsConfig.folders.images || "images",
              )
            : await getSignedUrlForS3(
                video.video_file,
                awsConfig.folders.videos || "videos",
              ),
      };
    });

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Buffering videos list retrieved successfully",
        data: await Promise.all(responseArray),
        pagination: {
          totalCount,
          currentPage: parsedPage,
          totalPages: Math.ceil(totalCount / parsedLimit),
          limit: parsedLimit,
        },
      },
    };
  } catch (error) {
    console.error("getBufferingVideosList Service Error:", error);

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
 * Increments the click count for a specific topic video when a user clicks on it. This function validates the input, checks the user's authentication, and updates the click count in the database for both the TopicVideoClicks and QuizContestTopics models.
 * @param {*} payload - An object containing the user login token and the topic ID for which to increment the click count.
 * @param {string} payload.userLoginToken - The login token of the player who clicked on the topic video.
 * @param {number} payload.topicId - The ID of the topic video for which to increment the click count.
 * @returns {Object} - An object containing the status code and response message indicating the success or failure of the operation, along with appropriate error messages for validation errors, authentication failures, or server errors.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.incrementTopicVideoClick = async (payload) => {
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

    if(isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a positive integer",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({where: {app_login_token: token, is_deleted: 0}});
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    await Promise.all([
      TopicVideoClicks.create({
        user_id: player.id,
        topic_id: topicId,
      }),
      QuizContestTopics.increment("video_clicks", { where: { id: topicId } }),
    ]);

    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Topic video click count incremented successfully",
      },
    };
  } catch (error) {
    console.error("incrementTopicVideoClick Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
}

exports.topicVideoView = async (payload) => {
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

    if(isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a positive integer",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({where: {app_login_token: token, is_deleted: 0}});
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    await Promise.all([
      TopicVideoViews.create({
        user_id: player.id,
        topic_id: topicId,
      }),
      QuizContestTopics.increment("video_views", { where: { id: topicId } }),
    ]);
    
    return {
      statusCode: 200,
      response: {
        status: true,
        title: "Success",
        message: "Topic video view count incremented successfully",
      },
    };
  } catch (error) {
    console.error("topicVideoView Service Error:", error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "Internal server error",
      },
    };
  }
}