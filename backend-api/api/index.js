import express from "express"
import cors from "cors"
import { z } from "zod"
import { GoogleGenAI } from "@google/genai"
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
  requireAuth,
} from "./_lib/firebaseAdmin.js"
import {
  signQrPass,
  verifyQrPass,
  verifyWebhookSignature,
} from "./_lib/hmac.js"

const app = express()

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map(o => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return callback(null, true)
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error("Origen CORS no permitido"))
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-gymflow-signature", "x-gymflow-timestamp"],
  })
)

app.use(
  express.json({
    limit: "512kb",
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString("utf8")
    },
  })
)

function formatDateTime(date = new Date()) {
  const pad = n => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function isMembershipActive(memberData) {
  if (!memberData) return { active: false, reason: "miembro_no_encontrado" }
  if (memberData.estado === "SUSPENDIDO") return { active: false, reason: "suspendido" }
  if (!memberData.fechaFin) return { active: false, reason: "sin_membresia" }
  const end = new Date(String(memberData.fechaFin).replace(" ", "T"))
  if (Number.isNaN(end.getTime()) || end.getTime() < Date.now()) {
    return { active: false, reason: "membresia_vencida" }
  }
  return { active: true, reason: null }
}

// =========================================================================
// 1. Health & Identity
// =========================================================================

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "Gymflow Secure API",
    firebaseConfigured: isFirebaseAdminConfigured(),
    qrConfigured: Boolean(process.env.QR_SIGNING_SECRET),
    zktecoConfigured: Boolean(process.env.ZKTECO_WEBHOOK_SECRET),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  })
})

app.get("/api/auth/me", requireAuth(), (req, res) => {
  res.json({ user: req.authUser })
})

// =========================================================================
// 2. Staff & Role Management (Admin / Superadmin Only)
// =========================================================================

const createUserSchema = z.object({
  usuario: z.string().trim().min(2).max(100),
  nombre: z.string().trim().min(2).max(150),
  telefono: z.string().trim().min(5).max(40),
  email: z.string().trim().email().max(200).optional(),
  password: z.string().min(12).max(128),
  role: z.enum(["superadmin", "admin", "staff", "trainer", "member"]).default("staff"),
})

app.post("/api/admin/users", requireAuth(["superadmin", "admin"]), async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos de usuario inválidos", details: parsed.error.flatten() })
  }

  const data = parsed.data
  if (data.role === "superadmin" && req.authUser.role !== "superadmin") {
    return res.status(403).json({ error: "Solo un superadmin puede crear otro superadmin" })
  }

  const cleanSlug = data.usuario.toLowerCase().replace(/[^a-z0-9._-]/g, "")
  const email = data.email || `${cleanSlug}@gymflow.local`

  try {
    const userRecord = await getAdminAuth().createUser({
      email,
      password: data.password,
      displayName: data.nombre,
    })

    await getAdminAuth().setCustomUserClaims(userRecord.uid, {
      role: data.role,
      gymId: req.authUser.gymId,
    })

    if (data.role !== "member") {
      await getAdminDb().collection("usuarios").doc(userRecord.uid).set({
        usuario: data.usuario,
        nombre: data.nombre,
        telefono: data.telefono,
        email,
        role: data.role,
        activo: true,
        gymId: req.authUser.gymId,
        creadoEn: new Date(),
      })
    }

    return res.status(201).json({
      uid: userRecord.uid,
      email,
      role: data.role,
      usuario: data.usuario,
    })
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo crear el usuario" })
  }
})

const roleSchema = z.object({
  role: z.enum(["superadmin", "admin", "staff", "trainer", "member"]),
})

app.patch("/api/admin/users/:uid/role", requireAuth(["superadmin", "admin"]), async (req, res) => {
  const parsed = roleSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: "Rol inválido" })
  }
  const { uid } = req.params
  if (parsed.data.role === "superadmin" && req.authUser.role !== "superadmin") {
    return res.status(403).json({ error: "Solo un superadmin puede asignar rol superadmin" })
  }
  try {
    await getAdminAuth().setCustomUserClaims(uid, {
      role: parsed.data.role,
      gymId: req.authUser.gymId,
    })
    await getAdminDb().collection("usuarios").doc(uid).set(
      { role: parsed.data.role },
      { merge: true }
    )
    return res.json({ ok: true, uid, role: parsed.data.role })
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo actualizar el rol" })
  }
})

