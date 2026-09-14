const fs = require('fs');
async function test() {
    console.log("Authenticating...");
    const authRes = await fetch("https://arena-x-pn24.onrender.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "arenax_admin", password: "BIhSboIM_sqKppQB" })
    });
    const authData = await authRes.json();
    if (!authData.token) {
        console.error("Auth failed:", authData);
        return;
    }
    const token = authData.token;
    console.log("Auth OK. Token received.");

    console.log("Reading user image...");
    let base64;
    try {
        const imgBuffer = fs.readFileSync("C:\\Users\\Varun\\OneDrive\\Pictures\\WallpaperEngineLockOverride_randomDAKFAN.jpg");
        base64 = "data:image/jpeg;base64," + imgBuffer.toString('base64');
        console.log("Base64 string length:", base64.length);
    } catch (e) {
        console.error("Failed to read user file:", e.message);
        return;
    }

    console.log("Uploading to /api/users/me...");
    const uploadRes = await fetch("https://arena-x-pn24.onrender.com/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ avatar: base64 })
    });
    console.log("HTTP Status:", uploadRes.status);
    const text = await uploadRes.text();
    console.log("Response Body:", text.substring(0, 500));
}
test();
