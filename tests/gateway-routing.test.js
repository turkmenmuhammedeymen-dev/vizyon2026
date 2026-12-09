const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'back4app', 'main.js'), 'utf8');
const definitions = {};
const providerCalls = [];
let outboundRequests = 0;
let urlValidations = 0;
const context = {
  Parse: {
  Cloud: {
    define: (name, handler) => { definitions[name] = handler; },
    httpRequest: async () => {
      outboundRequests++;
      return { status: 200, text: '{"status":"ok"}' };
    },
    run: async name => {
        providerCalls.push(name);
        return 'Provider response';
      }
    }
  },
  _aethrionRequireInternalProvider: () => true,
  _aethrionRateLimitKey: name => name,
  enforceRateLimitStrict: async () => true,
  isLikelyTurkish: () => false,
  getAPIKey: async () => null,
  _aethrionGetGatewayUrl: async () => null,
  _aethrionGetGatewayToken: () => null,
  _aethrionValidatePublicHttpsBaseUrl: async () => {
    urlValidations++;
    throw new Error('Rejected URL');
  },
  _aeSuperAIResponse: (reply, provider, model, includeMetadata) =>
    includeMetadata ? { reply, provider, model } : reply,
  _aeCloudRunWithTimeout: async (name, params) => context.Parse.Cloud.run(name, params),
  cleanResponse: value => value,
  console: { log() {}, warn() {}, error() {} },
  global: {}
};

function registerSection(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(start, -1, `Missing source marker: ${startMarker}`);
  assert.notEqual(end, -1, `Missing source marker: ${endMarker}`);
  vm.runInNewContext(source.slice(start, end), context);
}

registerSection(
  'Parse.Cloud.define("superAI"',
  '// ================================================================\n// ========== AETHRION AI CHAT + DAILY QUOTA'
);
registerSection(
  'Parse.Cloud.define("callLocalLlama"',
  '/* AETHRION-LLM: own from-scratch model API'
);
registerSection(
  'Parse.Cloud.define("aethrionGatewayStatus"',
  '// Public, non-secret model catalogue'
);

(async () => {
  const privateCloud = await definitions.superAI({
    master: true,
    params: { prompt: 'Dolar kuru nedir?', model: 'cloud:openai', _privacy: true, includeMetadata: true }
  });
  assert.equal(privateCloud.model, 'private-offline');
  assert.deepEqual(providerCalls, [], 'private mode must not call web search or cloud providers');

  const privateAuto = await definitions.superAI({
    master: true,
    params: { prompt: 'Dolar kuru nedir?', model: 'auto', _privacy: true, includeMetadata: true }
  });
  assert.equal(privateAuto.model, 'private-offline');
  assert.deepEqual(providerCalls, [], 'private automatic routing must remain local-only');

  const invalidModel = await definitions.superAI({
    master: true,
    params: { prompt: 'Hello', model: 'not-a-registered-model', includeMetadata: true }
  });
  assert.equal(invalidModel.model, 'invalid-model');
  assert.deepEqual(providerCalls, [], 'unknown selections must not silently fall back to automatic routing');

  const cloudResult = await definitions.superAI({
    master: true,
    params: { prompt: 'Hello', model: 'cloud:openai', includeMetadata: true }
  });
  assert.equal(cloudResult.reply, 'Provider response');
  assert.deepEqual(providerCalls, ['callOpenAI'], 'explicit provider selection remains available outside private mode');

  context._aethrionGetGatewayUrl = async () => 'https://gateway.example';
  context._aethrionGetGatewayToken = () => 'gateway-token-for-test';
  const rejectedGatewayResult = await definitions.callLocalLlama({
    master: true,
    params: { prompt: 'Hello', model: 'gemma3:4b' }
  });
  assert.equal(rejectedGatewayResult, null);
  assert.equal(urlValidations, 1, 'local Gateway chat must validate its configured URL');
  const rejectedStatus = await definitions.aethrionGatewayStatus({ user: { id: 'u1' } });
  assert.equal(rejectedStatus.reachable, false);
  assert.equal(urlValidations, 2, 'Gateway health checks must validate their configured URL');
  assert.equal(outboundRequests, 0, 'health checks must validate gateway URLs before connecting');
  const rejectedSmoke = await definitions.aethrionGatewaySmokeTest({ user: { id: 'u1' } });
  assert.equal(rejectedSmoke.success, false);
  assert.equal(urlValidations, 3, 'Gateway smoke tests must validate their configured URL');
  assert.equal(outboundRequests, 0, 'smoke tests must validate gateway URLs before sending credentials');

  assert.match(source, /contextPrefix:\s*_suitePre\.prefix\s*\|\|\s*''/);
  assert.match(source, /_privacy:\s*_suitePre\.privacy\s*===\s*true/);
  const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(index, /id="nvidiaModelSelector"[\s\S]{0,800}aethrionModelSelect/);
  console.log('Gateway routing and privacy regression tests passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
