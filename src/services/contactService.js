/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-12
 * @Description: Service for contact form and sponsor request processing
 * @Pattern: Function-based (matches notificationServices.js)
 */

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const sequelize = require('../config/dbConnect');
const Player = require('../models/playerModel');
const Admin = require('../models/adminModel');
const ContactEnquiry = require('../models/contactEnquiryModel');
const { uploadIdProofToS3 } = require('../utils/s3Utils');
const { generateToken } = require('../utils/authUtils');
const { hashPassword } = require('../utils/bcryptUtils');
const sendMail = require('../utils/mailUtils/sendMailUtils');
const sponsorLoginDetailsTemplate = require('../templates/sponsorLoginDetailsTemplate');

/**
 * Send sponsor login details email (private helper function)
 */
const sendSponsorLoginEmail = async ({ email, firstName, password }) => {
  try {
    const html = sponsorLoginDetailsTemplate({
      siteName: process.env.SITE_NAME || '104 Gaming App',
      baseUrl: process.env.BASE_URL || 'https://www.104kwt.com',
      sponsorUrl: process.env.SPONSOR_URL || 'https://www.104kwt.com/sponsor',
      logoUrl: process.env.LOGO_URL || 'https://www.104kwt.com/resources/images/logo.png',
      firstName,
      email,
      password
    });

    const result = await sendMail({
      to: [email],
      subject: `${process.env.SITE_NAME || '104 Gaming App'} | Sponsor Login`,
      html: html
    });

    if (!result.success) {
      console.error('❌ Failed to send sponsor login email:', result.error);
    } else {
      console.log('✅ Sponsor login email sent successfully to:', email);
    }

    return result;
  } catch (error) {
    console.error('❌ sendSponsorLoginEmail Error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Process contact form submission
 * @param {Object} payload - Request payload
 * @returns {Object} Response with statusCode and response object
 */
exports.processContactForm = async (payload) => {
  const { 
    userLoginToken, 
    first_name, 
    last_name, 
    email, 
    mobile, 
    purpose, 
    message, 
    password, 
    files 
  } = payload;

  // Validate required fields
  if (!userLoginToken) {
    return {
      statusCode: 400,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment"
      }
    };
  }

  // Validate token is not empty
  if (String(userLoginToken).trim() === "") {
    return {
      statusCode: 400,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment"
      }
    };
  }

  try {
    // Verify user token
    const user = await Player.findOne({
      where: {
        app_login_token: userLoginToken.trim(),
        is_deleted: 0
      }
    });

    if (!user) {
      return {
        statusCode: 401,
        response: null
      };
    }

    const playerId = user.id;
    let insertEnquiry = 0;
    let responseObj = {};

    // Sanitize inputs (trim strings)
    const sanitizedFirstName = first_name ? String(first_name).trim() : '';
    const sanitizedLastName = last_name ? String(last_name).trim() : '';
    const sanitizedEmail = email ? String(email).trim() : '';
    const sanitizedMobile = mobile ? String(mobile).trim() : '';
    const sanitizedPurpose = purpose ? String(purpose).trim() : '';
    const sanitizedMessage = message ? String(message).trim() : '';
    const sanitizedPassword = password ? String(password).trim() : '';

    // Check if purpose is "Request to be a Sponsor"
    if (sanitizedPurpose === 'Request to be a Sponsor') {
      // Check if sponsor already exists with this email
      const existingSponsor = await Admin.findOne({
        where: {
          email: sanitizedEmail,
          role: 'sponsor',
          is_deleted: 0
        }
      });

      if (existingSponsor) {
        return {
          statusCode: 200,
          response: {
            status: 'false',
            message: 'Sponsor Already Exists'
          }
        };
      }

      // New sponsor - proceed with creation
      insertEnquiry = 1;

      // Hash password
      const passwordHash = await hashPassword(sanitizedPassword);

      // Start a transaction
      const transaction = await sequelize.transaction();

      try {
        // 1. Insert into admin table
        const sponsor = await Admin.create({
          fname: sanitizedFirstName,
          lname: sanitizedLastName,
          full_name: sanitizedFirstName,
          username: sanitizedEmail,
          email: sanitizedEmail,
          mobile: sanitizedMobile,
          password: passwordHash,
          role: 'sponsor',
          active: 1
        }, { transaction });

        const sponsorId = sponsor.id;

        // 2. Upload ID proofs to S3 if provided
        if (files && files.id_proof && files.id_proof[0]) {
          const idProofFile = files.id_proof[0];
          const idProofFileName = await uploadIdProofToS3(idProofFile, '-2');
          await sponsor.update({ id_proof: idProofFileName }, { transaction });
        }

        if (files && files.id_proof2 && files.id_proof2[0]) {
          const idProof2File = files.id_proof2[0];
          const idProof2FileName = await uploadIdProofToS3(idProof2File, '-3');
          await sponsor.update({ id_proof2: idProof2FileName }, { transaction });
        }

        // 3. Insert into user_master table
        const player = await Player.create({
          user_type: 'sponsor',
          first_name: sanitizedFirstName,
          last_name: sanitizedLastName,
          email: sanitizedEmail,
          mobile: sanitizedMobile,
          username: sanitizedEmail,
          password: passwordHash,
          active: 1,
          sponsor_id: sponsorId,
          created_by: 1
        }, { transaction });

        // 4. Generate login token
        const loginToken = await generateToken(player);
        await player.update({ app_login_token: loginToken }, { transaction });

        await transaction.commit();

        // Get updated player data
        const updatedPlayer = await Player.findOne({
          where: { id: player.id }
        });

        const userData = updatedPlayer.toJSON();
        delete userData.password;

        // 5. Send email with login details
        await sendSponsorLoginEmail({
          email: sanitizedEmail,
          firstName: sanitizedFirstName,
          password: sanitizedPassword
        });

        responseObj = {
          status: 'true',
          message: 'Login Successfull',
          userData: userData,
          loginToken: loginToken
        };

      } catch (error) {
        await transaction.rollback();
        console.error('❌ Sponsor creation transaction failed:', error);
        throw error;
      }

    } else {
      // General enquiry or other purpose
      insertEnquiry = 1;
      
      responseObj = {
        status: 'true',
        title: 'Form Submitted Successfully',
        message: 'Form Submitted Successfully'
      };
    }

    // Insert into contact_enquiries table if flag is set
    if (insertEnquiry === 1) {
      await ContactEnquiry.create({
        player_id: playerId,
        first_name: sanitizedFirstName,
        last_name: sanitizedLastName,
        email: sanitizedEmail,
        password: sanitizedPassword,
        mobile: sanitizedMobile,
        purpose: sanitizedPurpose,
        message: sanitizedMessage
      });
    }

    return {
      statusCode: 200,
      response: responseObj
    };

  } catch (error) {
    console.error('❌ processContactForm Error:', error);
    return {
      statusCode: 500,
      response: {
        title: "Server Error",
        message: "We are unable to process the request at the moment"
      }
    };
  }
};