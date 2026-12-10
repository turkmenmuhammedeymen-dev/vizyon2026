// ================================================================
// AETHRION — Google Apps Script Mail Gateway
// Version: 1.0.0
// ================================================================
// Back4App Cloud Code calls this Web App using:
//   POST JSON { token, to, recipient, subject, html, text, body }
// Required Script Property:
//   APPS_SCRIPT_TOKEN = same secret configured in Back4App as APPS_SCRIPT_TOKEN
//
// Deploy as Web App:
//   Execute as: Me
//   Who has access: Anyone
// Keep the token in Script Properties. Never hard-code it in this file.
// ================================================================

var AETHRION_MAIL_VERSION = '1.0.0';
var AETHRION_MAIL_MARKER = 'data-aethrion-email-shell="1"';

function doGet() {
  return aethrionJson_({
    success: true,
    service: 'AETHRION Mail Gateway',
    version: AETHRION_MAIL_VERSION,
    message: 'AETHRION mail endpoint is online. POST is required to send mail.'
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!raw) return aethrionJson_({ success: false, error: 'POST JSON body is required.' });

    var data;
    try {
      data = JSON.parse(raw);
    } catch (parseError) {
      return aethrionJson_({ success: false, error: 'Invalid JSON payload.' });
    }

    var expectedToken = PropertiesService.getScriptProperties().getProperty('APPS_SCRIPT_TOKEN');
    var suppliedToken = String(data.token || '');
    if (!expectedToken) {
      return aethrionJson_({
        success: false,
        error: 'APPS_SCRIPT_TOKEN is missing from Apps Script Project Settings > Script Properties.'
      });
    }
    if (!suppliedToken || !aethrionConstantTimeEquals_(expectedToken, suppliedToken)) {
      return aethrionJson_({
        success: false,
        error: 'APPS_SCRIPT_TOKEN does not match the secret configured in Back4App.'
      });
    }

    var to = String(data.to || data.recipient || '').trim().toLowerCase();
    var subject = String(data.subject || '').trim();
    var html = String(data.html || data.body || '').trim();
    var textBody = String(data.text || '').trim();

    if (!aethrionIsValidEmail_(to)) {
      return aethrionJson_({ success: false, error: 'A valid recipient email is required.' });
    }
    if (!subject || subject.length > 180) {
      return aethrionJson_({ success: false, error: 'A valid subject is required (maximum 180 characters).' });
    }
    if (!html || html.length > 150000) {
      return aethrionJson_({ success: false, error: 'HTML content is missing or exceeds the 150 KB limit.' });
    }

    var brandedHtml = aethrionBrandEmailHtml_(subject, html);
    var options = { to: to, subject: subject, htmlBody: brandedHtml };
    if (textBody) options.body = textBody;
    else options.body = aethrionStripHtml_(html);

    MailApp.sendEmail(options);

    return aethrionJson_({
      success: true,
      message: 'Email accepted by Google Apps Script MailApp.',
      version: AETHRION_MAIL_VERSION,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    var errorMessage = String(err && err.message ? err.message : err);
    console.error('[AETHRION Mail] ' + errorMessage.slice(0, 240));
    if (/unauthorized mail request|not authorized to call|authorization is required|permission to call/i.test(errorMessage)) {
      return aethrionJson_({
        success: false,
        error: 'MailApp authorization is missing. The Apps Script owner must run authorizeAethrionMailGateway() in the editor, approve the mail permission, and deploy a new Web App version.'
      });
    }
    return aethrionJson_({ success: false, error: 'Mail gateway could not complete the request.' });
  }
}

function aethrionBrandEmailHtml_(subject, content) {
  var body = String(content || '');
  if (body.indexOf(AETHRION_MAIL_MARKER) !== -1) return body;

  var safeSubject = aethrionEscapeHtml_(subject || 'AETHRION notification');
  return '<!doctype html><html lang="tr"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#071326;color:#eaf0fb;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">AETHRION — Intelligence Without Limits. ' + safeSubject + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#071326;padding:32px 12px"><tr><td align="center">' +
    '<table ' + AETHRION_MAIL_MARKER + ' role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border:1px solid #263957;background:#0c1b33;border-radius:18px;overflow:hidden">' +
    '<tr><td style="padding:26px 30px;background:#10264a;border-bottom:1px solid #263957">' +
    '<div style="font-size:11px;letter-spacing:4px;color:#9eb5d5">EMSYLLIS TECHNOLOGY ECOSYSTEM</div>' +
    '<div style="margin-top:12px;font-size:27px;font-weight:800;letter-spacing:3px;color:#ffffff">AETHRION</div>' +
    '<div style="margin-top:5px;font-size:12px;letter-spacing:1.5px;color:#a9bfdf">INTELLIGENCE WITHOUT LIMITS</div></td></tr>' +
    '<tr><td style="padding:30px;color:#dce7f7;font-size:15px;line-height:1.75">' +
    '<div style="margin:0 0 22px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#7fa8ef">' + safeSubject + '</div>' +
    body +
    '</td></tr><tr><td style="padding:22px 30px;background:#09162a;border-top:1px solid #263957">' +
    '<div style="font-size:12px;line-height:1.8;color:#a7b8d2">AETHRION, EMSYLLIS teknoloji ekosistemi içinde geliştirilen bağımsız yapay zekâ ve dijital ürün platformudur.</div>' +
    '<div style="margin-top:12px;font-size:11px;line-height:1.8;color:#7186a5">Bu ileti otomatik olarak gönderilmiştir. Bu isteği siz başlatmadıysanız güvenle yok sayabilirsiniz.<br>' +
    '<a href="https://aethrion.dev/" style="color:#8eb4ff;text-decoration:none">aethrion.dev</a> · ' +
    '<a href="https://emsyllis.tech/" style="color:#8eb4ff;text-decoration:none">EMSYLLIS</a></div>' +
    '</td></tr></table><div style="padding:16px 8px;font-size:10px;letter-spacing:2px;color:#61728e">AETHRION / EMSYLLIS · SCIENCE · TECHNOLOGY · INTELLIGENCE</div>' +
    '</td></tr></table></body></html>';
}

function aethrionJson_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function aethrionConstantTimeEquals_(expected, actual) {
  expected = String(expected || '');
  actual = String(actual || '');
  var difference = expected.length ^ actual.length;
  var maxLength = Math.max(expected.length, actual.length);
  for (var i = 0; i < maxLength; i++) {
    difference |= (expected.charCodeAt(i) || 0) ^ (actual.charCodeAt(i) || 0);
  }
  return difference === 0 && expected.length > 0;
}

function aethrionIsValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function aethrionEscapeHtml_(value) {
  return String(value || '').replace(/[&<>"']/g, function (character) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character];
  });
}

function aethrionStripHtml_(html) {
  return String(html || '')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

// Run this once from the Apps Script editor as the deployment owner.
// Google displays the OAuth consent screen if MailApp authorization is missing.
// This checks authorization and quota without sending a message or exposing secrets.
function authorizeAethrionMailGateway() {
  var quota = MailApp.getRemainingDailyQuota();
  console.log('[AETHRION Mail] MailApp authorization confirmed; remaining daily quota: ' + quota);
  return { success: true, mailAppAuthorized: true, remainingDailyQuota: quota };
}

// Run this after authorization to verify token configuration and remaining quota.
function diagnoseAethrionMailGateway() {
  var token = PropertiesService.getScriptProperties().getProperty('APPS_SCRIPT_TOKEN');
  var authorization = authorizeAethrionMailGateway();
  var quota = authorization.remainingDailyQuota;
  var result = {
    service: 'AETHRION Mail Gateway',
    scriptTokenConfigured: !!(token && String(token).trim()),
    mailAppAuthorized: true,
    remainingDailyQuota: quota,
    nextStep: 'Make APPS_SCRIPT_TOKEN exactly match the Back4App APPS_SCRIPT_TOKEN value, then deploy a new Web App version.'
  };
  console.log(JSON.stringify(result));
  return result;
}

// Optional manual test. Set TEST_RECIPIENT_EMAIL to an address you own first.
function testAethrionMailGateway() {
  var recipient = PropertiesService.getScriptProperties().getProperty('TEST_RECIPIENT_EMAIL');
  if (!aethrionIsValidEmail_(recipient)) {
    throw new Error('Set TEST_RECIPIENT_EMAIL in Script Properties before running this test.');
  }
  MailApp.sendEmail({
    to: recipient,
    subject: 'AETHRION Mail Gateway Test',
    body: 'AETHRION branded email gateway test.',
    htmlBody: aethrionBrandEmailHtml_(
      'AETHRION Mail Gateway Test',
      '<h1 style="color:#ffffff">Test successful</h1><p>AETHRION mail layout is active.</p>'
    )
  });
  return { success: true, recipient: recipient };
}

function checkAethrionMailQuota() {
  return MailApp.getRemainingDailyQuota();
}
