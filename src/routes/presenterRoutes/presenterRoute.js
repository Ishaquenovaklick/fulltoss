/*
 * @Author: Saikat Roy Saikat@novaklickglobal.com
 * @Date: 2026-02-12 12:45:55
 * @LastEditors: vishal shinde Vishalshinde@novaklickglobal.com
 * @LastEditTime: 2026-02-24 16:10:31
 * @FilePath: \blackbuck-main-server\src\routes\presenterRoutes\presenterRoute.js
 * @Description: Presenter routes for authentication
 */

const express = require("express");
const router = express.Router();
const presenterController = require("../../controllers/presenterController");
const { verifyToken } = require("../../middlewares/authMiddleware");
const upload = require("../../middlewares/uploadProfilePicMiddleware");

/**
 * @route POST /presenter/login
 * @desc Presenter login route
 * @access Public
 */
router.post("/login", presenterController.presenterLogin);

/**
 * @route POST /presenter/getPresenterDetails
 * @desc Get presenter details
 * @access Private
 */
router.get(
  "/getPresenterDetails",
  verifyToken,
  presenterController.getPresenterDetails,
);

/**
 * @route POST /presenter/forget-password/send-otp
 * @desc Send OTP for presenter forget password
 * @access Public
 */
router.post(
  "/forget-password/send-otp",
  presenterController.forgetPasswordSendOtp,
);

/**
 * @route PUT /presenter/otpVerification
 * @desc Verify OTP for presenter operations
 * @access Public
 */
router.put("/otpVerification", presenterController.presenterOtpVerification);

/**
 * @route POST /presenter/resetPassword
 * @desc Reset presenter password
 * @access Private
 */
router.post("/resetPassword", verifyToken, presenterController.resetPassword);

/**
 * @route POST /presenter/updateProfile
 * @desc Update presenter profile details
 * @access Private
 */
router.put("/updateProfile", verifyToken, presenterController.updateProfile);

/**
 * @route POST /presenter/updateProfilePic
 * @desc Update presenter profile picture
 * @access Private
 */
router.put(
  "/updateProfilePic",
  verifyToken,
  upload.single("profilePic"),
  presenterController.updateProfilePic,
);

/**
 * @route GET /presenter/getAudioListByType
 * @desc Get audio list by type for presenter
 * @access Private
 */
router.get(
  "/getAudioListByType",
  verifyToken,
  presenterController.getAudioListByType,
);

/**
 * @route GET /presenter/getTopicDetails
 * @desc Get topic details for presenter
 * @access Private
 */
router.get(
  "/getTopicDetails",
  verifyToken,
  presenterController.getTopicDetails,
);

/**
 * @route GET /presenter/getTopicQuestions
 * @desc Get topic questions for presenter
 * @access Private
 */
router.get(
  "/getTopicQuestions",
  verifyToken,
  presenterController.getTopicQuestions,
);

/**
 * @route GET /presenter/getTopicsByContestId
 * @desc Get topics by contest ID for presenter
 * @access Private
 */
router.get(
  "/getTopicsByContestId",
  verifyToken,
  presenterController.getTopicsByContestId,
);

/**
 * @route GET /presenter/getUpcomingQuizDetails
 * @desc Get upcoming quiz details for presenter
 * @access Public
 */
router.get(
  "/getUpcomingQuizDetails",
  presenterController.getUpcomingQuizDetails,
);

/**
 * @route POST /presenter/getPresenterContestDetails
 * @desc Get presenter contest details
 * @access Private
 */
router.post("/getPresenterContestDetails", verifyToken, presenterController.getPresenterContestDetails);

/**
 * @route POST /presenter/presenterJoinContest
 * @desc Allows a presenter to join a contest by providing the contest ID and necessary details.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post(
  "/presenterJoinContest",
  verifyToken,
  presenterController.presenterJoinContest,
);

module.exports = router;
