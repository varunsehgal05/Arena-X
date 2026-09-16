const fs = require('fs');

let indexJs = fs.readFileSync('backend/models/index.js', 'utf8');

// The file got corrupted with weird spaces at the end, let's just wipe out anything after SystemConfig require
const cleanPoint = "module.exports.SystemConfig = require('./SystemConfig');";
const cleanIndex = indexJs.indexOf(cleanPoint);
if (cleanIndex !== -1) {
    indexJs = indexJs.substring(0, cleanIndex + cleanPoint.length) + '\n';
    fs.writeFileSync('backend/models/index.js', indexJs);
    console.log('Fixed backend/models/index.js syntax errors.');
}
