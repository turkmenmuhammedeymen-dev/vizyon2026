/**
 * SENTRIX access-control adapter for Vercel Routing Middleware.
 *
 * Framework-agnostic Vercel Routing Middleware (Node.js runtime).
 * When SENTRIX is not configured, traffic is passed through;
 * the health endpoint reports exactly which server-side settings are missing.
 * Once configured, failures are fail-closed so the UI never claims a site is
 * protected when the control plane cannot be reached.
 */
import { next, ipAddress } from "@vercel/functions";
import { isIP } from "node:net";
import { createHmac, timingSafeEqual } from "node:crypto";

// SENTRIX_MANAGED_ADAPTER — generated per verified property by SENTRIX.
const GENERATED_SITE_ID = "30079cb9f7f70b9884f18b01c9a1ab05";
const GENERATED_HOST = "aethrion.dev";
function siteIdValue() {
  return String(process.env["SENTRIX_SITE_ID"] || (GENERATED_SITE_ID.startsWith("__") ? "" : GENERATED_SITE_ID)).trim();
}
function enforcedHostValue() {
  return String(process.env.SENTRIX_ENFORCED_HOST || (GENERATED_HOST.startsWith("__") ? "" : GENERATED_HOST)).trim().toLowerCase();
}

const PARSE_URL = "https://parseapi.back4app.com";
const PROVIDER = "vercel-routing-middleware";
const ADAPTER_VERSION = "3";
const REQUIRED_ENV = [
  "SENTRIX_APP_ID",
  "SENTRIX_JS_KEY",
  "SENTRIX_BYPASS_SECRET",
  "SENTRIX_EDGE_SHARED_SECRET"
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "x-content-type-options": "nosniff"
    }
  });
}

function missingConfig() {
  const missing = REQUIRED_ENV.filter((key) => {
    const value = process.env[key];
    return typeof value !== "string" || value.trim().length < 1;
  });
  if (!siteIdValue()) missing.push("SENTRIX_SITE_ID");
  if (!enforcedHostValue()) missing.push("SENTRIX_ENFORCED_HOST");
  return missing;
}

function hostAllowed(host) {
  const configured = enforcedHostValue();
  return !!configured && configured === host.toLowerCase();
}

function normalizeEdgeIp(value) {
  const raw = String(value || "").trim().toLowerCase();
  const version = isIP(raw);
  if (version === 0) return "";
  if (raw.startsWith("::ffff:") && isIP(raw.slice(7)) === 4) return raw.slice(7);
  if (version === 6) {
    // WHATWG URL canonicalizes equivalent IPv6 spellings before comparison.
    return new URL("http://[" + raw + "]/").hostname.slice(1, -1);
  }
  return raw;
}

function clientIp(request) {
  // Use Vercel's trusted request metadata, never visitor-supplied forwarding headers.
  try {
    return normalizeEdgeIp(ipAddress(request));
  } catch {
    return "";
  }
}

function hmacHex(secret, value) {
  return createHmac("sha256", secret).update(value, "utf8").digest("hex");
}

function safeEqualHex(a, b) {
  if (!/^[a-f0-9]{64}$/i.test(a) || !/^[a-f0-9]{64}$/i.test(b)) return false;
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

async function parseCall(name, params) {
  const response = await fetch(PARSE_URL + "/functions/" + encodeURIComponent(name), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-parse-application-id": process.env.SENTRIX_APP_ID,
      "x-parse-javascript-key": process.env.SENTRIX_JS_KEY
    },
    body: JSON.stringify(params || {}),
    cache: "no-store",
    signal: AbortSignal.timeout(5000)
  });

  const raw = await response.text();
  let payload;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error("BACK4APP_INVALID_RESPONSE");
  }

  if (!response.ok || payload.error) {
    const message = String(payload.error || "BACK4APP_HTTP_" + response.status);
    throw new Error(message.slice(0, 160));
  }
  return payload.result || {};
}

