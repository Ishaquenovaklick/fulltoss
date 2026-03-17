/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-11
 * @Description: Controller for contact form and sponsor requests
 */

const contactService = require('../services/contactService');

/**
 * Submit contact form (General Enquiry or Sponsor Request)
 * @route POST /api/player/submitContactForm
 * @access Private (requires authentication)
 */
exports.submitContactForm = async (req, res) => {
  try {
    // Get user from auth middleware
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(400).json({
        title: "Server Error",
        message: "We are unable to process the request at the moment"
      });
    }

    const userLoginToken = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    // Prepare payload with files
    const payload = {
      ...req.body,
      userLoginToken,
      files: req.files || {}
    };

    const result = await contactService.processContactForm(payload);

    // Handle 401 Unauthorized (no JSON response, just status code)
    if (result.statusCode === 401) {
      return res.status(401).end();
    }

    // Handle 400 Bad Request
    if (result.statusCode === 400) {
      return res.status(400).json(result.response);
    }

    // Return response with appropriate status code
    return res.status(result.statusCode).json(result.response);

  } catch (error) {
    console.error('submitContactForm Error:', error);
    return res.status(500).json({
      title: "Server Error",
      message: "We are unable to process the request at the moment"
    });
  }
};