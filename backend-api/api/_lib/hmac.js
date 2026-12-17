import crypto from "node:crypto"

const QR_PREFIX = "GF1"
const DEFAULT_QR_TTL_SEC = 120
const MAX_WEBHOOK_SKEW_MS = 5 * 60 * 1000

function getSecret(envName) {
  const val = process.env[envName]
  if (!val || val.length < 16) {
    throw new Error(`Falta configurar el secreto seguro ${envName} en el servidor`)
  }
  return val
}

function hmacHex(secret, message) {
  return crypto.createHmac("sha256", secret).update(message).digest("hex")
}

export function timingSafeHexEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || a.length === 0) {
    return false
  }
  const bufA = Buffer.from(a, "utf8")
  const bufB = Buffer.from(b, "utf8")
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function signQrPass({ memberId, matricula, authUid, ttlSeconds = DEFAULT_QR_TTL_SEC }) {
  const secret = getSecret("QR_SIGNING_SECRET")
  const nowSec = Math.floor(Date.now() / 1000)
  const expSec = nowSec + Math.min(Math.max(Number(ttlSeconds) || DEFAULT_QR_TTL_SEC, 30), 300)
  const nonce = crypto.randomBytes(8).toString("hex")

  const payload = {
    mid: String(memberId),
    mat: String(matricula || ""),
    uid: authUid ? String(authUid) : null,
    iat: nowSec,
    exp: expSec,
    n: nonce,
  }

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
  const sig = hmacHex(secret, `${QR_PREFIX}.${payloadB64}`)
  const token = `${QR_PREFIX}.${payloadB64}.${sig}`

  return {
    token,
    issuedAt: new Date(nowSec * 1000).toISOString(),
    expiresAt: new Date(expSec * 1000).toISOString(),
    ttlSeconds: expSec - nowSec,
  }
}

export function verifyQrPass(token) {
  const secret = getSecret("QR_SIGNING_SECRET")
  if (typeof token !== "string") {
    return { valid: false, reason: "formato_invalido" }
  }
  const parts = token.trim().split(".")
  if (parts.length !== 3 || parts[0] !== QR_PREFIX) {
    return { valid: false, reason: "formato_invalido" }
  }

  const [, payloadB64, receivedSig] = parts
  const expectedSig = hmacHex(secret, `${QR_PREFIX}.${payloadB64}`)
  if (!timingSafeHexEqual(receivedSig, expectedSig)) {
    return { valid: false, reason: "firma_invalida" }
  }

  let payload
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"))
  } catch (_) {
    return { valid: false, reason: "payload_corrupto" }
  }

  const nowSec = Math.floor(Date.now() / 1000)
  if (!payload.exp || nowSec > Number(payload.exp)) {
    return { valid: false, reason: "pase_expirado", payload }
  }

  return { valid: true, payload }
}

export function verifyWebhookSignature(rawBody, signatureHeader, timestampHeader) {
  const secret = getSecret("ZKTECO_WEBHOOK_SECRET")
  if (!signatureHeader || !timestampHeader) {
    return { valid: false, reason: "cabeceras_faltantes" }
  }
  const ts = Number(timestampHeader)
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > MAX_WEBHOOK_SKEW_MS) {
    return { valid: false, reason: "timestamp_expirado" }
  }
  const expected = hmacHex(secret, `${ts}.${rawBody}`)
  if (!timingSafeHexEqual(String(signatureHeader).trim(), expected)) {
    return { valid: false, reason: "firma_invalida" }
  }
  return { valid: true }
}
