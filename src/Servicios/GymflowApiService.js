import { auth } from "./firebase"

const API_BASE = String(import.meta.env.VITE_GYMFLOW_API_URL || "").replace(/\/+$/, "")

async function authorizedRequest(path, options = {}) {
  if (!API_BASE) {
    throw new Error("La API segura de Gymflow (VITE_GYMFLOW_API_URL) no está configurada")
  }
  const user = auth.currentUser
  if (!user) {
    throw new Error("Debes iniciar sesión para realizar esta operación")
  }
  const token = await user.getIdToken()
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || "Error al comunicarse con la API de Gymflow")
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

const GymflowApiService = {
  estaConfigurado() {
    return Boolean(API_BASE)
  },

  verificarQr(token, deviceId = "desktop_reception", deviceName = "Recepción Gymflow") {
    return authorizedRequest("/api/access/qr-verify", {
      method: "POST",
      body: JSON.stringify({ token, deviceId, deviceName }),
    })
  },

  emitirQrParaSocio(memberId) {
    return authorizedRequest("/api/access/qr-issue", {
      method: "POST",
      body: JSON.stringify({ memberId }),
    })
  },

  crearUsuarioStaff(payload) {
    return authorizedRequest("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  },

  eliminarUsuarioStaff(uid) {
    return authorizedRequest(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: "DELETE",
    })
  },

  consultarIA(prompt, mode = "admin_insights") {
    return authorizedRequest("/api/ai/gemini", {
      method: "POST",
      body: JSON.stringify({ prompt, mode }),
    })
  },
}

export default GymflowApiService
