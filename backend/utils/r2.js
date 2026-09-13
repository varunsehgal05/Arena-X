const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const crypto = require('crypto');

// Initialize S3 Client targeting Cloudflare R2
const r2Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;

/**
 * Uploads a base64 image string to Cloudflare R2.
 * @param {string} base64String data:image/jpeg;base64,...
 * @param {string} folder Optional folder prefix
 * @returns {Promise<string>} public URL of the uploaded image
 */
async function uploadBase64ToR2(base64String, folder = 'avatars') {
    // Extract content type and base64 data
    const matches = base64String.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
        throw new Error('Invalid base64 image format');
    }

    const contentType = matches[1];
    const buffer = Buffer.from(matches[2], 'base64');

    // Determine file extension
    let ext = 'jpg';
    if (contentType === 'image/png') ext = 'png';
    if (contentType === 'image/webp') ext = 'webp';

    const fileName = `${folder}/${crypto.randomUUID()}.${ext}`;

    await r2Client.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileName,
        Body: buffer,
        ContentType: contentType,
    }));

    // Return formatted URL assuming public bucket or custom domain routing
    return `${PUBLIC_URL}/${fileName}`;
}

module.exports = { r2Client, uploadBase64ToR2 };
