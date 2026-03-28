const fs = require('fs');
const path = require('path');

// 1. Patch deals.html
const dealsPath = path.join(__dirname, 'deals.html');
let dealsHtml = fs.readFileSync(dealsPath, 'utf8');
dealsHtml = dealsHtml.replace(/<script>[\s\S]*?\/\/ Inline script for Deals logic[\s\S]*?<\/script>/s, '<script defer src="assets/js/deals.js"></script>');
fs.writeFileSync(dealsPath, dealsHtml);

// 2. Patch signup.html
const signupPath = path.join(__dirname, 'signup.html');
let signupHtml = fs.readFileSync(signupPath, 'utf8');
signupHtml = signupHtml.replace(/<script>[\s\S]*?document\.addEventListener\('DOMContentLoaded',\s*\(\)\s*=>\s*\{[\s\S]*?\/\/ Dependencies: firebase-config\.js must be loaded[\s\S]*?<\/script>/s, '<script defer src="assets/js/signup.js"></script>');
fs.writeFileSync(signupPath, signupHtml);

// 3. Patch firebase.json (CSP)
const fbPath = path.join(__dirname, 'firebase.json');
let fbJson = fs.readFileSync(fbPath, 'utf8');
// Remove 'unsafe-inline' from script-src ONLY
fbJson = fbJson.replace(/script-src 'self' 'unsafe-inline'/g, "script-src 'self'");
fs.writeFileSync(fbPath, fbJson);

console.log("Patched successfully!");
