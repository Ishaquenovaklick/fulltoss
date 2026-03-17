/*
 * @Author: Abhijit Suryawanshi
 * @Date: 2026-02-05
 * @LastEditors: Saikat Roy
 * @LastEditTime: 2026-02-13
 * @LastEditors: Sanket Dhengre
 * @LastEditTime: 2026-02-11
 * @FilePath: \blackbuck-main-server\src\utils\s3Utils.js
 * @Description: Enhanced utility functions for AWS S3 uploads
 */

const { S3Client, PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({
  region: process.env.AWS_S3_REGION,
  credentials: {
    accessKeyId: process.env.AWS_S3_KEY,
    secretAccessKey: process.env.AWS_S3_SECRET,
  },
});

/**
 * Upload file buffer to S3
 * @param {Object} params - Upload parameters
 * @param {Buffer} params.buffer - File buffer
 * @param {string} params.key - S3 object key
 * @param {string} params.contentType - MIME type
 * @returns {Promise<string>} S3 object key
 */
const uploadToS3 = async ({ buffer, key, contentType }) => {
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: "public-read",
    })
  );

  return key;
};

/**
 * Upload ID proof file to S3 with specific naming convention
 * @param {Object} file - Multer file object
 * @param {string} suffix - File suffix ('-2' for id_proof, '-3' for id_proof2)
 * @returns {Promise<string>} Generated filename
 */
const uploadIdProofToS3 = async (file, suffix) => {
  const timestamp = Date.now();
  const fileExt = file.originalname.split('.').pop().toLowerCase();
  const fileName = `${timestamp}${suffix}.${fileExt}`;
  const key = `${process.env.AWS_S3_BUCKET_IMAGES_FOLDER}/${fileName}`;
  
  const result = await uploadToS3({
    buffer: file.buffer,
    key: key,
    contentType: file.mimetype
  });  
  return fileName;
};

/**
 * Generate a signed URL for accessing an S3 object
 * @param {string} key - The S3 object key
 * @param {string} folder - The S3 folder where the object is stored
 * @param {number} expiresIn - URL expiration time in seconds
 * @returns {Promise<string|null>} - Signed URL or null if error occurs
 */
const getSignedUrlForS3 = async (key, folder, expiresIn = 3600) => {
  try {
    // const normalizedKey = key.startsWith('/') ? key.slice(1) : key;

    // const command = new GetObjectCommand({
    //   Bucket: process.env.AWS_S3_BUCKET,
    //   Key: `${folder}/${normalizedKey}`,
    // });

    // const signedUrl = await getSignedUrl(s3, command, { expiresIn });

    const signedUrl = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_S3_REGION}.amazonaws.com/${folder}/${key}`;

    return signedUrl;
  } catch (error) {
    console.error('❌ Error generating signed URL:', error.message);
    return null;
  }
};

module.exports = { uploadToS3, uploadIdProofToS3, getSignedUrlForS3 };