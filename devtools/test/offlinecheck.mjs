// Every app's offline list (offline.json, and sw.js for the apps whose worker holds the list) matches the files: each
// listed file is there with its size and its sha1 (first 12), and the worker carries the same version (Build 23).
// usage: node devtools/test/offlinecheck.mjs <repo> [--skip-media]   (--skip-media: a test copy without narration and
// videos – .mp3 / .mp4 / .webm are counted as skipped, not checked; everything else must match)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const repo = path.resolve(process.argv[2] || '.'), skip = process.argv.includes('--skip-media');
let bad = 0, n = 0, sk = 0;
for (const app of ['science', 'body', 'drone', 'space', 'maths', 'robotics', 'physics', 'chemistry', 'biology']) {
  const root = path.join(repo, app); const m = JSON.parse(fs.readFileSync(path.join(root, 'offline.json'), 'utf8')); let a = 0, b0 = bad;
  for (const [f, [h, z]] of Object.entries(m.files)) {
    const full = path.join(root, f); if (!fs.existsSync(full)) { if (skip && /\.(mp3|mp4|webm)$/.test(f)) { sk++; continue; } console.log(`MISSING ${app}/${f}`); bad++; continue; }
    const d = fs.readFileSync(full); a++; n++;
    if (d.length !== z || crypto.createHash('sha1').update(d).digest('hex').slice(0, 12) !== h) { console.log(`DIFFERENT ${app}/${f}`); bad++; }
  }
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  if (app === 'space') { if (!/const VERSION="solarsystem-[0-9a-f]{10}"/.test(sw) || !sw.includes('v:VERSION')) { console.log('space/sw.js: no version or the status without it'); bad++; } }
  else if (!sw.includes(`const VERSION = '${m.v}'`) || !sw.includes('v: VERSION')) { console.log(`${app}/sw.js: another version than offline.json (${m.v}) or no version in its status`); bad++; }
  console.log(`${app}: ${a} files checked, ${m.v}${bad > b0 ? ` – ${bad - b0} problems` : ''}`);
}
console.log(`offlinecheck: ${n} files checked, ${sk} media skipped, ${bad} problems`); process.exit(bad ? 1 : 0);
