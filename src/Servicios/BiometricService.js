const BRIDGE_URL = import.meta.env.VITE_BIOMETRIC_BRIDGE_URL || "http://127.0.0.1:47890"

async function fetchJson(path, options = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options.timeout || 15000)
  try {
    const res = await fetch(`${BRIDGE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || "Error al comunicarse con el agente biométrico")
    }
    return data
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Tiempo de espera agotado al conectar con el lector de huella")
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

async function sha256Hex(texto) {
  const encoded = new TextEncoder().encode(texto)
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded)
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("")
}

const BiometricService = {
  urlAgente() {
    return BRIDGE_URL
  },

  async obtenerEstado() {
    try {
      const data = await fetchJson("/health", { method: "GET", timeout: 4000 })
      return {
        conectado: Boolean(data.ok),
        modo: data.modo || "desconocido",
        lectores: Array.isArray(data.lectores) ? data.lectores : [],
        version: data.version || "1.0.0",
      }
    } catch (_) {
      return {
        conectado: false,
        modo: "desconectado",
        lectores: [],
        version: null,
      }
    }
  },

  async capturarHuella({ dedo = "indice_derecho", permitirSimulacion = true } = {}) {
    return fetchJson("/capture", {
      method: "POST",
      body: JSON.stringify({ dedo, permitirSimulacion }),
      timeout: 22000,
    })
  },

  async soportaWebAuthnPlataforma() {
    if (typeof window === "undefined" || !window.PublicKeyCredential) return false
    try {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    } catch (_) {
      return false
    }
  },

  async capturarConWindowsHello({ nombreMiembro = "Miembro SJ GYM", dedo = "indice_derecho" } = {}) {
    const disponible = await this.soportaWebAuthnPlataforma()
    if (!disponible) {
      throw new Error("Este equipo no tiene un sensor biométrico Windows Hello disponible")
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32))
    const userId = crypto.getRandomValues(new Uint8Array(16))

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "SJ GYM" },
        user: {
          id: userId,
          name: `${nombreMiembro.toLowerCase().replace(/\s+/g, ".")}@sjgym.local`,
          displayName: nombreMiembro,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
        },
        timeout: 60000,
      },
    })

    if (!credential) {
      throw new Error("Captura biométrica cancelada")
    }

    const template = arrayBufferToBase64(credential.rawId)
    const templateHash = await sha256Hex(template)

    return {
      registrada: true,
      dedo,
      template,
      templateHash,
      calidad: 98,
      dispositivo: "Sensor Biométrico del Equipo (Windows Hello)",
      origen: "webauthn",
      fechaRegistro: new Date().toISOString(),
    }
  },
}

export default BiometricService
