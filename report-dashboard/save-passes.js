'use strict';
// Keeps every PASS across runs and builds the dashboard from them.
//
//   node report-dashboard/save-passes.js                  copy PASS flows of the last run, build the report from saved passes
//   node report-dashboard/save-passes.js --with-current   ...and also show this run's non-PASS flows in the report
//   node report-dashboard/save-passes.js --no-report      only copy
//
// run-maestro.js wipes maestro-output at the start of every run, so a pass from an earlier run would
// disappear. Each flow folder whose verdict is PASS (result.json status) is kept in
// report-dashboard/saved-passes/<flow>/ (the same flow run again replaces its older copy). The report is
// built through merge-results.js MERGE_FROM from: every saved pass + (with --current) the non-PASS flows of
// the last run. merge-results.js still re-derives every verdict from the kept log - nothing is trusted from here.
// run-maestro.js already saves huawei passes the moment they happen; this script also covers older output.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const HERE = __dirname;
const OUT = path.join(HERE, 'maestro-output');
const KEEP = path.join(HERE, 'saved-passes');
const INPUT = path.join(HERE, 'report-input');

const statusOf = (dir) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'result.json'), 'utf8')).status;
  } catch {
    return null;
  }
};
const flowDirs = (root) =>
  fs.existsSync(root) ? fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('_')) : [];

fs.mkdirSync(KEEP, { recursive: true });

let saved = 0;
const notKept = [];
for (const e of flowDirs(OUT)) {
  const src = path.join(OUT, e.name);
  if (statusOf(src) !== 'PASS') {
    notKept.push(`${e.name} (${statusOf(src) || 'no result'})`);
    continue;
  }
  fs.rmSync(path.join(KEEP, e.name), { recursive: true, force: true });
  fs.cpSync(src, path.join(KEEP, e.name), { recursive: true });
  saved++;
}
console.log(`save-passes: ${saved} passing flow(s) copied from the last run, ${flowDirs(KEEP).length} saved in total.`);
for (const s of notKept) console.log(`  not kept: ${s}`);

if (process.argv.includes('--no-report')) process.exit(0);
if (!flowDirs(KEEP).length) {
  console.error('save-passes: nothing saved yet - no report built.');
  process.exit(2);
}

// Report input = saved passes + (optionally) this run's flows that did not pass
fs.rmSync(INPUT, { recursive: true, force: true });
fs.mkdirSync(INPUT, { recursive: true });
for (const e of flowDirs(KEEP)) fs.cpSync(path.join(KEEP, e.name), path.join(INPUT, e.name), { recursive: true });
if (process.argv.includes('--with-current')) {
  for (const e of flowDirs(OUT)) {
    const src = path.join(OUT, e.name);
    if (statusOf(src) !== 'PASS') fs.cpSync(src, path.join(INPUT, e.name), { recursive: true });
  }
}

const env = { ...process.env, MERGE_FROM: INPUT, DASHBOARD_ENVIRONMENT: process.env.DASHBOARD_ENVIRONMENT || 'Huawei Pre-Prod' };
for (const script of ['merge-results.js', 'generate-dashboard.js']) {
  const r = spawnSync(process.execPath, [path.join(HERE, script)], { stdio: 'inherit', env });
  if (r.status !== 0) process.exit(r.status || 1);
}
console.log('\nsave-passes: report built - report-dashboard/dashboard.html');
