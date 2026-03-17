/**
 * @file sponsorService.js
 * @description Service for handling sponsor-related operations in the player module, such as adding topics.
 * @author Saikat Roy
 * @date 2026-02-19
 * @version 1.0
 */

const { Op } = require("sequelize");

const Admin = require("../../models/adminModel");
const Player = require("../../models/playerModel");
const QuizContestTopics = require("../../models/quizContestTopicsModel");
const QuizContestMaster = require("../../models/quizContestMasterModel");
const QuizTopicQuestions = require("../../models/quizTopicQuestionsModel");
const PrizeTemplateMaster = require("../../models/prizeTemplateMasterModel");
const PlayerTopicsPlayed = require("../../models/playerTopicsPlayedModel");
const PlayerPrizeClaims = require("../../models/playerPrizeClaimsModel");
const QuizTimeMaster = require("../../models/quizTimeMasterModel");
const PlayersKicked = require("../../models/playersKickedModel");
const QuizQuestionsDificulties = require("../../models/quizQuestionsDificultiesModel");

const { uploadToS3, getSignedUrlForS3 } = require("../../utils/s3Utils");
const aws = require("../../config/aws");
const {
  TOPIC_DRAFT,
  TOPIC_PRIZE_SUBMITTED,
  TOPIC_QUIZ_SENT,
  getTopicStatus,
} = require("../../config/topicStatus");
const quizSentEmailerTemplate = require("../../templates/quizSentEmailerTemplate");
const sendMail = require("../../utils/mailUtils/sendMailUtils");

/**
 * Adds a new topic based on the provided topic details and returns the result to the client.
 * @param {Object} payload - An object containing the user login token and topic details.
 * @return {Object} - An object containing the status code and response message with the result of adding the topic or an error message if the operation fails.
 * @author Saikat Roy
 * @date 2026-02-19
 */
exports.addTopic = async (payload) => {
  try {
    const {
      userLoginToken,
      contestId,
      topicNo,
      campaignName,
      sponsorLogoPresenterScreen,
      presenterInterview,
      presenterTime,
      sponsorImage,
    } = payload;

    if (!userLoginToken || !contestId || !topicNo || !campaignName) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, contestId, topicNo, and campaignName are required",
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
          message: "Session expired, please login again",
        },
      };
    }

    const sponsorId = player.sponsor_id;
    if (!sponsorId) {
      return {
        statusCode: 403,
        response: {
          title: "Forbidden",
          message: "User is not associated with a sponsor",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(contestId);
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found",
        },
      };
    }

    const selectedDayCharge = quizContest.basic_charge;

    let sponsorLogoCharge = 0;
    if (sponsorLogoPresenterScreen == "1") {
      sponsorLogoCharge = quizContest.sponsor_logo_charge;
    }

    let presenterTimeCharge = 0;
    if (presenterInterview == "1") {
      presenterTimeCharge =
        quizContest[`presenter_audio${presenterTime}_charge`];
    } else if (presenterInterview == "2") {
      presenterTimeCharge =
        quizContest[`presenter_audio_video${presenterTime}_charge`];
    }

    const topicData = {
      contest_id: contestId,
      topic_no: topicNo,
      campaign_name: campaignName,
      sponsor_logo_presenter_screen: sponsorLogoPresenterScreen || 0,
      presenter_interview: presenterInterview || 0,
      presenter_time: presenterTime || 0,
      selected_day_charge: selectedDayCharge,
      sponsor_logo_charge: sponsorLogoCharge,
      presenter_time_charge: presenterTimeCharge,
      user_id: sponsorId,
      sponsor_id: sponsorId,
      created_by: sponsorId,
    };

    const newTopic = await QuizContestTopics.create(topicData);
    const topicId = newTopic.id;

    // Update last_modified_date in quizContestMaster
    await QuizContestMaster.update(
      {
        last_modified_date: new Date()
          .toISOString()
          .slice(0, 19)
          .replace("T", " "),
      },
      { where: { id: contestId } },
    );

    let sponsorImagePath = null;
    if (sponsorImage && sponsorImage.buffer) {
      const timestamp = Date.now();
      const fileExt = sponsorImage.originalname.split(".").pop().toLowerCase();
      const fileName = `${timestamp}_crop.${fileExt}`;
      const key = `${aws.folders.images}/${fileName}`;

      // Crop the image to width 150
      // const croppedBuffer = await sharp(sponsorImage.buffer)
      //   .resize(150, null, { withoutEnlargement: true })
      //   .toBuffer();

      await uploadToS3({
        buffer: sponsorImage.buffer,
        key: key,
        contentType: sponsorImage.mimetype,
      });

      sponsorImagePath = fileName;

      await QuizContestTopics.update(
        { sponsor_image: sponsorImagePath },
        { where: { id: topicId } },
      );
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Topic Added successfully",
        topicId: topicId,
      },
    };
  } catch (error) {
    console.error("Error in addTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while processing the request",
      },
    };
  }
};

/**
 * Deletes a topic based on the provided topic ID and returns the result to the client.
 * @param {Object} payload - An object containing the user login token and topic ID.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic to be deleted.
 * @return {Object} - An object containing the status code and response message with the result of deleting the topic or an error message if the operation fails.
 */