function proofParams(request, host) {
  const edgeIp = clientIp(request);
  if (!edgeIp) throw new Error("EDGE_CLIENT_IP_MISSING");
  const edgeTimestamp = Date.now();
  const edgeSignature = hmacHex(
    String(process.env.SENTRIX_EDGE_SHARED_SECRET || '').trim(),
    siteIdValue() + "|" + host + "|" + edgeIp + "|" + edgeTimestamp
  );
  return {
    siteId: siteIdValue(),
    host,
    edgeIp,
    edgeTimestamp,
    edgeSignature,
    provider: PROVIDER,
    adapterVersion: ADAPTER_VERSION
  };
}


function readCookie(request, name) {
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      return part.slice(index + 1).trim();
    }
  }
  return "";
}

function validBypassCookie(request, host) {
  const raw = readCookie(request, "sx_access");
  const parts = raw.split(".");
  if (parts.length !== 2) return false;
  const expires = Number(parts[0]);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000)) return false;
  const expected = hmacHex(
    process.env.SENTRIX_BYPASS_SECRET,
    siteIdValue() + "|" + host + "|" + parts[0]
  );
  return safeEqualHex(expected, parts[1]);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function blockedPage(host) {
  const safeHost = escapeHtml(host);
  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Geçici erişim engeli · SENTRIX</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#001512;color:#e8f7f4;font:16px system-ui}
main{width:min(92vw,470px);padding:32px;border:1px solid #193d36;border-radius:22px;background:#041f1b;text-align:center;box-shadow:0 24px 80px #050d0c88}
.brand{font-weight:800;letter-spacing:.18em;color:#4cccb5}p{color:#a4c2bb;line-height:1.6}
input,button{width:100%;padding:13px;border-radius:10px;margin-top:10px;font:inherit}
input{background:#001512;border:1px solid #1e4c45;color:white}
button{border:0;background:#1fc1ab;color:#011814;font-weight:700;cursor:pointer}
small{color:#81a29b}
</style>
</head>
<body>
<main>
<div class="brand">SENTRIX</div>
<h1>Site geçici olarak erişime kapalı</h1>
<p><strong>${safeHost}</strong> için site sahibi tarafından geçici erişim kısıtlaması etkinleştirildi.</p>
<form method="post" action="/__sentrix/access">
<label for="code">Yetkili erişim kodu</label>
<input id="code" name="code" required maxlength="80" autocomplete="one-time-code" placeholder="Mülke özel erişim kodu">
<button type="submit">Kodu doğrula</button>
</form>
<p><small>SENTRIX · <a href="https://sentrix-security.vercel.app/" rel="noopener noreferrer">Güvenlik çalışma alanı</a></small></p>
</main>
</body>
</html>`;
  return new Response(html, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, no-cache, must-revalidate",
      "retry-after": "300",
      "x-robots-tag": "noindex, nofollow",
      "x-content-type-options": "nosniff"
    }
  });
}

function blockedIpPage(host) {
  const safeHost = escapeHtml(host);
  const html = `<!doctype html><html lang="tr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#011511">
<title>Erişim engellendi · SENTRIX</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 0%,#1c413c 0,transparent 48%),linear-gradient(145deg,#000e0b,#021c18 55%,#011511);color:#edfaf6;font:16px/1.65 Inter,ui-sans-serif,system-ui,Segoe UI,sans-serif}
main{position:relative;isolation:isolate;overflow:hidden;width:min(100%,620px);padding:clamp(28px,6vw,54px);border:1px solid #205951;border-radius:28px;background:linear-gradient(145deg,#092824f2,#021b17f5);text-align:center;box-shadow:0 30px 100px #050d0c99,0 0 70px #00a49318}
main:before{content:"";position:absolute;z-index:-1;width:360px;height:360px;left:50%;top:-280px;transform:translateX(-50%);border-radius:50%;background:#4acec122;filter:blur(28px)}
.logo{width:104px;height:104px;display:block;margin:0 auto 18px;filter:drop-shadow(0 0 24px #00a89355)}
.brand{font-size:13px;font-weight:900;letter-spacing:.34em;color:#ade7de}
.tag{display:inline-flex;align-items:center;gap:8px;margin:22px auto 8px;padding:7px 12px;border:1px solid #794241;border-radius:999px;background:#372018;color:#ffb8b4;font-size:11px;font-weight:800;letter-spacing:.14em}
.dot{width:7px;height:7px;border-radius:50%;background:#f97c7b;box-shadow:0 0 12px #f97c7b}
h1{margin:12px 0;font-size:clamp(30px,6vw,44px);line-height:1.12;letter-spacing:-.04em}
p{margin:12px auto;color:#afccc6;max-width:470px}
.host{display:inline-block;margin:12px auto 2px;padding:9px 14px;border:1px solid #194d46;border-radius:10px;background:#011815;color:#9debe1;font:600 13px ui-monospace,monospace;overflow-wrap:anywhere}
.rule{height:1px;margin:26px 0;background:linear-gradient(90deg,transparent,#275851,transparent)}
.note{font-size:13px;color:#88ada7}
.foot{margin-top:24px;font-size:11px;font-weight:800;letter-spacing:.22em;color:#6e9b93}
</style></head><body><main>
<img class="logo" alt="SENTRIX shield logo" src="data:image/svg+xml,${encodeURIComponent(logo)}">
<div class="brand">SENTRIX SECURITY</div>
<div class="tag"><span class="dot"></span> ERİŞİM ENGELLENDİ · HTTP 403</div>
<h1>Bu siteye erişiminiz<br>engellendi.</h1>
<p>Bu erişim, site kurucusu tarafından SENTRIX güvenlik sistemi üzerinden kısıtlandı.</p>
<div class="host">${safeHost}</div><div class="rule"></div>
<p class="note">Bu karar otomatik güvenlik denetimi kapsamında uygulanmaktadır. Hatalı olduğunu düşünüyorsanız site yöneticisiyle iletişime geçin.</p>
<div class="foot">PROTECTED BY SENTRIX · AN EMSYLLIS PROJECT</div>
</main></body></html>`;
  return new Response(html, {status:403,headers:{
    "content-type":"text/html; charset=utf-8",
    "cache-control":"no-store, no-cache, must-revalidate",
    "x-robots-tag":"noindex, nofollow",
    "x-content-type-options":"nosniff",
    "referrer-policy":"no-referrer"
  }});
}

// Son geçerli imzalı durum (örnek başına, kısa ömürlü). Back4App bir an yanıt
// vermese bile, daha önce DOĞRULANMIŞ durum varken site kapanmaz; hiç doğrulanmış
// durum yoksa yine kapalı kalır (fail-closed korunur).
const STALE_MS = 10 * 60 * 1000;
const lastGood = new Map();

function transient(error) {
  const m = String(error?.message || error);
  return /timeout|aborted|fetch failed|BACK4APP_HTTP_(5|402|429)|BACK4APP_INVALID_RESPONSE|ECONN|ENOTFOUND|EAI_AGAIN|network/i.test(m);
}

async function signedStatus(request, host) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // Her denemede yeni imza: zaman damgası 60 sn penceresinde kalır.
      const state = await parseCall("sentrixGetPublicAccessStatus", proofParams(request, host));
      if (Array.isArray(state.blockedIps)) lastGood.set(host, { state, at: Date.now() });
      return state;
    } catch (error) {
      lastError = error;
      if (!transient(error)) break;
    }
  }
  const cached = lastGood.get(host);
  if (cached && Date.now() - cached.at < STALE_MS && transient(lastError)) {
    console.error("[SENTRIX] backend unavailable, using last verified state:", String(lastError?.message || lastError).slice(0, 160));
    return cached.state;
  }
  // Yalnızca açıkça isteyen için: SENTRIX_FAIL_OPEN=1 ise denetim hizmeti (ör. Back4App 402
  // kota/ödeme) kapalıyken site açık kalır; IP engeli bu sürede uygulanamaz. Varsayılan: kapalı.
  if (process.env.SENTRIX_FAIL_OPEN === "1" && transient(lastError)) {
    console.error("[SENTRIX] FAIL_OPEN active:", String(lastError?.message || lastError).slice(0, 160));
    return { blockedIps: [], blocked: false, failOpen: true };
  }
  throw lastError;
}

async function validateAccessCode(request, host) {
  const form = await request.formData();
  const code = String(form.get("code") || "").trim();
  if (!code || code.length > 80) throw new Error("ACCESS_CODE_INVALID");

  const params = proofParams(request, host);
  return parseCall("sentrixValidateAccessCode", {
    siteId: params.siteId,
    host,
    code,
    edgeIp: params.edgeIp,
    edgeTimestamp: params.edgeTimestamp,
    edgeSignature: params.edgeSignature
  });
}

export default async function sentrixRoutingMiddleware(request) {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase().replace(/\.$/, "");

  // Only the single explicitly configured SENTRIX property is controlled.
  // Preview deployments and unrelated Vercel aliases continue normally.
  if (!hostAllowed(host)) return next();

  const missing = missingConfig();
  if (missing.length) {
    if (url.pathname === "/__sentrix/health" && request.method === "GET") {
      return json({
        ok: false,
        stage: "configuration",
        provider: PROVIDER,
        host,
        missing
      }, 503);
    }
    return next();
  }

  if (url.pathname === "/__sentrix/access" && request.method === "POST") {
    try {
      const result = await validateAccessCode(request, host);
      if (!result.valid) return new Response("Kod geçersiz veya deneme sınırı aşıldı.", {
        status: 401,
        headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" }
      });

      const expires = String(Math.floor(Date.now() / 1000) + 300);
      const signature = hmacHex(
        process.env.SENTRIX_BYPASS_SECRET,
        siteIdValue() + "|" + host + "|" + expires
      );
      return new Response(null, {
        status: 303,
        headers: {
          location: url.origin + "/",
          "set-cookie": "sx_access=" + expires + "." + signature + "; Path=/; Max-Age=300; HttpOnly; Secure; SameSite=Lax",
          "cache-control": "no-store"
        }
      });
    } catch (error) {
      console.error("[SENTRIX] access-code validation failed:", String(error?.message || error));
      return new Response("SENTRIX doğrulama servisine şu anda ulaşılamıyor.", {
        status: 503,
        headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" }
      });
    }
  }

  try {
    const state = await signedStatus(request, host);
    if (!Array.isArray(state.blockedIps)) throw new Error("IP_BLOCK_LIST_UNAVAILABLE");

    if (url.pathname === "/__sentrix/health" && request.method === "GET" && state.failOpen) {
      return json({ ok: false, stage: "fail_open", host, provider: PROVIDER, error: "BACK4APP_UNAVAILABLE_FAIL_OPEN" }, 503);
    }
    if (url.pathname === "/__sentrix/health" && request.method === "GET") {
      return json({
        ok: true,
        stage: "edge_to_back4app_verified",
        host,
        siteId: siteIdValue(),
        provider: PROVIDER,
        adapterVersion: ADAPTER_VERSION,
        edgeProof: "verified",
        supportsIpBlocking: true,
        blockedIpsCount: state.blockedIps.length,
        blocked: !!state.blocked,
        checkedAt: new Date().toISOString()
      });
    }

    const requestIp = clientIp(request);
    if (!requestIp) throw new Error("EDGE_CLIENT_IP_MISSING");
    const blocked = new Set(state.blockedIps.map(normalizeEdgeIp).filter(Boolean));
    if (blocked.has(requestIp)) return blockedIpPage(host);
    if (state.blocked && !validBypassCookie(request, host)) {
      return blockedPage(host);
    }

    const response = next();
    response.headers.set("cache-control", "private, no-store, max-age=0");
    response.headers.set("x-sentrix-edge", state.failOpen ? "degraded" : "verified");
    return response;
  } catch (error) {
    const reason = String(error?.message || "SENTRIX_BACKEND_UNAVAILABLE").slice(0, 160);
    console.error("[SENTRIX] edge handshake failed:", reason);

    if (url.pathname === "/__sentrix/health" && request.method === "GET") {
      return json({
        ok: false,
        stage: "back4app_handshake",
        host,
        provider: PROVIDER,
        error: reason
      }, 503);
    }

    // Once configured, do not pretend the site is protected when the control
    // plane is unavailable. Fail closed until the signed check succeeds.
    return new Response("SENTRIX erişim kontrolü şu anda doğrulanamıyor. Lütfen daha sonra tekrar deneyin.", {
      status: 503,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "retry-after": "60",
        "x-sentrix-edge": "unavailable",
        "x-sentrix-reason": reason.replace(/[^A-Za-z0-9_:. -]/g, "").slice(0, 80)
      }
    });
  }
}

export const config = {
  runtime: "nodejs"
};
