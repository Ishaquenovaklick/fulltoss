/**
 * @file sponsorRoutes.js
 * @description Routes for sponsor-related operations in the player module.
 * @author Saikat Roy
 * @date 2026-02-19
 * @version 1.0
 */

const express = require("express");

const { verifyToken } = require("../../middlewares/authMiddleware");
const sponsorController = require("../../controllers/player/sponsorController");
const upload = require("../../middlewares/uploadProfilePicMiddleware");

const router = express.Router();

/**
 * @route POST /player/sponsor/addTopic
 * @desc Adds a new topic based on the provided topic details and returns the result to the client.
 * @access Private
 */
router.post(
  "/topic",
  verifyToken,
  upload.single("sponsorImage"),
  sponsorController.addTopic,
);

/**
 * @route POST /player/sponsor/deleteTopic
 * @desc Deletes a topic based on the provided topic ID and returns the result to the client.
 * @access Private
 */
router.delete("/topic", verifyToken, sponsorController.deleteTopic);

/**
 * @route POST /player/sponsor/duplicateTopic
 * @desc Duplicates a topic based on the provided topic ID and returns the result to the client.
 * @access Private
 */
router.post("/duplicateTopic", verifyToken, sponsorController.duplicateTopic);

/**
 * @route GET /player/sponsor/getDuplicateContestDates
 * @desc Retrieves duplicate contest dates based on the provided topic ID and returns the result to the client.
 * @access Private
 */
router.get(
  "/getDuplicateContestDates",
  verifyToken,
  sponsorController.getDuplicateContestDates,
);

/**
 * @route GET /player/sponsor/getPrizeTemplate
 * @desc Retrieves the prize template for a sponsor and returns the result to the client.
 * @access Private
 */
router.get(
  "/getPrizeTemplate",
  verifyToken,
  sponsorController.getPrizeTemplate,
);

/**
 * @route GET /player/sponsor/getQuestionDetails
 * @desc Retrieves question details for a sponsor and returns the result to the client.
 * @access Private
 */
router.get(
  "/getQuestionDetails",
  verifyToken,
  sponsorController.getQuestionDetails,
);

/**
 * @route GET /player/sponsor/getTopicQuestionList
 * @desc Retrieves the list of questions for a specific topic and returns the result to the client.
 * @access Private
 */
router.get(
  "/getTopicQuestionList",
  verifyToken,
  sponsorController.getTopicQuestionList,
);

/**
 * @route POST /player/sponsor/settleClaim
 * @desc Settles a claim for a sponsor based on the provided claim details and returns the result to the client.
 * @access Private
 */
router.post("/settleClaim", verifyToken, sponsorController.settleClaim);

/**
 * @route POST /player/sponsor/confirmTopic
 * @desc Confirms a topic for a sponsor based on the provided topic ID and returns the result to the client.
 * @access Private
 */
router.post("/confirmTopic", verifyToken, sponsorController.confirmTopic);

/**
 * @route POST /player/sponsor/updateTopic
 * @desc Updates a topic based on the provided topic details and returns the result to the client.
 * @access Private
 */
router.post(
  "/updateTopic",
  verifyToken,
  upload.single("sponsorImage"),
  sponsorController.updateTopic,
);

/**
 * @route POST /player/sponsor/updateTopicPrize
 * @desc Updates the prize details for a topic based on the provided prize details and returns the result to the client.
 * @access Private
 */
router.post(
  "/updateTopicPrize",
  verifyToken,
  sponsorController.updateTopicPrize,
);

/**
 * @route POST /player/sponsor/updateTopicQuestion
 * @desc Updates the question details for a topic based on the provided question details and returns the result to the client.
 * @access Private
 */
router.post(
  "/updateTopicQuestion",
  verifyToken,
  upload.fields([
    { name: "questionAudio", maxCount: 1 },
    { name: "questionVideo", maxCount: 1 },
  ]),
  sponsorController.updateTopicQuestion,
);

/**
 * @route POST /player/sponsor/updateTopicVideo
 * @desc Updates the video details for a topic based on the provided video details and returns the result to the client.
 * @access Private
 */
router.post(
  "/updateTopicVideo",
  verifyToken,
  upload.single("video_file"),
  sponsorController.updateTopicVideo,
);

/**
 * @route GET /player/sponsor/getSponsorAvailableDates
 * @desc Retrieves the available dates for a sponsor and returns the result to the client.
 * @access Private
 */
router.get(
  "/getSponsorAvailableDates",
  verifyToken,
  sponsorController.getSponsorAvailableDates,
);

/**
 * @route GET /player/sponsor/getSponsorTopicDetails
 * @desc Retrieves the topic details for a sponsor based on the provided topic ID and returns the result to the client.
 * @access Private
 */
router.get(
  "/getSponsorTopicDetails",
  verifyToken,
  sponsorController.getSponsorTopicDetails,
);

/**
 * @route GET /player/sponsor/getSponsorTopicList
 * @desc Retrieves the list of topics for a sponsor and returns the result to the client.
 * @access Private
 */
router.get(
  "/getSponsorTopicList",
  verifyToken,
  sponsorController.getSponsorTopicList,
);

module.exports = router;
