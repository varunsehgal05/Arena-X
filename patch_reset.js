const fs = require('fs');
let code = fs.readFileSync('backend/scripts/reset-for-launch.js', 'utf8');

const newAccounts = `    const accounts = [
        {
            username: 'arenax_owner',
            email: 'arenaxgamingworld@gmail.com',
            password: 'owner_password',
            role: 'owner',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_admin',
            password: 'admin_password',
            role: 'admin',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_subadmin',
            password: 'subadmin_password',
            role: 'sub_admin',
            verified: true,
            isInternalAccount: true,
        },
        {
            username: 'arenax_test',
            password: 'test_password',
            role: 'user',
            verified: true,
            isInternalAccount: true,
        },
    ];`;

code = code.replace(/const accounts = \[[\s\S]*?\];/, newAccounts);

// Add the find query at the end
if (!code.includes('db.users.find')) {
    code = code.replace("await mongoose.disconnect();", "console.log('\\n[LITERAL OUTPUT] db.users.find({}, {username: 1, role: 1, email: 1})');\n    const all = await User.find({}, {username: 1, role: 1, email: 1, _id: 0});\n    console.log(all);\n    await mongoose.disconnect();");
}

fs.writeFileSync('backend/scripts/reset-for-launch.js', code);
console.log('Patched reset script!');
