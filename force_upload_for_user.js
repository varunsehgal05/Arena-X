const fs = require('fs');

async function run() {
    const filePath = "C:\\Users\\Varun\\OneDrive\\Pictures\\WallpaperEngineLockOverride_randomDAKFAN.jpg";
    if (!fs.existsSync(filePath)) { console.log("FILE NOT FOUND"); return; }
    const buf = fs.readFileSync(filePath);
    const base64 = "data:image/jpeg;base64," + buf.toString('base64');

    // Login
    const authRes = await fetch("https://arena-x-pn24.onrender.com/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "arenax_admin", password: "BIhSboIM_sqKppQB" })
    });
    const data = await authRes.json();
    if (!data.token) return console.log("AUTH FAIL", data);

    // Upload
    console.log("Pushing avatar to Database...");
    const updateRes = await fetch("https://arena-x-pn24.onrender.com/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + data.token },
        body: JSON.stringify({ avatar: base64 })
    });
    const upData = await updateRes.json();
    console.log("Success! New Avatar:", upData.data ? upData.data.avatar : upData);
}
run();
