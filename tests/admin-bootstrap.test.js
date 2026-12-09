'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  assertAdminBootstrapAllowed,
  ensureConfiguredAccount
} = require('../back4app/admin-bootstrap');

const users = new Map();
const calls = [];

class Query {
  constructor() {
    this.username = null;
  }

  equalTo(key, value) {
    assert.strictEqual(key, 'username');
    this.username = value;
    return this;
  }

  async first(options) {
    assert.deepStrictEqual(options, { useMasterKey: true });
    return users.get(this.username) || null;
  }
}

global.Parse = {
  User: function User() {},
  Query,
  Cloud: {
    async run(name, params, options) {
      calls.push({ name, params, options });
      return { success: true };
    }
  }
};

async function main() {
  assert.throws(() => assertAdminBootstrapAllowed({}), /yetkiniz yok/i);
  assert.throws(() => assertAdminBootstrapAllowed({ user: { get: () => 'member' } }), /yetkiniz yok/i);
  assert.doesNotThrow(() => assertAdminBootstrapAllowed({ master: true }));
  assert.doesNotThrow(() => assertAdminBootstrapAllowed({ user: { get: () => 'founder' } }));

  await assert.rejects(
    ensureConfiguredAccount('founder@example.com', 'wrong-password', 'configured-password'),
    /Geçersiz/
  );
  assert.strictEqual(calls.length, 0, 'invalid credentials must not trigger account initialization');

  assert.strictEqual(
    await ensureConfiguredAccount('founder@example.com', 'configured-password', 'configured-password'),
    true
  );
  assert.deepStrictEqual(calls, [{
    name: 'initAdminUsers',
    params: {},
    options: { useMasterKey: true }
  }]);

  users.set('founder@example.com', {});
  assert.strictEqual(
    await ensureConfiguredAccount('founder@example.com', 'changed-password', 'configured-password'),
    false
  );
  assert.strictEqual(calls.length, 1, 'existing accounts must not be reinitialized');

  const mainSource = fs.readFileSync(path.join(__dirname, '../back4app/main.js'), 'utf8');
  const legacySource = fs.readFileSync(path.join(__dirname, '../aethrion-legacy.js'), 'utf8');
  assert.match(mainSource, /assertAdminBootstrapAllowed\(request\)/);
  assert.doesNotMatch(mainSource, /isFirstSetup/);
  assert.match(mainSource, /ensureConfiguredAccount\(admin\.email,\s*password,\s*correctPass\)/);
  assert.match(mainSource, /ensureConfiguredAccount\(beta\.email,\s*password,\s*correctPass\)/);
  assert.match(mainSource, /ensureConfiguredAccount\(founderEmail,\s*password,\s*correctPass\)/);
  assert.doesNotMatch(legacySource, /Parse\.Cloud\.run\(['"]initAdminUsers/);
  console.log('Admin bootstrap authorization regression tests passed.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
