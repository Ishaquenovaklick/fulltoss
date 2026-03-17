/**
 * @file mediaRoutes.js
 * @description Routes for media-related operations in the player module.
 * @author Saikat Roy
 * @date 2026-02-19
 * @version 1.0
 */
const express = require("express");
const { verifyToken } = require("../../middlewares/authMiddleware");
const mediaController = require("../../controllers/player/mediaController");

const router = express.Router();

/**
 * @route GET /player/media/getAudioListByType
 * @desc Retrieves a list of audio files based on the specified type and returns the audio details.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-19
 */
router.get(
  "/getAudioListByType",
  verifyToken,
  mediaController.getAudioListByType,
);

/**
 * @route GET /player/media/getBufferingVideosList
 * @desc Retrieves a list of buffering videos for the player and returns the video details.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-19
 */
router.get(
  "/getBufferingVideosList",
  verifyToken,
  mediaController.getBufferingVideosList,
);

/**
 * @route POST /player/media/incrementTopicVideoClick
 * @desc Increments the click count for a specific topic video when a user clicks on it.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post(
  "/incrementTopicVideoClick",
  verifyToken,
  mediaController.incrementTopicVideoClick,
);

/**
 * @route POST /player/media/incrementTopicVideoView
 * @desc Increments the view count for a specific topic video when a user views it.
 * @access Private
 * @author Saikat Roy
 * @date 2026-02-24
 */
router.post(
  "/incrementTopicVideoView",
  verifyToken,
  mediaController.topicVideoView,
);

module.exports = router;