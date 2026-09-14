const { uploadBase64ToImageKit } = require("./utils/imagekit");

const dummyBase64 = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";

async function testUpload() {
    console.log("Starting ImageKit Upload Test...");
    try {
        const url = await uploadBase64ToImageKit(dummyBase64, "avatar_test.gif");
        console.log("✅ Success! Image uploaded to:", url);
    } catch (e) {
        console.error("❌ Failed:", e.message);
    }
}

testUpload();