exports.deleteTopic = async (payload) => {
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
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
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

    if (topic.status == TOPIC_DRAFT) {
      await QuizContestTopics.destroy({ where: { id: topicId } });
      await QuizTopicQuestions.destroy({ where: { topic_id: topicId } });

      return {
        statusCode: 200,
        response: {
          status: "true",
          title: "Delete Success",
          message: "Topic deleted successfully",
        },
      };
    }

    return {
      statusCode: 400,
      response: {
        title: "Bad Request",
        message: "Only topics in draft status can be deleted",
      },
    };
  } catch (error) {
    console.error("Error in deleteTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while processing the request",
      },
    };
  }
};

/**
 * Duplicates a topic based on the provided topic ID and returns the result to the client.
 * @param {Object} payload - An object containing the user login token and topic ID.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic to be duplicated.
 * @param {number} payload.duplicateContestId - The ID of the contest to which the topic should be duplicated.
 * @return {Object} - An object containing the status code and response message with the result of duplicating the topic or an error message if the operation fails.
 */
exports.duplicateTopic = async (payload) => {
  try {
    const { userLoginToken, topicId, duplicateContestId } = payload;

    if (!userLoginToken || !topicId || !duplicateContestId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, and duplicateContestId are required",
        },
      };
    }

    if (
      isNaN(topicId) ||
      parseInt(topicId) <= 0 ||
      isNaN(duplicateContestId) ||
      parseInt(duplicateContestId) <= 0
    ) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId and duplicateContestId must be valid numbers",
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
          message: "Session expired, please login again",
        },
      };
    }

    const sponsorId = player.sponsor_id;
    if (!sponsorId) {
      return {
        statusCode: 403,
        response: {
          title: "Forbidden",
          message: "User is not associated with a sponsor",
        },
      };
    }

    const duplicateContest =
      await QuizContestMaster.findByPk(duplicateContestId);
    if (!duplicateContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Duplicate contest not found",
        },
      };
    }

    const topic = await QuizContestTopics.findOne({
      where: { id: topicId, contest_id: duplicateContestId },
    });
    if (!topic) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found",
        },
      };
    }

    const lastTopic = await QuizContestTopics.findOne({
      where: { contest_id: duplicateContestId },
      order: [["topic_no", "DESC"]],
    });

    const topicNo = lastTopic ? lastTopic.topic_no + 1 : 1;

    if (topicNo > 0) {
      const selectedDayCharge = duplicateContest.basic_charge;

      let sponsorLogoCharge = 0;
      if (topic.sponsor_logo_presenter_screen == "1") {
        sponsorLogoCharge = duplicateContest.sponsor_logo_charge;
      }

      let presenterTimeCharge = 0;
      if (topic.presenter_interview == "1") {
        presenterTimeCharge =
          duplicateContest[`presenter_audio${topic.presenter_time}_charge`];
      }
      if (topic.presenter_interview == "2") {
        presenterTimeCharge =
          duplicateContest[
            `presenter_audio_video${topic.presenter_time}_charge`
          ];
      }
      let videoLinkCharge = 0;
      if (topic.video_link) {
        videoLinkCharge = duplicateContest.video_link_charge;
      }

      const newTopic = await QuizContestTopics.create({
        contest_id: duplicateContestId,
        topic_no: topicNo,
        campaign_name: topic.campaign_name,
        sponsor_image: topic.sponsor_image,
        sponsor_logo_presenter_screen: topic.sponsor_logo_presenter_screen,
        presenter_interview: topic.presenter_interview,
        presenter_time: topic.presenter_time,
        selected_day_charge: selectedDayCharge,
        sponsor_logo_charge: sponsorLogoCharge,
        presenter_time_charge: presenterTimeCharge,
        video_text: topic.video_text,
        video_link: topic.video_link,
        video_link_charge: videoLinkCharge,
        video_filename: topic.video_filename,
        total_prizes: topic.total_prizes,
        prize_type: topic.prize_type,
        prize_template_id: topic.prize_template_id,
        prize1: topic.prize1,
        prize2: topic.prize2,
        prize3: topic.prize3,
        user_id: sponsorId,
        sponsor_id: sponsorId,
        created_by: sponsorId,
      });

      const quizTopicQuestions = await QuizTopicQuestions.findAll({
        where: { topic_id: topicId },
        order: [["question_no", "ASC"]],
      });

      for (const question of quizTopicQuestions) {
        await QuizTopicQuestions.create({
          contest_id: duplicateContestId,
          topic_id: newTopic.id,
          question_no: question.question_no,
          question: question.question,
          option1: question.option1,
          option2: question.option2,
          option3: question.option3,
          option4: question.option4,
          correct_option: question.correct_option,
          question_time: question.question_time,
          dificulty_id: question.dificulty_id,
          video_file: question.video_file,
          audio_file: question.audio_file,
        });
      }

      await QuizContestMaster.update(
        {
          last_modified_date: new Date()
            .toISOString()
            .slice(0, 19)
            .replace("T", " "),
        },
        { where: { id: duplicateContestId } },
      );

      return {
        statusCode: 200,
        response: {
          status: "true",
          title: "Duplicate Success",
          message: "Topic duplicated successfully",
        },
      };
    } else {
      return {
        statusCode: 400,
        response: {
          title: "Bad Request",
          message: "Invalid topic number calculated for duplication",
        },
      };
    }
  } catch (error) {
    console.error("Error in duplicateTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while processing the request",
      },
    };
  }
};

