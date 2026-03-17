/**\
 * @file contestService.js
 * @description Service layer for handling contest-related operations for players.
 * @author Saikat Roy
 * @version 1.0
 * @lastEditTime 2026-02-23
 * @lastEditedBy Saikat Roy
 */

const { Op } = require("sequelize");
const sequelize = require("../../config/dbConnect");

const aws = require("../../config/aws");
const { getSignedUrlForS3 } = require("../../utils/s3Utils");
const { TOPIC_SCHEDULED, getTopicStatus } = require("../../config/topicStatus");

const Player = require("../../models/playerModel");
const PrizeTemplateMaster = require("../../models/prizeTemplateMasterModel");
const QuizContestTopics = require("../../models/quizContestTopicsModel");
const QuizTopicQuestions = require("../../models/quizTopicQuestionsModel");
const QuizQuestionsDificulties = require("../../models/quizQuestionsDificultiesModel");
const QuizContestMaster = require("../../models/quizContestMasterModel");
const PlayerContests = require("../../models/playerContestsModel");
const PlayerTopicsPlayed = require("../../models/playerTopicsPlayedModel");
const AppShare = require("../../models/appShareModel");
const PlayerTopicAnswers = require("../../models/playerTopicAnswersModel");

/**
 * Retrieves detailed information about a specific topic, including its status, participants, and related media.
 * @param {*} payload  - An object containing the necessary parameters to identify the topic and retrieve its details.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {int} payload.topicId - The ID of the topic for which details are being requested.
 * @return {Object} An object containing the topic details, including status, participants, and related media.
 * @throws {Error} Throws an error if there is an issue retrieving the topic details.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getTopicDetails = async (payload) => {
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
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const videoUrl = await getSignedUrlForS3(
      topicDetails.video_filename,
      aws.folders.videos,
    );
    const sponsorImageUrl = await getSignedUrlForS3(
      topicDetails.sponsor_image,
      aws.folders.images,
    );
    const prizeTemplate = await PrizeTemplateMaster.findByPk(
      topicDetails.prize_template_id,
    );
    const templateImageUrl = await getSignedUrlForS3(
      prizeTemplate.template,
      aws.folders.images,
    );

    const response = {
      id: topicDetails.id,
      campaignName: topicDetails.campaign_name,
      totalPrizes: topicDetails.total_prizes,
      videoText: topicDetails.video_text,
      videoURL: videoUrl,
      videoLink: topicDetails.video_link,
      prize1: topicDetails.prize1,
      prize2: topicDetails.prize2,
      prize3: topicDetails.prize3,
      sponsor_image: sponsorImageUrl,
      templateImageURL: templateImageUrl,
    };

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topic details retrieved successfully",
        data: response,
      },
    };
  } catch (error) {
    throw error;
  }
};

exports.getTopicQuestions = async (payload) => {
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
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const questions = await QuizTopicQuestions.findAll({
      attributes: [
        "id",
        "question_no",
        "question",
        "option1",
        "option2",
        "option3",
        "option4",
        "question_type",
        "correct_option",
        "audio_file",
        "video_file",
      ],
      where: { topic_id: topicId },
      order: [["question_no", "ASC"]],
      include: [
        {
          model: QuizQuestionsDificulties,
          attributes: ["dificulty_name"],
        },
      ],
    });

    const formattedQuestions = questions.map(async (question) => {
      const res = {
        id: question.id,
        questionNo: question.question_no,
        questionType: question.question_type,
        questionText: question.question,
        option1: question.option1,
        option2: question.option2,
        option3: question.option3,
        option4: question.option4,
        correctOption: question.correct_option,
        difficultyLevel:
          question["10_4_quiz_questions_dificulty"]?.dificulty_name ?? "",
      };

      if (question.question_type === "audio") {
        const audioUrl = await getSignedUrlForS3(
          question.audio_file,
          aws.folders.audios,
        );
        res.audio_file = audioUrl;
      }

      if (question.question_type === "video") {
        const videoUrl = await getSignedUrlForS3(
          question.video_file,
          aws.folders.videos,
        );
        res.video_file = videoUrl;
      }

      return res;
    });

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topic questions retrieved successfully",
        data: await Promise.all(formattedQuestions),
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves the list of topics for a specific contest, including topic details and status.
 * @param {*} payload - An object containing the necessary parameters to identify the contest and retrieve its topics.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {int} payload.contestId - The ID of the contest for which topics are being requested.
 * @return {Object} An object containing the list of topics for the specified contest, including their details and status.
 * @throws {Error} Throws an error if there is an issue retrieving the topics for the contest.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getTopicsByContestId = async (payload) => {
  try {
    const { userLoginToken, contestId } = payload;

    // Validate input parameters
    if (!userLoginToken || !contestId) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameters: userLoginToken and contestId",
        },
      };
    }

    if (isNaN(contestId) || parseInt(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Invalid contestId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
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
          aws.folders.videos,
        );
        const sponsorImageUrl = await getSignedUrlForS3(
          topic.sponsor_image,
          aws.folders.images,
        );
        const prizeTemplate = await PrizeTemplateMaster.findByPk(
          topic.prize_template_id,
        );
        const templateImageUrl = await getSignedUrlForS3(
          prizeTemplate.template,
          aws.folders.images,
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
    throw error;
  }
};

/**
 * Retrieves the list of upcoming quiz contests, including contest details and associated topic videos.
 * @param {*} payload - An object containing the necessary parameters to identify the user and retrieve upcoming quiz details.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @return {Object} An object containing the list of upcoming quiz contests, including contest details and associated topic videos.
 */
