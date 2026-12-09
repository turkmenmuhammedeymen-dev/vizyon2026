'use strict';

function assertAdminBootstrapAllowed(request) {
    var caller = request && request.user;
    if (request && request.master === true) return;
    if (caller && typeof caller.get === 'function' && caller.get('role') === 'founder') return;
    throw new Error('Bu işlem için yetkiniz yok!');
}

async function ensureConfiguredAccount(username, password, configuredPassword) {
    var query = new Parse.Query(Parse.User);
    query.equalTo('username', username);
    var existing = await query.first({ useMasterKey: true });
    if (existing) return false;
    if (!password || !configuredPassword || password !== configuredPassword) {
        throw new Error('Geçersiz kullanıcı adı veya şifre!');
    }

    var result = await Parse.Cloud.run('initAdminUsers', {}, { useMasterKey: true });
    if (!result || result.success !== true) {
        throw new Error('Yönetici hesapları başlatılamadı.');
    }
    return true;
}

module.exports = {
    assertAdminBootstrapAllowed: assertAdminBootstrapAllowed,
    ensureConfiguredAccount: ensureConfiguredAccount
};