/**
 * Retrieves duplicate contest dates based on the provided topic ID and returns the result to the client.
 * @param {Object} payload - An object containing the user login token and topic ID.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @return {Object} - An object containing the status code and response message with the list of duplicate contest dates or an error message if the operation fails.
 */
exports.getDuplicateContestDates = async (payload) => {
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
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const sponsorId = player.sponsor_id;
    if (!sponsorId) {
      return {
        statusCode: 403,
        response: {
          title: "Forbidden",
          message: "User is not associated with a sponsor",
        },
      };
    }

    const duplicateContests = await QuizContestMaster.findAll({
      where: {
        contest_date: {
          [Op.gte]: new Date().toISOString().slice(0, 10),
        },
      },
      order: [["contest_date", "ASC"]],
    });

    const response = [];
    for (const contest of duplicateContests) {
      const lastTopic = await QuizContestTopics.findOne({
        where: { contest_id: contest.id },
        order: [["topic_no", "DESC"]],
      });
      if (lastTopic) {
        if (lastTopic.topic_no < contest.total_topics) {
          response.push({
            id: contest.id,
            contestDate: contest.contest_date.toISOString().slice(0, 10),
            topicNo: lastTopic ? lastTopic.topic_no + 1 : 1,
          });
        }
      } else {
        response.push({
          id: contest.id,
          contestDate: contest.contest_date.toISOString().slice(0, 10),
          topicNo: 1,
        });
      }
    }

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Duplicate contest dates retrieved successfully",
        data: response,
      },
    };
  } catch (error) {
    console.error("Error in getDuplicateContestDates:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while processing the request",
      },
    };
  }
};

/**
 * Retrieves the prize template for a sponsor and returns the result to the client.
 * @param {Object} payload - An object containing the user login token in the headers.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @returns {Object} - An object containing the status code and response message with the result of retrieving the prize template or an error message if the operation fails.
 */
exports.getPrizeTemplate = async (payload) => {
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
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const cashTemplate = await PrizeTemplateMaster.findAll({
      where: {
        template_type: "cash",
        is_deleted: 0,
        active: 1,
      },
    });

    const productTemplate = await PrizeTemplateMaster.findAll({
      where: {
        template_type: "product",
        is_deleted: 0,
        active: 1,
      },
    });

    const formattedCashTemplate = cashTemplate.map(async (template) => {
      const url = await getSignedUrlForS3(template.template);
      return {
        ...template.toJSON(),
        template_url: url,
      };
    });

    const formattedProductTemplate = productTemplate.map(async (template) => {
      const url = await getSignedUrlForS3(template.template);
      return {
        ...template.toJSON(),
        template_url: url,
      };
    });

    const cashData = await Promise.all(formattedCashTemplate);
    const productData = await Promise.all(formattedProductTemplate);

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Prize templates retrieved successfully",
        data: {
          cash: cashData,
          product: productData,
        },
      },
    };
  } catch (error) {
    console.error("Error in getPrizeTemplate:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving prize templates",
      },
    };
  }
};

/**
 * Retrieves question details for a sponsor and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and any necessary query parameters.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic for which to retrieve question details.
 * @param {number} payload.questionNo - The question number for which to retrieve details.
 * @returns {Object} An object containing the status code and response message with the result of retrieving question details or an error message if the operation fails.
 */
exports.getQuestionDetails = async (payload) => {
  try {
    const { userLoginToken, topicId, questionNo } = payload;

    if (!userLoginToken || !topicId || !questionNo) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken, topicId, and questionNo are required",
        },
      };
    }

    if (
      isNaN(topicId) ||
      parseInt(topicId) <= 0 ||
      isNaN(questionNo) ||
      parseInt(questionNo) <= 0
    ) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId and questionNo must be valid numbers",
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
          message: "Session expired, please login again",
        },
      };
    }

    const question = await QuizTopicQuestions.findOne({
      attributes: [
        "id",
        "question",
        "option1",
        "option2",
        "option3",
        "option4",
        "correct_option",
      ],
      where: {
        topic_id: topicId,
        question_no: questionNo,
      },
    });
    if (!question) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Question not found for the given topicId and questionNo",
        },
      };
    }

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Question details retrieved successfully",
        data: question,
      },
    };
  } catch (error) {
    console.error("Error in getQuestionDetails:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving question details",
      },
    };
  }
};

/**
 * Retrieves the list of questions for a given topic ID and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and the topic ID in the query parameters.
 * @returns {Object} An object containing the status code and response message with the list of questions for the topic or an error message if the operation fails.
 */
exports.getTopicQuestionList = async (payload) => {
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
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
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
        "correct_option",
      ],
      where: {
        topic_id: topicId,
      },
      order: [["question_no", "ASC"]],
    });

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topic question list retrieved successfully",
        data: questions,
        details: {
          totalQuestions: questions.length,
        },
      },
    };
  } catch (error) {
    console.error("Error in getTopicQuestionList:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving topic question list",
      },
    };
  }
};