exports.getUpcomingQuizDetails = async (payload) => {
  try {
    const { userLoginToken } = payload;

    // Validate input parameters
    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameter: userLoginToken",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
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
              aws.folders.videos,
            );
            const sponsorImageUrl = await getSignedUrlForS3(
              topic.sponsor_image,
              aws.folders.images,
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
    throw error;
  }
};

/**
 * Retrieves the list of contests that the user has joined, including contest details and participation status.
 * @param {*} payload - An object containing the necessary parameters to identify the user and retrieve their joined contests.
 * @returns {Object} An object containing the list of contests that the user has joined, including contest details and participation status.
 * @throws {Error} Throws an error if there is an issue retrieving the user's joined contests.
 * @author Saikat Roy
 * @date 2026-02-23
 */
exports.getUserJoinedContests = async (payload) => {
  try {
    const { userLoginToken } = payload;

    // Validate input parameters
    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameter: userLoginToken",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    // Fetch contests joined by the user
    const joinedContests = await PlayerContests.findAll({
      where: { player_id: player.id },
      include: [
        {
          model: QuizContestMaster,
          attributes: ["id", "contest_starttime", "contest_endtime"],
          required: true,
        },
        {
          model: PlayerTopicsPlayed,
          as: "PlayerTopicsPlayed",
          where: { player_id: player.id },
          attributes: ["topic_id", "status", "winner_no"],
          required: false,
        },
      ],
    });

    const responseData = joinedContests.map((entry, index) => {
      let topicDetails = [];
      if (entry.PlayerTopicsPlayed && entry.PlayerTopicsPlayed.length > 0) {
        topicDetails = entry.PlayerTopicsPlayed.map((topic) => ({
          topicId: topic.topic_id,
          status: topic.status,
          statusText: getTopicStatus(topic.status),
          winnerNo: topic.winner_no,
        }));
      }

      return {
        contestNo: index + 1,
        contestId: entry.contest_id,
        contestDate: entry["10_4_quiz_contest_master"].contest_starttime,
        contestStartTime: entry["10_4_quiz_contest_master"].contest_starttime,
        contestEndTime: entry["10_4_quiz_contest_master"].contest_endtime,
        topicDetails: topicDetails,
      };
    });

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "User joined contests retrieved successfully",
        data: responseData,
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves the list of winners for a specific topic, including their details and participation status.
 * @param {*} payload - An object containing the necessary parameters to identify the topic and retrieve its winners.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {int} payload.topicId - The ID of the topic for which winners are being requested.
 * @returns {Object} An object containing the list of winners for the specified topic, including their details and participation status.
 * @throws {Error} Throws an error if there is an issue retrieving the winners for the topic.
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
    const player = await Player.findOne({ where: { app_login_token: token } });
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
 * Allows a player to join a contest by providing the contest ID and necessary details.
 * @param {*} payload - An object containing the necessary parameters for a player to join a contest.
 * @param {string} payload.userLoginToken - The login token of the player attempting to join the contest.
 * @param {int} payload.contestId - The ID of the contest that the player wishes to join.
 * @return {Object} An object containing the status and message indicating the result of the join contest operation.
 * @throws {Error} Throws an error if there is an issue with the join contest operation.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.joinContest = async (payload) => {
  try {
    const { userLoginToken, contestId } = payload;

    // Validate input parameters
    if (!userLoginToken || !contestId) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameters: userLoginToken and contestId",
        },
      };
    }

    if (isNaN(contestId) || parseInt(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Invalid contestId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const contestDetails = await QuizContestMaster.findByPk(contestId);
    if (!contestDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Contest not found",
        },
      };
    }

    // check kick status
    if (player.kicked != 0) {
      return {
        statusCode: 200,
        response: {
          title: "You have been kicked",
          message: "You have been kicked from joining the contest",
        },
      };
    }

    const existingEntry = await PlayerContests.findOne({
      where: {
        player_id: player.id,
        contest_id: contestId,
      },
    });
    if (existingEntry) {
      return {
        statusCode: 200,
        response: {
          title: "Already Joined",
          message: "Contest already joined",
        },
      };
    }

    const totalJoined = await PlayerContests.count({
      where: { contest_id: contestId },
    });
    if (totalJoined >= contestDetails.max_participants) {
      return {
        statusCode: 200,
        response: {
          title: "Entry Limit Exceeded",
          message: "Contest entry limit exceeded",
        },
      };
    }

    await PlayerContests.create({
      player_id: player.id,
      contest_id: contestId,
    });

    return {
      statusCode: 200,
      response: {
        title: "Contest Joined",
        message: "Contest joined successfully",
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Allows a player to join a contest topic by providing the topic ID and necessary details.
 * @param {*} payload - An object containing the necessary parameters for a player to join a contest topic.
 * @param {string} payload.userLoginToken - The login token of the player attempting to join the contest topic.
 * @param {int} payload.topicId - The ID of the contest topic that the player wishes to join.
 * @returns {Object} An object containing the status and message indicating the result of the join contest topic operation.
 * @throws {Error} Throws an error if there is an issue with the join contest topic operation.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.joinContestTopic = async (payload) => {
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
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    if (player.kicked != 0) {
      return {
        statusCode: 200,
        response: {
          title: "You have been kicked",
          message: "You have been kicked from joining the topic",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const existingEntry = await PlayerTopicsPlayed.findOne({
      where: {
        player_id: player.id,
        topic_id: topicId,
      },
    });
    if (existingEntry) {
      return {
        statusCode: 200,
        response: {
          title: "Already Joined",
          message: "Topic already joined",
        },
      };
    }

    await PlayerTopicsPlayed.create({
      player_id: player.id,
      topic_id: topicId,
      contest_id: topicDetails.contest_id,
      winner_no: 0,
    });

    return {
      statusCode: 200,
      response: {
        title: "Topic Joined",
        message: "Topic joined successfully",
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Allows a presenter to join a contest as a presenter by providing the contest ID and necessary details.
 * @param {*} payload - An object containing the necessary parameters for a presenter to join a contest as a presenter.
 * @param {string} payload.userLoginToken - The login token of the presenter attempting to join the contest as a presenter.
 * @param {int} payload.contestId - The ID of the contest that the presenter wishes to join as a presenter.
 * @returns {Object} An object containing the status and message indicating the result of the presenter join contest operation.
 * @throws {Error} Throws an error if there is an issue with the presenter join contest operation.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.presenterJoinContest = async (payload) => {
  try {
    const { userLoginToken, contestId } = payload;

    // Validate input parameters
    if (!userLoginToken || !contestId) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameters: userLoginToken and contestId",
        },
      };
    }

    if (isNaN(contestId) || parseInt(contestId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Invalid contestId value",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const contestDetails = await QuizContestMaster.findByPk(contestId);
    if (!contestDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Contest not found",
        },
      };
    }

    if (player.user_type !== "presenter") {
      return {
        statusCode: 403,
        response: {
          title: "Forbidden",
          message: "Only presenters can join as presenter for a contest",
        },
      };
    }

    await contestDetails.update({ presenter_id: player.id });

    return {
      statusCode: 200,
      response: {
        title: "Presenter Joined",
        message: "Presenter joined the contest successfully",
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Allows a player to submit their answers for a specific topic question, including the selected option and joker usage.
 * @param {*} payload - An object containing the necessary parameters for a player to submit their answers for a topic question.
 * @param {string} payload.userLoginToken - The login token of the player submitting their answers.
 * @param {int} payload.topicId - The ID of the topic for which the answers are being submitted.
 * @returns {Object} An object containing the status and message indicating the result of the answer submission operation.
 * @throws {Error} Throws an error if there is an issue with the answer submission operation.
 * @author Saikat Roy
 * @date 2026-02-24
 */
exports.submitTopicAnswers = async (payload) => {
  try {
    const {
      userLoginToken,
      topicId,
      questionId,
      optionSelected = 0,
      jokerUsed = 0,
    } = payload;
    
    if(!userLoginToken || !topicId || !questionId) {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Missing required parameters: userLoginToken, topicId, and questionId",
        },
      };
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Invalid user login token",
        },
      };
    }

    const questionData = await QuizTopicQuestions.findByPk(questionId);
    if(!questionData) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Question not found",
        },
      };
    }
    
    const isCorrect = questionData.correct_option === optionSelected ? 1 : 0;

    await PlayerTopicAnswers.findOrCreate({
      where: {
        topic_id: topicId,
        player_id: player.id,
        question_id: questionId,
      },
      defaults: {
        contest_id: questionData.contest_id,
        option_selected: optionSelected,
        is_correct: isCorrect,
        joker_used: jokerUsed,
      },
    });

    let message = "Question submitted successfully";
    if (jokerUsed == 1 && (!optionSelected || optionSelected === "null")) {
      message = "Joker Used successfully!";
    }

    return {
      statusCode: 200,
      response: {
        title: "Update Success",
        message: message,
      },
    };
  } catch (error) {
    throw error;
  }
}