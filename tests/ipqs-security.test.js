const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'back4app', 'main.js'), 'utf8');
const start = source.indexOf('// AETHRION SECURITY GATE — Back4App Cloud Code');
const end = source.indexOf('var _rateLimitStore = new Map();', start);
assert.notEqual(start, -1, 'IPQS gate source exists');
assert.notEqual(end, -1, 'IPQS gate source has an end boundary');

function createGate(responseData) {
    const functions = {};
    const warnings = [];
    const requests = [];
    const sandbox = {
        Parse: {
            Cloud: {
                define(name, handler) {
                    functions[name] = handler;
                    return handler;
                }
            }
        },
        process: { env: { IPQS_API_KEY: 'test-ipqs-key' } },
        fetch: async url => {
            requests.push(String(url));
            return { ok: true, json: async () => responseData };
        },
        console: {
            warn: (...args) => warnings.push(args.join(' ')),
            error: () => {}
        },
        AbortController,
        setTimeout,
        clearTimeout
    };

    vm.runInNewContext(source.slice(start, end) + `
        globalThis.getClientIp = _aethrionGetClientIp;
        Parse.Cloud.define('restrictedTestFunction', async function () { return 'ran'; });
    `, sandbox);

    return {
        getClientIp: sandbox.getClientIp,
        check: request => functions.aethrionSecurityCheck(request),
        invokeRestricted: request => functions.restrictedTestFunction(request),
        warnings,
        requests
    };
}

async function run() {
    const cleanGate = createGate({ success: true });
    assert.equal(cleanGate.getClientIp(null), '');
    assert.equal(cleanGate.getClientIp({
        ip: ' 198.51.100.10 ',
        headers: { 'x-real-ip': '198.51.100.11', 'x-forwarded-for': '198.51.100.12' }
    }), '198.51.100.10');
    assert.equal(cleanGate.getClientIp({ headers: { 'x-real-ip': '198.51.100.20' } }), '198.51.100.20');
    assert.equal(cleanGate.getClientIp({ headers: { 'X-Real-IP': '198.51.100.21' } }), '198.51.100.21');
    assert.equal(cleanGate.getClientIp({ headers: { 'x-real-ip': '198.51.100.20, 198.51.100.21' } }), '');
    assert.equal(cleanGate.getClientIp({ headers: { 'x-real-ip': '198.51.100.20 spoofed' } }), '');
    assert.equal(cleanGate.getClientIp({ headers: { 'x-forwarded-for': '198.51.100.22' } }), '');

    const unavailable = await cleanGate.check({
        params: { ip: '198.51.100.30' },
        headers: { 'x-forwarded-for': '198.51.100.31' }
    });
    assert.equal(unavailable.code, 'IP_UNAVAILABLE');
    assert.equal(unavailable.blocked, true);
    assert.equal(cleanGate.requests.length, 0);

    const allowed = await cleanGate.check({ ip: '198.51.100.40' });
    assert.equal(allowed.code, 'CLEAR');
    assert.equal(allowed.blocked, false);

    for (const flags of [
        { vpn: true },
        { active_vpn: true },
        { proxy: true },
        { tor: true },
        { active_tor: true }
    ]) {
        const gate = createGate({ success: true, ...flags });
        const result = await gate.check({ ip: '198.51.100.50' });
        assert.equal(result.blocked, true, JSON.stringify(flags));
        assert.equal(result.code, 'VPN_PROXY_OR_TOR', JSON.stringify(flags));
    }

    const blockedGate = createGate({
        success: true,
        proxy: true,
        fraud_score: 87,
        connection_type: 'Business'
    });
    const blocked = await blockedGate.check({ ip: '198.51.100.60' });
    assert.equal(blocked.blocked, true);
    assert.equal(blocked.code, 'VPN_PROXY_OR_TOR');
    assert.equal(blockedGate.warnings.length, 1);
    const diagnostic = blockedGate.warnings.join('\n');
    assert.match(diagnostic, /"proxy":true/);
    assert.match(diagnostic, /"fraudScore":87/);
    assert.match(diagnostic, /"connectionType":"Business"/);
    assert.doesNotMatch(diagnostic, /198\.51\.100\.60|test-ipqs-key/);

    await assert.rejects(
        blockedGate.invokeRestricted({ ip: '198.51.100.60' }),
        /AETHRION_VPN_PROXY_BLOCKED/
    );
    const policyGate = createGate({
        success: true,
        vpn: true,
        fraud_score: 87,
        connection_type: 'Business'
    });
    await assert.rejects(
        policyGate.invokeRestricted({ ip: '198.51.100.61' }),
        /AETHRION_VPN_PROXY_BLOCKED/
    );
    const policyDiagnostic = policyGate.warnings.join('\n');
    assert.match(policyDiagnostic, /"vpn":true/);
    assert.match(policyDiagnostic, /"fraudScore":87/);
    assert.doesNotMatch(policyDiagnostic, /198\.51\.100\.61|test-ipqs-key/);
    await assert.rejects(
        cleanGate.invokeRestricted({ headers: { 'x-forwarded-for': '198.51.100.70' } }),
        /AETHRION_SECURITY_IP_UNAVAILABLE/
    );

    console.log('IPQS security gate regression tests passed.');
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