/**
 * Settles a claim for a sponsor based on the provided claim details and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and the claim details in the body of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic for which the claim is being settled.
 * @param {number} payload.claimId - The ID of the claim to be settled.
 * @returns {Object} An object containing the status code and response message with the result of settling the claim or an error message if the operation fails.
 */
exports.settleClaim = async (payload) => {
  try {
    const { userLoginToken, topicId, claimId } = payload;

    if (!userLoginToken || !topicId || !claimId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, and claimId are required to settle a claim",
        },
      };
    }

    if (
      isNaN(topicId) ||
      parseInt(topicId) <= 0 ||
      isNaN(claimId) ||
      parseInt(claimId) <= 0
    ) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId and claimId must be valid numbers",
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
          message: "Session expired, please login again",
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

    const claimDetails = await PlayerPrizeClaims.findOne({
      where: { id: claimId, topic_id: topicId },
    });
    if (!claimDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Claim not found for the given claimId and topicId",
        },
      };
    }

    // const updatedClaims = await PlayerPrizeClaims.update(
    //   { status: 1 },
    //   { where: { id: claimId, topic_id: topicId } },
    // );
    claimDetails.status = 1;
    await claimDetails.save();

    const totalWinners = await PlayerTopicsPlayed.count({
      where: { topic_id: topicId, status: 2, winner_no: { [Op.gt]: 0 } },
    });
    const totalClaims = await PlayerPrizeClaims.count({
      where: { topic_id: topicId, status: 1 },
    });

    if (totalWinners === totalClaims) {
      await QuizContestTopics.update(
        { status: TOPIC_PRIZE_SUBMITTED },
        { where: { id: topicId } },
      );
      await QuizContestMaster.update(
        { status: "Claim Settled" },
        { where: { id: topicDetails.contest_id } },
      );
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Claim settled successfully",
        topicId: topicId,
      },
    };
  } catch (error) {
    console.error("Error in settleClaim:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while settling the claim",
      },
    };
  }
};

exports.confirmTopic = async (payload) => {
  try {
    const { userLoginToken, topicId } = payload;

    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken and topicId are required to confirm a topic",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findOne({
      where: { id: topicId },
    });
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    topicDetails.status = TOPIC_QUIZ_SENT;
    topicDetails.approved = 0;
    await topicDetails.save();

    const sponsorDetails = await Admin.findByPk(topicDetails.sponsor_id);
    const html = quizSentEmailerTemplate({
      siteName: process.env.SITE_NAME,
      logo: process.env.SITE_LOGO_URL,
      sponsorDetails: sponsorDetails,
      topicDetails: topicDetails,
    });

    const emailResponse = await sendMail({
      to: [process.env.ADMIN_EMAIL],
      subject: `${process.env.SITE_NAME} | New Quiz Topic Received`,
      html: html,
    });

    if (!emailResponse.success) {
      console.error(
        "Error sending quiz sent email:",
        emailResponse.error || emailResponse.message,
      );
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Topic Confirmed successfully",
        topicId: topicId,
      },
    };
  } catch (error) {
    console.error("Error in confirmTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while confirming the topic",
      },
    };
  }
};

/**
 * Updates a topic based on the provided topic details and returns the result to the client.
 * @param {Object} payload - An object containing the user login token in the headers and the topic details in the body of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic to be updated.
 * @param {string} payload.campaignName - The name of the campaign for the topic.
 * @param {string} payload.sponsorLogoPresenterScreen - A flag indicating whether the sponsor logo should be displayed on the presenter screen.
 * @param {string} payload.presenterInterview - A flag indicating whether there is a presenter interview for the topic.
 * @param {string} payload.presenterTime - The time duration of the presenter interview for the topic.
 * @param {Object} payload.sponsorImage - An object containing the sponsor image file details if a new image is being uploaded for the topic.
 * @returns {Object} - An object containing the status code and response message with the result of updating the topic or an error message if the operation fails.
 */
exports.updateTopic = async (payload) => {
  try {
    const {
      userLoginToken,
      topicId,
      campaignName,
      sponsorLogoPresenterScreen,
      presenterInterview,
      presenterTime,
      sponsorImage,
    } = payload;

    if (!userLoginToken || !topicId || !campaignName) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, and campaignName are required to update a topic",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findOne({
      where: { id: topicId },
    });
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(
      topicDetails.contest_id,
    );
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found for the given topic",
        },
      };
    }

    const selectedDayCharge = quizContest.basic_charge;

    let sponsorLogoCharge = 0;
    if (sponsorLogoPresenterScreen === "1") {
      sponsorLogoCharge = quizContest.sponsor_logo_charge;
    }

    let presenterTimeCharge = 0;
    if (presenterInterview === "1") {
      presenterTimeCharge =
        quizContest[`presenter_audio${presenterTime}_charge`];
    }

    if (presenterInterview === "2") {
      presenterTimeCharge =
        quizContest[`presenter_audio_video${presenterTime}_charge`];
    }

    topicDetails.campaign_name = campaignName;
    topicDetails.sponsor_logo_presenter_screen = sponsorLogoPresenterScreen;
    topicDetails.presenter_interview = presenterInterview;
    topicDetails.presenter_time = presenterTime;
    topicDetails.selected_day_charge = selectedDayCharge;
    topicDetails.sponsor_logo_charge = sponsorLogoCharge;
    topicDetails.presenter_time_charge = presenterTimeCharge;
    await topicDetails.save();

    if (sponsorImage && sponsorImage.buffer) {
      const timestamp = Date.now();
      const fileExt = sponsorImage.originalname.split(".").pop().toLowerCase();
      const fileName = `${timestamp}_crop.${fileExt}`;
      const key = `${aws.folders.images}/${fileName}`;

      // Crop the image to width 150
      // const croppedBuffer = await sharp(sponsorImage.buffer)
      //   .resize(150, null, { withoutEnlargement: true })
      //   .toBuffer();

      await uploadToS3({
        buffer: sponsorImage.buffer,
        key: key,
        contentType: sponsorImage.mimetype,
      });

      topicDetails.sponsor_image = fileName;
      await topicDetails.save();
    }

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Topic updated successfully",
        topicId: topicId,
      },
    };
  } catch (error) {
    console.error("Error in updateTopic:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while updating the topic",
      },
    };
  }
};

