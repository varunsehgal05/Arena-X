const fs = require('fs');
let code = fs.readFileSync('backend/models/index.js', 'utf8');
let reportSchemaStart = code.indexOf('const ReportSchema');
console.log(code.substring(reportSchemaStart, reportSchemaStart + 500));