app.delete("/api/admin/users/:uid", requireAuth(["superadmin", "admin"]), async (req, res) => {
  const { uid } = req.params
  if (uid === req.authUser.uid) {
    return res.status(400).json({ error: "No puedes eliminar tu propia cuenta" })
  }
  try {
    await getAdminAuth().deleteUser(uid).catch(() => {})
    await getAdminDb().collection("usuarios").doc(uid).delete()
    return res.json({ ok: true, uid })
  } catch (err) {
    return res.status(400).json({ error: err?.message || "No se pudo eliminar el usuario" })
  }
})

// =========================================================================
// 3. Cryptographic QR Access Passes (Issue & Verify)
// =========================================================================

const issueQrSchema = z.object({
  memberId: z.string().min(1).max(128).optional(),
})

app.post("/api/access/qr-issue", requireAuth(), async (req, res) => {
  const parsed = issueQrSchema.safeParse(req.body || {})
  if (!parsed.success) {
    return res.status(400).json({ error: "Solicitud inválida" })
  }

  const db = getAdminDb()
  const isStaffUser = ["superadmin", "admin", "staff"].includes(req.authUser.role)
  let memberDoc = null

  if (isStaffUser && parsed.data.memberId) {
    const snap = await db.collection("miembros").doc(parsed.data.memberId).get()
    if (snap.exists) memberDoc = snap
  } else {
    // Member requesting their own pass
    const direct = await db.collection("miembros").doc(req.authUser.uid).get()
    if (direct.exists) {
      memberDoc = direct
    } else {
      const q = await db
        .collection("miembros")
        .where("authUid", "==", req.authUser.uid)
        .limit(1)
        .get()
      if (!q.empty) memberDoc = q.docs[0]
    }
  }

  if (!memberDoc) {
    return res.status(404).json({ error: "Perfil de socio no encontrado" })
  }

  const memberData = memberDoc.data()
  const status = isMembershipActive(memberData)
  if (!status.active) {
    return res.status(403).json({
      error: "La membresía no está activa",
      reason: status.reason,
    })
  }

  try {
    const pass = signQrPass({
      memberId: memberDoc.id,
      matricula: memberData.matricula,
      authUid: memberData.authUid || req.authUser.uid,
    })

    await db.collection("accessPasses").doc(memberData.authUid || memberDoc.id).set({
      memberId: memberDoc.id,
      matricula: memberData.matricula || "",
      issuedAt: pass.issuedAt,
      expiresAt: pass.expiresAt,
      status: "active",
    })

    return res.json(pass)
  } catch (err) {
    return res.status(500).json({ error: err?.message || "No se pudo emitir el pase QR" })
  }
})

const verifyQrSchema = z.object({
  token: z.string().min(10).max(2048),
  deviceId: z.string().max(80).default("desktop_reception"),
  deviceName: z.string().max(150).default("Recepción Gymflow"),
})

app.post("/api/access/qr-verify", requireAuth(["superadmin", "admin", "staff"]), async (req, res) => {
  const parsed = verifyQrSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: "Token QR inválido" })
  }

  const db = getAdminDb()
  let check
  try {
    check = verifyQrPass(parsed.data.token)
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Error verificando firma QR" })
  }

  const now = new Date()
  const baseLog = {
    fecha: formatDateTime(now),
    rawTimestamp: now.getTime(),
    idUsuario: req.authUser.uid,
    metodo: "qr",
    deviceId: parsed.data.deviceId,
    deviceName: parsed.data.deviceName,
    gymId: req.authUser.gymId,
  }

  if (!check.valid) {
    await db.collection("visitas").add({
      ...baseLog,
      idMiembro: check.payload?.mid || null,
      authUid: check.payload?.uid || null,
      matricula: check.payload?.mat || "",
      nombreMiembro: "Pase QR inválido",
      idMembresia: null,
      tipo: "denegado",
      estado: "denegado",
      motivoDenegado: check.reason,
    })
    return res.status(403).json({
      allowed: false,
      reason: check.reason,
    })
  }

  const memberSnap = await db.collection("miembros").doc(check.payload.mid).get()
  const memberData = memberSnap.exists ? memberSnap.data() : null
  const membership = isMembershipActive(memberData)

  const logDoc = {
    ...baseLog,
    idMiembro: memberSnap.exists ? memberSnap.id : null,
    authUid: memberData?.authUid || null,
    nombreMiembro: memberData?.nombre || "Desconocido",
    matricula: memberData?.matricula || "",
    idMembresia: memberData?.idMembresia || null,
    nombreMembresia: memberData?.nombreMembresia || "",
    tipo: membership.active ? "entrada" : "denegado",
    estado: membership.active ? "permitido" : "denegado",
    motivoDenegado: membership.reason,
  }

  const created = await db.collection("visitas").add(logDoc)

  return res.status(membership.active ? 200 : 403).json({
    allowed: membership.active,
    reason: membership.reason,
    visitId: created.id,
    member: memberData
      ? {
          id: memberSnap.id,
          nombre: memberData.nombre,
          matricula: memberData.matricula,
          estado: membership.active ? "ACTIVO" : "VENCIDO",
          fechaFin: memberData.fechaFin || null,
        }
      : null,
  })
})