/**
 * Updates the prize details for a quiz topic based on the provided payload and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and the prize details in the body of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic for which to update the prize details.
 * @param {number} payload.total_prizes - The total number of prizes for the topic.
 * @param {string} payload.prize_type - The type of prizes for the topic (e.g., cash, product).
 * @param {string} payload.prize1 - The details of the first prize.
 * @param {string} payload.prize2 - The details of the second prize.
 * @param {string} payload.prize3 - The details of the third prize.
 * @return {Object} An object containing the status code and response message with the result of updating the topic prize or an error message if the operation fails.
 */
exports.updateTopicPrize = async (payload) => {
  try {
    const {
      userLoginToken,
      topicId,
      total_prizes,
      prize_type,
      prize1,
      prize2,
      prize3,
    } = payload;

    if (!userLoginToken || !topicId || !total_prizes || !prize_type) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, total_prizes, and prize_type are required to update topic prize",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(
      topicDetails.contest_id,
    );
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found for the given topic",
        },
      };
    }

    const prizeTemplate = await PrizeTemplateMaster.findOne({
      where: { active: 1, template_type: prize_type },
    });
    if (!prizeTemplate) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Prize template not found for the given prize type",
        },
      };
    }

    topicDetails.total_prizes = total_prizes;
    topicDetails.prize_type = prize_type;
    topicDetails.prize_template_id = prizeTemplate.id;
    topicDetails.prize1 = prize1;
    topicDetails.prize2 = prize2;
    topicDetails.prize3 = prize3;
    await topicDetails.save();

    await QuizContestMaster.update(
      {
        last_modified_date: new Date()
          .toISOString()
          .slice(0, 19)
          .replace("T", " "),
      },
      { where: { id: topicDetails.contest_id } },
    );

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Topic prize updated successfully",
        topicId: topicId,
      },
    };
  } catch (error) {
    console.error("Error in updateTopicPrize:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while updating the topic prize",
      },
    };
  }
};

/**
 * Updates the question details for a quiz topic based on the provided payload and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and the question details in the body of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {string} payload.questionAudio - The audio file for the question.
 * @param {string} payload.questionVideo - The video file for the question.
 * @param {number} payload.topicId - The ID of the topic for which to update the question details.
 * @param {number} payload.questionNo - The question number for which to update the details.
 * @param {string} payload.question - The text of the question.
 * @param {string} payload.option1 - The text of option 1 for the question.
 * @param {string} payload.option2 - The text of option 2 for the question.
 * @param {string} payload.option3 - The text of option 3 for the question.
 * @param {string} payload.option4 - The text of option 4 for the question.
 * @param {string} payload.correct_option - The correct option for the question (e.g., "option1", "option2", etc.).
 * @return {Object} An object containing the status code and response message with the result of updating the topic question or an error message if the operation fails.
 */
