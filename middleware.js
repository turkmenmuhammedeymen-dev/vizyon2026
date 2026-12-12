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
    signal: AbortSignal.timeout(8000)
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
    process.env.SENTRIX_EDGE_SHARED_SECRET,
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
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#07111f;color:#edf4ff;font:16px system-ui}
main{width:min(92vw,470px);padding:32px;border:1px solid #26364d;border-radius:22px;background:#0d1a2b;text-align:center;box-shadow:0 24px 80px #0008}
.brand{font-weight:800;letter-spacing:.18em;color:#8ab4ff}p{color:#aebbd0;line-height:1.6}
input,button{width:100%;padding:13px;border-radius:10px;margin-top:10px;font:inherit}
input{background:#07111f;border:1px solid #31445f;color:white}
button{border:0;background:#6ea8ff;color:#061326;font-weight:700;cursor:pointer}
small{color:#8b9bb1}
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

async function signedStatus(request, host) {
  const params = proofParams(request, host);
  return parseCall("sentrixGetPublicAccessStatus", params);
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
    if (blocked.has(requestIp)) {
      return new Response("Erişim bu IP adresi için engellendi.", {
        status: 403,
        headers: {
          "cache-control": "no-store, no-cache, must-revalidate",
          "content-type": "text/plain; charset=utf-8",
          "x-content-type-options": "nosniff"
        }
      });
    }
    if (state.blocked && !validBypassCookie(request, host)) {
      return blockedPage(host);
    }

    const response = next();
    response.headers.set("cache-control", "private, no-store, max-age=0");
    response.headers.set("x-sentrix-edge", "verified");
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
        "x-sentrix-edge": "unavailable"
      }
    });
  }
}

export const config = {
  runtime: "nodejs"
};
