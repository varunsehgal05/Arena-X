const { uploadBase64ToImageKit } = require('./backend/utils/imagekit');

async function test() {
    const dummyBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

    try {
        console.log("[1] Simulating Avatar Upload Protocol...");
        const avatarUrl = await uploadBase64ToImageKit(dummyBase64, `test_avatar_${Date.now()}.png`, "/avatars");
        console.log("    -> Success! Avatar CDN URL:", avatarUrl);

        console.log("[2] Simulating Video Clip Upload Protocol...");
        const clipUrl = await uploadBase64ToImageKit(dummyBase64, `test_clip_${Date.now()}.png`, "/clips");
        console.log("    -> Success! Clip CDN URL:", clipUrl);

        const isMissingCloudinary = avatarUrl.includes("ik.imagekit.io") && clipUrl.includes("ik.imagekit.io");

        if (isMissingCloudinary) {
            console.log("\n[VERIFIED] Media Pipeline strictly bound to ImageKit. No Cloudinary leakage detected.");
        } else {
            console.log("\n[FAILED] Pipeline domain mismatch.");
        }
    } catch (err) {
        console.error("Test Failed:", err);
    }
}

test();