exports.updateTopicQuestion = async (payload) => {
  try {
    const {
      userLoginToken,
      questionAudio,
      questionVideo,
      topicId,
      questionNo,
      question,
      option1,
      option2,
      option3,
      option4,
      correct_option,
      question_type,
      dificulty_id,
    } = payload;

    // if type text then question, options and correct_option are required
    // if type is audio or video then question, options and correct_option are not required
    if (!userLoginToken || !topicId || !questionNo) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken, topicId, and questionNo are required to update a topic question",
        },
      };
    }

    if (
      isNaN(topicId) ||
      parseInt(topicId) <= 0 ||
      isNaN(questionNo) ||
      parseInt(questionNo) <= 0
    ) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId and questionNo must be valid numbers",
        },
      };
    }

    if (question_type === "text") {
      if (
        !question ||
        !option1 ||
        !option2 ||
        !option3 ||
        !option4 ||
        !correct_option
      ) {
        return {
          statusCode: 400,
          response: {
            title: "Validation Error",
            message:
              "question, option1, option2, option3, option4, and correct_option are required for text type questions",
          },
        };
      }
    } else if (question_type === "audio") {
      if (!questionAudio) {
        return {
          statusCode: 400,
          response: {
            title: "Validation Error",
            message: "questionAudio is required for audio type questions",
          },
        };
      } else {
        // check mimetype of questionAudio is audio
        if (!questionAudio.mimetype.startsWith("audio/")) {
          return {
            statusCode: 400,
            response: {
              title: "Validation Error",
              message:
                "Invalid file type for questionAudio. Only audio files are allowed.",
            },
          };
        }
      }
    } else if (question_type === "video") {
      if (!questionVideo) {
        return {
          statusCode: 400,
          response: {
            title: "Validation Error",
            message: "questionVideo is required for video type questions",
          },
        };
      } else {
        // check mimetype of questionVideo is video
        if (!questionVideo.mimetype.startsWith("video/")) {
          return {
            statusCode: 400,
            response: {
              title: "Validation Error",
              message:
                "Invalid file type for questionVideo. Only video files are allowed.",
            },
          };
        }
      }
    } else {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "Invalid question_type. Must be 'text', 'audio', or 'video'",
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
          message: "Invalid or expired login token",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(
      topicDetails.contest_id,
    );
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found for the given topic",
        },
      };
    }

    const dificultyDetails =
      await QuizQuestionsDificulties.findByPk(dificulty_id);
    if (!dificultyDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Difficulty level not found for the given dificulty_id",
        },
      };
    }

    const quizTimeSettings = await QuizTimeMaster.findOne();
    const question_time = quizTimeSettings.question_display_time;

    let questionDetails = await QuizTopicQuestions.findOne({
      where: { topic_id: topicId, question_no: questionNo },
    });
    if (questionDetails) {
      questionDetails.question = question;
      questionDetails.option1 = option1;
      questionDetails.option2 = option2;
      questionDetails.option3 = option3;
      questionDetails.option4 = option4;
      questionDetails.correct_option = correct_option || 0;
      questionDetails.question_time = question_time;
      questionDetails.question_type = question_type;
      questionDetails.dificulty_id = dificulty_id;
      await questionDetails.save();
    } else {
      questionDetails = await QuizTopicQuestions.create({
        contest_id: topicDetails.contest_id,
        topic_id: topicId,
        question_no: questionNo,
        question: question,
        option1: option1,
        option2: option2,
        option3: option3,
        option4: option4,
        correct_option: correct_option || 0,
        question_time: question_time,
        question_type: question_type,
        dificulty_id: dificulty_id,
      });
    }

    if (question_type === "audio" && questionAudio) {
      const timestamp = Date.now();
      const fileExt = questionAudio.originalname.split(".").pop().toLowerCase();
      const fileName = `${timestamp}_question.${fileExt}`;
      const key = `${aws.folders.audios}/${fileName}`;
      await uploadToS3({
        buffer: questionAudio.buffer,
        key: key,
        contentType: questionAudio.mimetype,
      });
      questionDetails.audio_file = fileName;
      await questionDetails.save();
    }

    if (question_type === "video" && questionVideo) {
      const timestamp = Date.now();
      const fileExt = questionVideo.originalname.split(".").pop().toLowerCase();
      const fileName = `${timestamp}_question.${fileExt}`;
      const key = `${aws.folders.videos}/${fileName}`;
      await uploadToS3({
        buffer: questionVideo.buffer,
        key: key,
        contentType: questionVideo.mimetype,
      });
      questionDetails.video_file = fileName;
      await questionDetails.save();
    }

    await QuizContestMaster.update(
      {
        last_modified_date: new Date()
          .toISOString()
          .slice(0, 19)
          .replace("T", " "),
      },
      { where: { id: topicDetails.contest_id } },
    );

    return {
      statusCode: 200,
      response: {
        status: "true",
        title: "Update Success",
        message: "Topic question updated successfully",
        topicId: topicId,
        questionNo: questionNo,
      },
    };
  } catch (error) {
    console.error("Error in updateTopicQuestion:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while updating the topic question",
      },
    };
  }
};

/**
 * Updates the video details for a quiz topic based on the provided payload and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers and the video details in the body of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @param {number} payload.topicId - The ID of the topic for which to update the video details.
 * @param {string} payload.video_text - The text description for the video.
 * @param {string} payload.video_link - The URL link for the video.
 * @param {Object} payload.video_file - An object containing the video file details if a new video file is being uploaded for the topic.
 * @return {Object} An object containing the status code and response message with the result of updating the topic video details or an error message if the operation fails.
 */
exports.updateTopicVideo = async (payload) => {
  try {
    const { userLoginToken, topicId, video_text, video_link, video_file } =
      payload;

    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken and topicId are required to update topic video details",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
        },
      };
    }

    if (video_file) {
      if (!video_file.mimetype.startsWith("video/")) {
        return {
          statusCode: 400,
          response: {
            title: "Validation Error",
            message:
              "Invalid file type for video_file. Only video files are allowed.",
          },
        };
      }
    }

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(
      topicDetails.contest_id,
    );
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found for the given topic",
        },
      };
    }

    let video_link_charge = 0;
    if (video_link) {
      video_link_charge = quizContest.video_link_charge;
    }

    topicDetails.video_text = video_text;
    topicDetails.video_link = video_link;
    topicDetails.video_link_charge = video_link_charge;
    await topicDetails.save();

    if (video_file && video_file.buffer) {
      const timestamp = Date.now();
      const fileExt = video_file.originalname.split(".").pop().toLowerCase();
      const fileName = `${timestamp}_video.${fileExt}`;
      const key = `${aws.folders.videos}/${fileName}`;
      await uploadToS3({
        buffer: video_file.buffer,
        key: key,
        contentType: video_file.mimetype,
      });

      topicDetails.video_filename = fileName;
      await topicDetails.save();
    }

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Topic video details updated successfully",
        data: topicDetails,
      },
    };
  } catch (error) {
    console.error("Error in updateTopicVideo:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while updating the topic video",
      },
    };
  }
};

