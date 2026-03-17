/*
@author: vishal shinde
@description: this is director routes file which will handle all the routes related to director

*/

const express = require("express");
const router = express.Router();
const directorController = require("../../controllers/director/directorController");
const { verifyToken } = require("../../middlewares/authMiddleware");
const upload = require("../../middlewares/uploadProfilePicMiddleware");

// route for director login
router.post("/login", directorController.loginDirector);
router.post("/getUserDetails", verifyToken, directorController.directorDetails);

router.put(
  "/updateProfile",
  verifyToken,
  directorController.updateDirectorProfile,
);

router.post("/logout", verifyToken, directorController.directorLogout);

router.put(
  "/updateProfilePic",
  verifyToken,
  upload.single("profilePic"),
  directorController.updateDirectorProfilePic,
);

router.get(
  "/activePresenterDetails",
  verifyToken,
  directorController.getActivePresenterDetails,
);

router.get(
  "/chatTemplates",
  verifyToken,
  directorController.getDirectorChatTemplates,
);

// forget password route for director
router.post("/forget-password", directorController.forgetPassword);

// reset password route for director (requires authentication via verifyToken)
router.post("/resetPassword", verifyToken, directorController.resetPassword);


router.put("/endtopic", verifyToken, directorController.endTopic);
// route for ending the contest by director
router.post("/endContest", verifyToken, directorController.endContest);

/**
 * @route POST /api/director/getPresenterChatByTopic
 * @desc Get presenter chat by topic
 * @access Private
 */
router.get(
  "/getPresenterChatByTopic",
  verifyToken,
  directorController.getPresenterChatByTopic,
);

/**
 * @route GET /api/director/getPreviousContestWinnerList
 * @desc Get previous contest winner list
 * @access Private
 */
router.get(
  "/getPreviousContestWinnerList",
  verifyToken,
  directorController.getPreviousContestWinnerList,
);

/**
 * @route GET /api/director/getTopicDetails
 * @desc Get topic details by topic id
 * @access Private
 */
router.get("/getTopicDetails", verifyToken, directorController.getTopicDetails);

/**
 * @route POST /api/director/getCurrentMonthWinners
 * @desc Get contests with winners for the current month
 * @access Private
 */
router.post(
  "/getCurrentMonthWinners",
  verifyToken,
  directorController.getCurrentMonthWinners,
);
router.post("/get-audio-list", verifyToken, directorController.getAudioList);

/**
 * @route POST /api/director/joinContest
 * @desc Join contest by director
 * @access Private
 *
 * @description This route allows the director to join a contest.
 * The director can join a contest by providing the contest ID.
 */
router.post("/joinContest", verifyToken, directorController.joinContest);

/**
 * @route GET /api/v1/director/getTopicQuestions
 * @desc Get topic questions by topic id
 * @access Private
 *
 * @description This route allows the director to get the questions of a topic by providing the topic ID.
 */
router.get(
  "/getTopicQuestions",
  verifyToken,
  directorController.getTopicQuestions,
);

/**
 * @route GET /api/v1/director/getTopicsByContestId
 * @desc Get topics by contest id
 * @access Private
 */
router.get(
  "/getTopicsByContestId",
  verifyToken,
  directorController.getTopicsByContestId,
);

/**
 * @route GET /api/v1/director/getUpcomingQuizDetails
 * @desc Get upcoming quiz details
 * @access Private
 */
router.get(
  "/getUpcomingQuizDetails",
  verifyToken,
  directorController.getUpcomingQuizDetails,
);

/**
 * @route GET /api/v1/director/getWinnerSelectionList
 * @desc Get winner selection list
 * @access Private
 */
router.get(
  "/getWinnerSelectionList",
  verifyToken,
  directorController.getWinnerSelectionList,
);

/**
 * @route POST /api/v1/director/kickPlayer
 * @desc Kick player from contest
 * @access Private
 */
router.post("/kickPlayer", verifyToken, directorController.kickPlayer);

/**
 * @route POST /api/v1/director/startTopic
 * @desc Start topic by director
 * @access Private
 */
router.post("/startTopic", verifyToken, directorController.startTopic);

/**
 * @route GET /api/v1/director/getJoinedContestDetails
 * @desc Get joined contest details by director
 * @access Private
 */
router.get(
  "/getJoinedContestDetails",
  verifyToken,
  directorController.getJoinedContestDetails,
);

/**
 * @route GET /api/v1/director/getJoinedContests
 * @desc Get joined contests by director
 * @access Private
 */
router.get(
  "/getJoinedContests",
  verifyToken,
  directorController.getJoinedContests,
);

/**
 * @route POST /api/director/saveChat
 * @desc Save chat by director
 * @access Private
 * @description This route allows the director to save the chat messages.
 * The director can save the chat messages by providing the topic ID and the chat messages.
 */
router.post("/saveChat", verifyToken, directorController.saveChat);

/**
 * @route POST /api/director/saveDirectorPresenterChat
 * @desc Save director presenter chat by director
 * @access Private
 * @description This route allows the director to save the chat messages between the director and the presenter.
 * The director can save the chat messages by providing the topic ID and the chat messages.
 */
router.post(
  "/saveDirectorPresenterChat",
  directorController.saveDirectorPresenterChat,
);

/**
 * @route POST /api/director/selectWinner
 * @desc Select winner by director
 * @access Private
 */
router.post("/selectWinner", verifyToken, directorController.selectWinner);

module.exports = router;
