const fs = require('fs');

const twelveAvatars = `[
                      "https://ik.imagekit.io/ae0eobb57/avatars/male1.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female1.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/male2.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female2.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/male3.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female3.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/male4.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female4.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/male5.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female5.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/male6.png",
                      "https://ik.imagekit.io/ae0eobb57/avatars/female6.png",
                    ]`;

// Patch profile
let prof = fs.readFileSync('frontend/app/profile/page.tsx', 'utf8');
prof = prof.replace(/\[\s*"https:\/\/ik.imagekit.io\/ae0eobb57\/avatars\/male1.png"[\s\S]*?"https:\/\/ik.imagekit.io\/ae0eobb57\/avatars\/female3.png",\s*\]/, twelveAvatars);
fs.writeFileSync('frontend/app/profile/page.tsx', prof);

// Patch settings
let sets = fs.readFileSync('frontend/app/settings/page.tsx', 'utf8');
sets = sets.replace(/\[\s*"https:\/\/ik.imagekit.io\/ae0eobb57\/avatars\/male1.png"[\s\S]*?"https:\/\/ik.imagekit.io\/ae0eobb57\/avatars\/female3.png",\s*\]/, twelveAvatars);
fs.writeFileSync('frontend/app/settings/page.tsx', sets);
console.log('Expanded grids to 12 avatars');
