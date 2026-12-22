// Writes the English WhatsApp messages from lp.js into the plain links of laser-hair-removal/index.html,
// so the links still carry the right message if the script never runs. Run from the project root after
// changing MESSAGES_EN or LABEL in lp.js, then run build-bm.js:  node _source/build-links.js && node _source/build-bm.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const base = path.join(__dirname, "..", "laser-hair-removal");
const file = path.join(base, "index.html");
let html = fs.readFileSync(file, "utf8");
const script = fs.readFileSync(path.join(base, "assets/js/lp.js"), "utf8").replace(/\r\n/g, "\n");

const messages = vm.runInNewContext("(" + script.match(/var MESSAGES_EN = (\{[\s\S]*?\n  \});/)[1] + ")");
const label = script.match(/var LABEL = "([^"]*)"/)[1];
const encode = (text) => encodeURIComponent(text).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");

let count = 0;
const problems = [];
html = html.replace(/<a\b[^>]*data-wa="([a-z_0-9]+)"[^>]*>/g, (tag, type) => {
  if (!messages[type]) problems.push("No English message for data-wa=" + type);
  count++;
  return tag.replace(/(https:\/\/wa\.me\/\d+\?text=)[^"]+/, (m, start) => start + encode(messages[type] + label));
});
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
fs.writeFileSync(file, html);
console.log("Updated " + count + " WhatsApp links in laser-hair-removal/index.html");
