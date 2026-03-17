/*
 * @Author: Sanket Dhengre
 * @Date: 2026-02-11
 * @Description: Multer middleware for ID proof file uploads
 */

const multer = require('multer');

// Use memory storage for direct S3 upload
const storage = multer.memoryStorage();

// File filter to accept only images and PDFs - SINGLE DEFINITION
const fileFilter = (req, file, cb) => {  
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/pdf'
  ];
  
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter  // ✅ SINGLE fileFilter reference
});

// Configure for multiple file fields
const uploadIdProofs = upload.fields([
  { name: 'id_proof', maxCount: 1 },
  { name: 'id_proof2', maxCount: 1 }
]);
module.exports = uploadIdProofs;