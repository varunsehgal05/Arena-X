const fs = require('fs');
const path = require('path');

try {
    // Purge api.ts
    const apiPath = path.join(__dirname, 'frontend/lib/api.ts');
    let apiContent = fs.readFileSync(apiPath, 'utf8');
    apiContent = apiContent.replace(/\s*clips:\s*\{[\s\S]*?\},/g, '');
    fs.writeFileSync(apiPath, apiContent);

    // Purge admin/page.tsx
    const adminPath = path.join(__dirname, 'frontend/app/admin/page.tsx');
    let admin = fs.readFileSync(adminPath, 'utf8');

    // Remove data hooks
    admin = admin.replace(/\s*const \{ data: clipsData, refresh: refreshClips \}[\s\S]*?\);\n/g, '\n');
    admin = admin.replace(/\s*const clips = Array\.isArray\(clipsData\).*?;/g, '');
    admin = admin.replace(/\s*refreshClips\(\);/g, '');

    // Remove content subtab state
    admin = admin.replace(/\s*const \[contentSubTab, setContentSubTab\] = useState<\s*"posts"\s*\|\s*"clips"\s*>\("posts"\);/g, '');
    // Remove handleDeleteClip logic
    admin = admin.replace(/\s*const handleDeleteClip = async \([^)]*\) => \{[\s\S]*?\};\n/g, '');

    // Strip sub-tabs UI completely and just render community posts
    admin = admin.replace(/\s*\{\/\* Sub Tabs \*\/\}([\s\S]*?)\{\/\* Posts Sub-Tab \*\/\}/, '');
    // Rip the "contentSubTab === 'posts' &&" wrapper
    admin = admin.replace(/\{contentSubTab === "posts" && \(\s*(<div[^>]*>[\s\S]*?<\/div>)\s*\)\}/g, '$1');

    // Remove Clips Sub-Tab rendering block explicitly spanning to the next Audit Tab marker
    admin = admin.replace(/\s*\{\/\* Clips Sub-Tab \*\/\}[\s\S]*?\{\/\* ==================== AUDIT LOGS TAB ==================== \*\//g, '\n          {/* ==================== AUDIT LOGS TAB ==================== */');

    fs.writeFileSync(adminPath, admin);
    console.log("Admin Dashboard & API hooks purged successfully.");
} catch (e) {
    console.error(e);
}
