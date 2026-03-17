// @author: Vishal Shinde
// @description: Enhanced Nodemailer utility for Office365 SMTP

const nodemailer = require("nodemailer");

// Configure transporter for Office365 SMTP
const transporter = nodemailer.createTransport({
  // service: "gmail",
  host: process.env.MAIL_HOST || "smtp.office365.com",
  port: parseInt(process.env.MAIL_PORT) || 587,
  secure: false, // false for TLS, true for SSL (465)
  requireTLS: true,
  auth: {
    user: process.env.MAIL_USERNAME,
    pass: process.env.MAIL_PASSWORD,
  },
});

/**
 * Send email using Office365 SMTP
 * @param {Object} params - Email parameters
 * @returns {Promise<Object>} Send result
 */
const sendMail = async ({
  to = [],
  cc = [],
  bcc = [],
  subject = "",
  html = "",
  from = process.env.MAIL_FROM,
  fromName = process.env.MAIL_FROM_NAME,
  attachments = [],
}) => {
  try {
    if (!to || to.length === 0) {
      return { success: false, message: "Recipient email is required" };
    }
    if (!subject) {
      return { success: false, message: "Email subject is required" };
    }
    if (!html) {
      return { success: false, message: "Email body is required" };
    }

    const mailOptions = {
      from: `"${fromName}" <${from}>`,
      to: to.join(","),
      subject,
      html,
    };

    if (cc.length > 0) mailOptions.cc = cc.join(",");
    if (bcc.length > 0) mailOptions.bcc = bcc.join(",");

    if (attachments.length > 0) {
      mailOptions.attachments = attachments;
    }

    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("sendMail error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};
 
module.exports = sendMail;