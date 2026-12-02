import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The UCS compose decides whether anyone can log in after an App Center
// upgrade. It used to enable WeKan's LDAP group filter with no group name and
// no group id attribute, carried over from 6.09, where that meant "in any
// group". WeKan 12.x refuses an incomplete group filter (wekan/wekan#3700), so
// after the 12.32 upgrade every LDAP login failed with "LDAP authentication
// failed". Access on UCS is the (wekanActivated=TRUE) user filter instead.

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const compose = fs.readFileSync(path.join(root, 'component/compose'), 'utf8');
const env = Object.fromEntries(
  [...compose.matchAll(/^\s*-\s*([A-Z][A-Z0-9_]*)=(.*)$/gm)].map((m) => [m[1], m[2].trim()]),
);

test('login is restricted by the wekanActivated user filter, not a group', () => {
  assert.equal(env.LDAP_USER_SEARCH_FILTER, '@%@wekan/LDAP_USER_SEARCH_FILTER@%@');
  assert.equal(env.LDAP_GROUP_FILTER_ENABLE, 'false');
});

test('the group lookup is complete, so Domain Admins become WeKan admins', () => {
  assert.equal(env.LDAP_SYNC_ADMIN_STATUS, 'true');
  assert.ok(env.LDAP_SYNC_ADMIN_GROUPS, 'LDAP_SYNC_ADMIN_GROUPS is set');
  for (const key of ['LDAP_GROUP_FILTER_GROUP_ID_ATTRIBUTE',
    'LDAP_GROUP_FILTER_GROUP_MEMBER_ATTRIBUTE', 'LDAP_GROUP_FILTER_GROUP_MEMBER_FORMAT']) {
    assert.ok(env[key], `${key} must be set, or WeKan answers with no groups and nobody is admin`);
  }
  assert.equal(env.LDAP_GROUP_FILTER_GROUP_ID_ATTRIBUTE, 'cn');
});

// Negative: a filter switched on again must name its group. WeKan refuses one
// that does not, which is exactly what locked everybody out.
test('a group filter is never enabled without a group name', () => {
  if (env.LDAP_GROUP_FILTER_ENABLE === 'true') {
    assert.ok(env.LDAP_GROUP_FILTER_GROUP_NAME, 'LDAP_GROUP_FILTER_GROUP_NAME');
  }
});

test('the Node startup gate requires a file and starts WeKan in the same process', () => {
  const block = compose.split('    container_name: wekan-app\n')[1];
  const command = block.match(/^    command:\n      - \/usr\/local\/bin\/node\n      - --input-type=module\n      - -e\n      - \|\n((?:^ {8}[^\n]*\n)+)/m);
  assert.ok(command);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ucs-compose-gate-'));
  try {
    const marker = path.join(temp, 'marker');
    const entrypoint = path.join(temp, 'entrypoint.mjs');
    fs.writeFileSync(entrypoint, 'console.log(process.argv[1]);');
    const script = command[1].replace(/^ {8}/gm, '')
      .replace('/data/.ucs-migration-complete', marker).replace('/build/wekan-entrypoint.mjs', entrypoint);
    const run = () => spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
    const missing = run();
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /UCS preinst migration has not completed/);
    fs.mkdirSync(marker);
    assert.equal(run().status, 1);
    fs.rmdirSync(marker);
    fs.writeFileSync(marker, '');
    const present = run();
    assert.equal(present.status, 0, present.stderr);
    assert.equal(present.stdout.trim(), entrypoint);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
