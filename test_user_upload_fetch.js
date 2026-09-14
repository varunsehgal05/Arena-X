async function test() {
    const authRes = await fetch("https://arena-x-pn24.onrender.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "arenax_admin", password: "BIhSboIM_sqKppQB" })
    });
    const data = await authRes.json();
    const res = await fetch("https://arena-x-pn24.onrender.com/api/users/me", {
        headers: { "Authorization": "Bearer " + data.token }
    });
    const d = await res.json();
    console.log("AVATAR_URL:", d.data.avatar);
}
test();