/**
 * Retrieves the list of available sponsor dates for upcoming quiz contests and returns the result to the client.
 * @param {*} payload - An object containing the user login token in the headers of the request.
 * @param {string} payload.userLoginToken - The login token of the user making the request.
 * @returns {Object} An object containing the status code and response message with the list of available sponsor dates for upcoming quiz contests or an error message if the operation fails.
 */
exports.getSponsorAvailableDates = async (payload) => {
  try {
    const { userLoginToken } = payload;

    if (!userLoginToken) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "userLoginToken is required to get sponsor available dates",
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
          message: "Session expired, please login again",
        },
      };
    }

    const currentDate = new Date();
    const availableContests = await QuizContestMaster.findAll({
      where: {
        contest_starttime: { [Op.gt]: currentDate },
      },
      order: [["contest_starttime", "ASC"]],
      include: [
        {
          model: QuizContestTopics,
          attributes: ["id", "topic_no"],
          order: [["topic_no", "DESC"]],
          limit: 1,
        },
      ],
    });

    const responseArray = [];
    availableContests.map((contest) => {
      const lastTopic = contest.QuizContestTopics[0];
      const totalTopics = contest.total_topics;
      const topicAvailable =
        !lastTopic || lastTopic.topic_no < totalTopics ? "true" : "false";
      const topicNo = lastTopic ? lastTopic.topic_no + 1 : 1;

      let contestData = {
        id: contest.id,
        contestDate: contest.contest_starttime,
        totalTopics: contest.total_topics,
        chargeType: contest.charge_type,
        basicCharge: contest.basic_charge,
        sponsorLogoCharge: contest.sponsor_logo_charge,
        videoLinkCharge: contest.video_link_charge,
        minSponsorshipCharge: contest.min_sponsorship_charge,
        topicAvailable: topicAvailable,
        topicNo: topicNo,
      };
      for (let i = 0; i <= 5; i++) {
        contestData[`presenterAudio${i}Charge`] =
          contest[`presenter_audio${i}_charge`];
        contestData[`presenterAudioVideo${i}Charge`] =
          contest[`presenter_audio_video${i}_charge`];
      }
      responseArray.push(contestData);
    });

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Sponsor available dates retrieved successfully",
        data: responseArray,
      },
    };
  } catch (error) {
    console.error("Error in getSponsorAvailableDates:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving sponsor available dates",
      },
    };
  }
};

