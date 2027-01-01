// Deploy with checks: build, deploy with wrangler, then confirm the live site serves this build.
// Run with `npm run deploy`. Exits non-zero if the live site does not show the new build.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const run = (cmd, opts = {}) => execSync(cmd, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', ...opts });
const say = (msg) => console.log(`\n==> ${msg}`);
const fail = (msg) => {
  console.error(`\nDeploy check failed: ${msg}`);
  process.exit(1);
};

// 1. Build. The build writes dist/version.json with the build id.
say('Building');
execSync('npm run build', { stdio: 'inherit' });

const local = JSON.parse(readFileSync('dist/version.json', 'utf8'));
const localIndex = readFileSync('dist/index.html', 'utf8');
const localEntry = localIndex.match(/assets\/index-[^"']+\.js/)?.[0];
if (!localEntry) fail('dist/index.html does not reference the entry script.');
if (local.build.endsWith('-dirty')) {
  console.warn(`\nWarning: building uncommitted changes (${local.build}). Commit before deploying so the live build can be traced.`);
}

// 2. Deploy. Wrangler prints the URL the Worker is served from.
say(`Deploying build ${local.build} (app ${local.app}, schema ${local.schema})`);
const deployOut = execSync('npx wrangler deploy', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
process.stdout.write(deployOut);
const url = process.env.SMOKE_URL || deployOut.match(/https?:\/\/[^\s]+/)?.[0]?.replace(/\/$/, '');
if (!url) fail('Could not find the deployed URL. Set SMOKE_URL to the site address and run the check again.');

// 3. Smoke test. Cloudflare and browsers may serve an older copy for a short time, so retry.
say(`Checking the live site at ${url}`);
const attempts = 8;
let last = '';
for (let i = 1; i <= attempts; i++) {
  try {
    const res = await fetch(`${url}/version.json?check=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const live = await res.json();
      const indexRes = await fetch(`${url}/?check=${Date.now()}`, { cache: 'no-store' });
      const liveIndex = await indexRes.text();
      const liveEntry = liveIndex.match(/assets\/index-[^"']+\.js/)?.[0];
      if (live.build === local.build && liveEntry === localEntry) {
        console.log(`Live site serves build ${live.build} (app ${live.app}, schema ${live.schema}).`);
        process.exit(0);
      }
      last = `live build ${live.build}, entry ${liveEntry}; expected build ${local.build}, entry ${localEntry}`;
    } else {
      last = `version.json returned HTTP ${res.status}`;
    }
  } catch (err) {
    last = err.message;
  }
  console.log(`  attempt ${i}/${attempts}: ${last}`);
  await new Promise((r) => setTimeout(r, 5000));
}
fail(`the live site does not show the new build after ${attempts} checks (${last}). Check the Cloudflare dashboard and the deployed Worker.`);
