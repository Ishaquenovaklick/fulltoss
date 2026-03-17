require("dotenv").config();

const {
  AWS_S3_REGION,
  AWS_S3_BUCKET,
  AWS_S3_BUCKET_VIDEOS_FOLDER,
  AWS_S3_BUCKET_AUDIO_FOLDER,
  AWS_S3_BUCKET_IMAGES_FOLDER,
} = process.env;

const BASE_S3_URL = `https://${AWS_S3_BUCKET}.s3.${AWS_S3_REGION}.amazonaws.com`;

module.exports = {
  region: AWS_S3_REGION,
  bucket: AWS_S3_BUCKET,

  folders: {
    videos: AWS_S3_BUCKET_VIDEOS_FOLDER,
    audios: AWS_S3_BUCKET_AUDIO_FOLDER,
    images: AWS_S3_BUCKET_IMAGES_FOLDER,
  },

  urls: {
    videos: `${BASE_S3_URL}/${AWS_S3_BUCKET_VIDEOS_FOLDER}/`,
    audios: `${BASE_S3_URL}/${AWS_S3_BUCKET_AUDIO_FOLDER}/`,
    images: `${BASE_S3_URL}/${AWS_S3_BUCKET_IMAGES_FOLDER}/`,
  },
};
