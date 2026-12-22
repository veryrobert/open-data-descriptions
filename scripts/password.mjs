// Makes the line to paste into docs/js/app.js when the page password changes.
// Usage: node scripts/password.mjs "the new password"
import { pbkdf2Sync, randomBytes } from "node:crypto";
const word = process.argv[2];
if (!word) { console.error('Usage: node scripts/password.mjs "the new password"'); process.exit(1); }
const salt = randomBytes(16).toString("hex");
console.log(`const LOCK = { salt: "${salt}", hash: "${pbkdf2Sync(word, salt, 300000, 32, "sha256").toString("hex")}" };`);
