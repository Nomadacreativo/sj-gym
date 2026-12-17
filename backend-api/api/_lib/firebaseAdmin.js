import admin from "firebase-admin"

let cachedApp = null

export function isFirebaseAdminConfigured() {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  )
}

export function getAdminApp() {
  if (cachedApp) return cachedApp
  if (admin.apps.length > 0) {
    cachedApp = admin.apps[0]
    return cachedApp
  }

  if (!isFirebaseAdminConfigured()) {
    throw new Error("Firebase Admin SDK no está configurado en las variables de entorno")
  }

  const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")

  cachedApp = admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  })
  return cachedApp
}

export function getAdminAuth() {
  return getAdminApp().auth()
}

export function getAdminDb() {
  return getAdminApp().firestore()
}

export function requireAuth(allowedRoles = null) {
  return async (req, res, next) => {
    try {
      const authHeader = String(req.headers.authorization || "")
      if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Token de autenticación requerido" })
      }
      const idToken = authHeader.slice(7).trim()
      if (!idToken) {
        return res.status(401).json({ error: "Token inválido" })
      }

      const decoded = await getAdminAuth().verifyIdToken(idToken, true)
      let role = decoded.role || null
      let gymId = decoded.gymId || "gym_principal"

      // Fallback: read immutable staff role from Firestore usuarios/{uid} if custom claim not synced yet
      if (!role) {
        const staffDoc = await getAdminDb().collection("usuarios").doc(decoded.uid).get()
        if (staffDoc.exists) {
          const staffData = staffDoc.data() || {}
          if (staffData.activo === false) {
            return res.status(403).json({ error: "Cuenta desactivada" })
          }
          role = staffData.role || "staff"
          gymId = staffData.gymId || gymId
        } else {
          role = "member"
        }
      }

      if (Array.isArray(allowedRoles) && !allowedRoles.includes(role)) {
        return res.status(403).json({ error: "No tienes permisos suficientes para esta operación" })
      }

      req.authUser = {
        uid: decoded.uid,
        email: decoded.email || "",
        role,
        gymId,
      }
      return next()
    } catch (err) {
      return res.status(401).json({ error: "Sesión expirada o token no válido" })
    }
  }
}
