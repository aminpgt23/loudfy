require('dotenv').config();
const AWS = require('aws-sdk');

const s3 = new AWS.S3({
  endpoint: process.env.S3_ENDPOINT,
  accessKeyId: process.env.S3_ACCESS_KEY,
  secretAccessKey: process.env.S3_SECRET_KEY,
  region: process.env.S3_REGION || 'us-east-1',
  s3ForcePathStyle: true, // Supabase requires true
  signatureVersion: 'v4',
});

const BUCKETS = {
  AUDIO: process.env.S3_BUCKET_AUDIO || 'loudfy-audio',
  IMAGES: process.env.S3_BUCKET_IMAGES || 'loudfy-images',
};

const TTL = parseInt(process.env.S3_SIGNED_URL_TTL) || 3600;

/**
 * Generate a pre-signed URL for streaming / downloading
 * @param {string} bucket
 * @param {string} key
 * @param {number} expiresIn - seconds
 */
const getSignedUrl = (bucket, key, expiresIn = TTL) =>
  new Promise((resolve, reject) => {
    s3.getSignedUrl(
      'getObject',
      { Bucket: bucket, Key: key, Expires: expiresIn },
      (err, url) => (err ? reject(err) : resolve(url))
    );
  });

/**
 * Upload a file buffer to S3
 */
const uploadBuffer = (bucket, key, buffer, contentType) =>
  s3
    .upload({ Bucket: bucket, Key: key, Body: buffer, ContentType: contentType })
    .promise();

/**
 * Delete an object from S3
 */
const deleteObject = (bucket, key) =>
  s3.deleteObject({ Bucket: bucket, Key: key }).promise();

/**
 * Get object metadata (HEAD)
 */
const headObject = (bucket, key) =>
  s3.headObject({ Bucket: bucket, Key: key }).promise();

/**
 * Get a readable stream for a specific byte range
 */
const getObjectStream = (bucket, key, range) =>
  s3.getObject({ Bucket: bucket, Key: key, Range: range }).createReadStream();

module.exports = { s3, BUCKETS, TTL, getSignedUrl, uploadBuffer, deleteObject, headObject, getObjectStream };
