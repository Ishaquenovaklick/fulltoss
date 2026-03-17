/*
 * @Author: Vishal Shinde Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-03 23:46:49
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-23 10:44:01
 * @FilePath: \blackbuck-main-server\src\routes\playerRoutes\playerRoute.js
 * @Description: Player routes for authentication
 */

const express = require("express");
const router = express.Router();
const playerController = require("../../controllers/playerController");
const { verifyToken } = require("../../middlewares/authMiddleware");
const upload = require("../../middlewares/uploadProfilePicMiddleware");
const uploadIdProofs = require("../../middlewares/uploadIdProofMiddleware"); // ADD THIS
const contactController = require("../../controllers/contactController"); // ADD THIS

const mediaRoutes = require("./mediaRoutes");
const sponsorRoutes = require("./sponsorRoutes");

//post
router.post("/signUp", playerController.playerSignUp);
//
router.post("/logOut", verifyToken, playerController.playerLogout);
router.post("/login", playerController.playerLogin);
router.post("/resetPassword", verifyToken, playerController.resetPassword);
router.post("/shareApp", verifyToken, playerController.shareApp);
router.post(
  "/requestAccountDelete",
  verifyToken,
  playerController.requestAccountDelete,
);

//get
router.get("/getplayerDetails", verifyToken, playerController.PlayerDetails);
router.get("/getKickedDetails", verifyToken, playerController.getKickedDetails);

// forget password send otp
router.post(
  "/forget-password/send-otp",
  playerController.forgetPasswordSendOtp,
);

//put
router.put("/updateProfile", verifyToken, playerController.updatePlayerProfile);
router.put(
  "/updateProfilePic",
  verifyToken,
  upload.single("profilePic"),
  playerController.updatePlayerPic,
);
router.put("/otpVerification", playerController.playerOtpVerification);

// Contact form submission route
router.post(
  "/submitContactForm",
  verifyToken,
  uploadIdProofs,
  contactController.submitContactForm,
);

/**
 * @route POST /player/getChatId
 * @desc Retrieves a chat ID between the authenticated player and another user.
 * @access Private
 * @author Abhishek Aringale
 * @date 2026-02-23
 */

router.post(
  "/getContestChatroom",
  verifyToken,
  playerController.getContestChatroom,
);

/**
 * @route POST /player/bufferingAdViews
 * @desc Buffers an ad view for a given ad ID by incrementing the total_views count in the database.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-18
 */
router.post(
  "/bufferingAdViews",
  verifyToken,
  playerController.bufferingAdViews,
);

/**
 * @route GET /player/checkPendingPrizeClaim
 * @desc Checks if the player has any pending prize claims and returns the status.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-18
 */
router.get(
  "/checkPendingPrizeClaim",
  verifyToken,
  playerController.checkPendingPrizeClaim,
);

/**
 * @route POST /player/checkSocialLogin
 * @desc Checks if the player exists based on social login details and returns the player information.
 * @access Public
 * @author Saikat Roy
 * @date 2026-02-18
 */
router.post("/checkSocialLogin", playerController.checkPlayerSocialLogin);

/**
 * @route POST /player/eliminatePlayer
 * @desc Eliminates a player from the topic based on the provided player ID and topic ID.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-18
 */
router.post("/eliminatePlayer", verifyToken, playerController.eliminatePlayer);

/**
 * @route POST /player/endContest
 * @desc Ends a contest for a given topic ID and performs necessary cleanup and prize distribution.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-19
 */
router.post("/endContest", verifyToken, playerController.endContest);

// route to get quiz charges
router.get("/getCharges", verifyToken, playerController.getQuizCharges);

router.post(
  "/getjoined-contest-details",
  verifyToken,
  playerController.getJoinedContestDetails,
);

/**
 * @route GET /player/getTopicDetails
 * @desc Retrieves detailed information about a specific topic, including its status, participants, and related media.
 * @access Private
 */
router.get("/getTopicDetails", verifyToken, playerController.getTopicDetails);

/**
 * @route GET /player/getTopicQuestions
 * @desc Retrieves the list of questions for a specific topic, including question details and options.
 * @access Private
 */
router.get(
  "/getTopicQuestions",
  verifyToken,
  playerController.getTopicQuestions,
);

/**
 * @route GET /player/getTopicsByContestId
 * @desc Retrieves the list of topics for a specific contest, including topic details and status.
 * @access Private
 */
router.get(
  "/getTopicsByContestId",
  verifyToken,
  playerController.getTopicsByContestId,
);

/**
 * @route GET /player/getUpcomingQuizDetails
 * @desc Retrieves the details of upcoming quizzes, including quiz information, schedule, and related media.
 * @access Private
 */
router.get(
  "/getUpcomingQuizDetails",
  verifyToken,
  playerController.getUpcomingQuizDetails,
);

/**
 * @route GET /player/getUserJoinedContests
 * @desc Retrieves the list of contests that the user has joined, including contest details and participation status.
 * @access Private
 */
router.get(
  "/getUserJoinedContests",
  verifyToken,
  playerController.getUserJoinedContests,
);

/**
 * @route GET /player/getWinnerSelectionList
 * @desc Retrieves the list of winners for a specific contest, including winner details and prize information.
 * @access Private
 */
router.get(
  "/getWinnerSelectionList",
  verifyToken,
  playerController.getWinnerSelectionList,
);

// Get presenter contests
router.get(
  "/getPresenterContests",
  verifyToken,
  playerController.getPresenterContests,
);

router.post(
  "/previous-contest-winners",
  verifyToken,
  playerController.getPreviousContestWinners,
);
router.get("/get-charges", verifyToken, playerController.getQuizCharges);

/**
 * @route POST /player/getMonthlyPresenterContestsWinners
 * @desc Retrieves all contests of the logged-in presenter for the current month
 *       where topics were played with status = 2.
 * @access Private
 * @author Abhishek Aringale
 * @date 2026-02-23
 */
router.post(
  "/monthlyPresenterContestsWinners",
  verifyToken,
  playerController.getMonthlyPresenterContestsWinners,
);

/**
 * @route POST /player/joinContest
 * @desc Allows a player to join a contest by providing the contest ID and necessary details.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post("/joinContest", verifyToken, playerController.joinContest);

/**
 * @route POST /player/joinContestTopic
 * @desc Allows a player to join a specific topic within a contest by providing the topic ID and necessary details.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post(
  "/joinContestTopic",
  verifyToken,
  playerController.joinContestTopic,
);

/**
 * @route POST /player/submitTopicAnswers
 * @desc Allows a player to submit their answers for a specific topic and processes the answers accordingly.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post(
  "/submitTopicAnswers",
  verifyToken,
  playerController.submitTopicAnswers,
);

// saveChat route
router.post("/saveChat", verifyToken, playerController.saveChat);

router.post("/unkickRequest", verifyToken, playerController.unkickRequest);

/**
 * @route GET /player/getMyPrizeDetails
 * @desc Retrieves the prize details for the authenticated player, including prize information and status.
 * @access Private
 */
router.get(
  "/getMyPrizeDetails",
  verifyToken,
  playerController.getMyPrizeDetails,
);

/**
 * @route GET /player/getMyPrizesList
 * @desc Retrieves the list of prizes for the authenticated player.
 * @access Private
 */
router.get("/getMyPrizesList", verifyToken, playerController.getMyPrizesList);

router.post(
  "/submitPrizeClaim",
  verifyToken,
  uploadIdProofs,
  playerController.submitPrizeClaim,
);

router.use("/media", mediaRoutes);
router.use("/sponsor", sponsorRoutes);

module.exports = router;