exports.getSponsorTopicDetails = async (payload) => {
  try {
    const { userLoginToken, topicId } = payload;

    if (!userLoginToken || !topicId) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message:
            "userLoginToken and topicId are required to get sponsor topic details",
        },
      };
    }

    if (isNaN(topicId) || parseInt(topicId) <= 0) {
      return {
        statusCode: 400,
        response: {
          title: "Validation Error",
          message: "topicId must be a valid number",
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
          message: "Session expired, please login again",
        },
      };
    }

    const topicDetails = await QuizContestTopics.findByPk(topicId);
    if (!topicDetails) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Topic not found for the given topicId and sponsor_id",
        },
      };
    }

    const quizContest = await QuizContestMaster.findByPk(
      topicDetails.contest_id,
    );
    if (!quizContest) {
      return {
        statusCode: 404,
        response: {
          title: "Not Found",
          message: "Quiz contest not found for the given topic",
        },
      };
    }

    let response = {
      id: topicDetails.id,
      contestDate: quizContest.contest_starttime,
      topicNo: topicDetails.topic_no,
      campaignName: topicDetails.campaign_name,
      totalPrizes: topicDetails.total_prizes,
      videoText: topicDetails.video_text,
      videoURL: await getSignedUrlForS3(
        topicDetails.video_filename,
        aws.folders.videos,
      ),
      videoLink: topicDetails.video_link,
      prize1: topicDetails.prize1,
      prize2: topicDetails.prize2,
      prize3: topicDetails.prize3,
      presenterInterview: topicDetails.presenter_interview,
      presenterTime: topicDetails.presenter_time,
      sponsorLogoPresenterScreen: topicDetails.sponsor_logo_presenter_screen,
      status: topicDetails.status,
      statusText: getTopicStatus(topicDetails.status),
      prizeType: topicDetails.prize_type,
      chargeType: quizContest.charge_type,
      basicCharge: topicDetails.selected_day_charge,
      sponsorLogoCharge: topicDetails.sponsor_logo_charge,
      videoLinkCharge: topicDetails.video_link_charge,
      presenterTimeCharge: topicDetails.presenter_time_charge,
      minSponsorshipCharge: quizContest.min_sponsorship_charge,
      paymentLink: topicDetails.payment_link,
    };

    const totalSponsorshipAmount =
      topicDetails.selected_day_charge +
      topicDetails.sponsor_logo_charge +
      topicDetails.presenter_time_charge +
      topicDetails.video_link_charge +
      parseFloat(topicDetails.prize1 || 0) +
      parseFloat(topicDetails.prize2 || 0) +
      parseFloat(topicDetails.prize3 || 0);

    response.totalSponsorshipAmount = totalSponsorshipAmount;

    for (let i = 0; i <= 5; i++) {
      response[`presenterAudio${i}Charge`] =
        quizContest[`presenter_audio${i}_charge`];
      response[`presenterAudioVideo${i}Charge`] =
        quizContest[`presenter_audio_video${i}_charge`];
    }

    const file_name = topicDetails.sponsor_image
      ? topicDetails.sponsor_image.split("/").pop()
      : null;

    response.sponsorImage = file_name
      ? await getSignedUrlForS3(file_name, aws.folders.images)
      : null;

    const prizeTemplate = await PrizeTemplateMaster.findByPk(
      topicDetails.prize_template_id,
    );
    const templateImageLink = prizeTemplate
      ? await getSignedUrlForS3(prizeTemplate.template, aws.folders.images)
      : null;
    response.templateImageURL = templateImageLink;

    const totalPlayers = await PlayerTopicsPlayed.count({
      where: { topic_id: topicDetails.id },
    });
    response.totalPlayers = totalPlayers;

    const totalEliminated = await PlayerTopicsPlayed.count({
      where: { topic_id: topicDetails.id, status: 3 },
    });
    response.totalEliminated = totalEliminated;

    const kickedUsers = await PlayersKicked.count({
      where: { topic_id: topicDetails.id },
    });
    response.kickedUsers = kickedUsers;

    response.videoViews = topicDetails.video_views;
    response.videoClicks = topicDetails.video_clicks;

    const winnerList = await PlayerTopicsPlayed.findAll({
      where: { topic_id: topicDetails.id, winner_no: { [Op.gt]: 0 } },
      order: [["winner_no", "ASC"]],
      include: [
        {
          model: Player,
          attributes: ["first_name", "last_name", "profile_pic"],
          required: true,
        },
        {
          model: PlayerPrizeClaims,
          attributes: ["id", "id_proof"],
          where: { topic_id: topicDetails.id },
          required: false,
        },
      ],
    });
    const formattedWinnerList = [];

    for (const winner of winnerList) {
      const winnerRow = {};
      winnerRow.name = `${winner["10_4_user_master"].first_name} ${winner["10_4_user_master"].last_name}`;
      winnerRow.prize = topicDetails[`prize${winner.winner_no}`];
      winnerRow.playerPic = winner["10_4_user_master"].profile_pic
        ? await getSignedUrlForS3(
            winner["10_4_user_master"].profile_pic.split("/").pop(),
            aws.folders.images,
          )
        : null;

      const claimSubmitted = winner["PlayerPrizeClaims"] ? true : false;
      winnerRow.claimSubmitted = claimSubmitted;
      if (claimSubmitted) {
        const claimDetails = winner["PlayerPrizeClaims"];
        if (claimDetails.id_proof) {
          claimDetails.id_proof_link = await getSignedUrlForS3(
            claimDetails.id_proof.split("/").pop(),
            aws.folders.images,
          );
        } else {
          claimDetails.id_proof_link = null;
        }
        winnerRow.claimDetails = claimDetails;
      }

      formattedWinnerList.push(winnerRow);
    }

    response.winnerList = formattedWinnerList;

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Sponsor topic details retrieved successfully",
        data: response,
      },
    };
  } catch (error) {
    console.error("Error in getSponsorTopicDetails:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving sponsor topic details",
      },
    };
  }
};

exports.getSponsorTopicList = async (payload) => {
  try {
    const { userLoginToken } = payload;

    const token = userLoginToken.replace("Bearer ", "").trim();
    const player = await Player.findOne({ where: { app_login_token: token } });
    if (!player) {
      return {
        statusCode: 401,
        response: {
          title: "Unauthorized",
          message: "Session expired, please login again",
        },
      };
    }

    const topicList = await QuizContestTopics.findAll({
      attributes: [
        "id",
        "campaign_name",
        "topic_no",
        "status",
        "sponsor_image",
      ],
      where: { sponsor_id: player.sponsor_id },
      order: [["id", "DESC"]],
      include: [
        {
          model: QuizContestMaster,
          attributes: ["contest_starttime"],
        },
      ],
    });

    const responseArray = await Promise.all(
      topicList.map(async (topic) => {
        const responseObj = {};
        responseObj.id = topic.id;
        responseObj.campaign_name = topic.campaign_name;
        responseObj.topic_no = topic.topic_no;
        responseObj.status = topic.status;
        responseObj.statusText = getTopicStatus(topic.status);

        responseObj.sponsor_image = topic.sponsor_image
          ? await getSignedUrlForS3(
              topic.sponsor_image.split("/").pop(),
              aws.folders.images,
            )
          : null;
        return responseObj;
      }),
    );

    return {
      statusCode: 200,
      response: {
        title: "Success",
        message: "Sponsor topic list retrieved successfully",
        data: responseArray,
      },
    };
  } catch (error) {
    console.error("Error in getSponsorTopicList:", error);
    return {
      statusCode: 500,
      response: {
        title: "Internal Server Error",
        message: "An error occurred while retrieving sponsor topic list",
      },
    };
  }
};
