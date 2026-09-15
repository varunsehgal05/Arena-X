const ImageKit = require("imagekit");

const imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY || "public_lUT6XC2eP3/v85HvaVg6aqwYLts=",
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY || "private_sZDnlgqWl6k9owAa2cSjzryRlRE=",
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/ae0eobb57"
});

/**
 * Upload a base64 image to ImageKit
 * @param {string} base64String - Data URI or raw base64 string
 * @param {string} fileName - Destination file name
 * @returns {Promise<string>} - The public URL of the uploaded image
 */
const uploadBase64ToImageKit = async (base64String, fileName, folderName = "/avatars") => {
    try {
        const response = await imagekit.upload({
            file: base64String, // required, base64 string or url
            fileName: fileName,   // required
            folder: folderName,
            useUniqueFileName: true
        });
        return response.url;
    } catch (error) {
        console.error("ImageKit Upload Error:", error);
        throw new Error("Failed to upload image to ImageKit");
    }
};

module.exports = {
    imagekit,
    uploadBase64ToImageKit
};
