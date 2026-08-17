const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dj2bclxoe',
  api_key: process.env.CLOUDINARY_API_KEY || '791998392572344',
  api_secret: process.env.CLOUDINARY_API_SECRET || '5WiWrlxtu9R_4uCKHtdoEVoW8x4',
});

module.exports = cloudinary;