// =========================================================================
// 4. ZKTeco / Edge Connector Webhook (HMAC-SHA256 Signed)
// =========================================================================

const zktecoSchema = z.object({
  terminalId: z.string().min(1).max(80),
  terminalName: z.string().max(150).optional(),
  matricula: z.string().min(1).max(60).optional(),
  templateHash: z.string().min(16).max(128).optional(),
  latencyMs: z.number().min(0).max(60000).optional(),
})

app.post("/api/zkteco/webhook", async (req, res) => {
  let sigCheck
  try {
    sigCheck = verifyWebhookSignature(
      req.rawBody || JSON.stringify(req.body || {}),
      req.headers["x-gymflow-signature"],
      req.headers["x-gymflow-timestamp"]
    )
  } catch (err) {
    return res.status(500).json({ error: err?.message })
  }

  if (!sigCheck.valid) {
    return res.status(401).json({ error: "Firma de webhook rechazada", reason: sigCheck.reason })
  }

  const parsed = zktecoSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: "Payload de terminal inválido" })
  }

  const db = getAdminDb()
  const { terminalId, terminalName, matricula, latencyMs } = parsed.data

  await db.collection("terminales").doc(terminalId).set(
    {
      nombre: terminalName || terminalId,
      estado: "online",
      latenciaMs: latencyMs ?? 12,
      ultimoHeartbeat: new Date(),
      activo: true,
    },
    { merge: true }
  )

  if (!matricula) {
    return res.json({ ok: true, type: "heartbeat" })
  }

  const memberQ = await db.collection("miembros").where("matricula", "==", matricula).limit(1).get()
  const memberSnap = memberQ.empty ? null : memberQ.docs[0]
  const memberData = memberSnap ? memberSnap.data() : null
  const membership = isMembershipActive(memberData)
  const now = new Date()

  await db.collection("visitas").add({
    idMiembro: memberSnap ? memberSnap.id : null,
    authUid: memberData?.authUid || null,
    nombreMiembro: memberData?.nombre || "No registrado",
    matricula,
    idMembresia: memberData?.idMembresia || null,
    nombreMembresia: memberData?.nombreMembresia || "",
    fecha: formatDateTime(now),
    rawTimestamp: now.getTime(),
    tipo: membership.active ? "entrada" : "denegado",
    metodo: "huella",
    estado: membership.active ? "permitido" : "denegado",
    motivoDenegado: membership.reason,
    deviceId: terminalId,
    deviceName: terminalName || terminalId,
  })

  return res.json({
    allowed: membership.active,
    reason: membership.reason,
    memberName: memberData?.nombre || null,
  })
})

// =========================================================================
// 5. Gemini AI Server Proxy (No API Key in Client/APK)
// =========================================================================

const geminiSchema = z.object({
  prompt: z.string().trim().min(3).max(2000),
  mode: z.enum(["routine", "nutrition", "admin_insights"]).default("routine"),
})

app.post("/api/ai/gemini", requireAuth(), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "Servicio de IA no configurado en el servidor" })
  }

  const parsed = geminiSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: "Prompt inválido" })
  }

  if (parsed.data.mode === "admin_insights" && !["superadmin", "admin"].includes(req.authUser.role)) {
    return res.status(403).json({ error: "Solo administradores pueden solicitar análisis gerenciales" })
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    const systemPrefix =
      parsed.data.mode === "nutrition"
        ? "Eres el nutriólogo deportivo de Gymflow. Responde en español, claro y seguro."
        : parsed.data.mode === "admin_insights"
        ? "Eres el analista operativo de Gymflow. Responde en español con recomendaciones accionables."
        : "Eres el entrenador personal certificado de Gymflow. Diseña rutinas seguras en español."

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `${systemPrefix}\n\nSolicitud: ${parsed.data.prompt}`,
    })

    return res.json({
      ok: true,
      text: response.text || "",
    })
  } catch (err) {
    return res.status(502).json({ error: "Error al consultar Gemini AI" })
  }
})

// Local dev server support
if (process.env.VERCEL !== "1" && process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT || 3001)
  app.listen(port, () => {
    console.log(`Gymflow Secure API escuchando en http://127.0.0.1:${port}`)
  })
}

export default app
