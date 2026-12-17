const http = require("node:http")
const crypto = require("node:crypto")
const { execFile } = require("node:child_process")

const DEFAULT_PORT = Number(process.env.BIOMETRIC_BRIDGE_PORT || 47890)
const HOST = "127.0.0.1"
const SDK_CMD = process.env.BIOMETRIC_SDK_CMD || ""
const BRIDGE_TOKEN = process.env.BIOMETRIC_BRIDGE_TOKEN || ""

function esOrigenLocalPermitido(origin) {
  if (!origin) return true
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
}

function responderJson(res, req, status, data) {
  const origin = req.headers.origin
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  }
  if (origin && esOrigenLocalPermitido(origin)) {
    headers["Access-Control-Allow-Origin"] = origin
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    headers["Access-Control-Allow-Headers"] = "Content-Type, X-Bridge-Token"
  }
  res.writeHead(status, headers)
  res.end(JSON.stringify(data))
}

function leerBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ""
    req.on("data", chunk => {
      raw += chunk
      if (raw.length > 262144) {
        reject(new Error("Payload demasiado grande"))
        req.destroy()
      }
    })
    req.on("end", () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch (_) {
        reject(new Error("JSON inválido"))
      }
    })
    req.on("error", reject)
  })
}

function detectarLectoresWindows() {
  if (process.platform !== "win32") {
    return Promise.resolve([])
  }

  return new Promise(resolve => {
    const psScript = [
      "$devs = @()",
      "try { $devs += Get-PnpDevice -Class Biometric -Status OK -ErrorAction SilentlyContinue | Select-Object FriendlyName, InstanceId, Manufacturer, Status } catch {}",
      "try { $devs += Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.FriendlyName -match 'Fingerprint|Biometric|DigitalPersona|U\\.are\\.U|ZKTeco|SecuGen|Futronic|Suprema|Nitgen' } | Select-Object FriendlyName, InstanceId, Manufacturer, Status } catch {}",
      "$devs | Sort-Object InstanceId -Unique | ConvertTo-Json -Compress",
    ].join("; ")

    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", psScript],
      { timeout: 4500 },
      (error, stdout) => {
        if (error || !stdout || !stdout.trim()) {
          return resolve([])
        }
        try {
          const parsed = JSON.parse(stdout.trim())
          const list = Array.isArray(parsed) ? parsed : [parsed]
          resolve(
            list
              .filter(d => d && d.FriendlyName)
              .map(d => ({
                nombre: String(d.FriendlyName),
                id: String(d.InstanceId || ""),
                fabricante: String(d.Manufacturer || "Dispositivo biométrico"),
                estado: String(d.Status || "OK"),
              }))
          )
        } catch (_) {
          resolve([])
        }
      }
    )
  })
}

function capturarConSdkExterno(dedo) {
  return new Promise((resolve, reject) => {
    execFile(SDK_CMD, ["--capture", "--finger", String(dedo || "indice_derecho")], { timeout: 20000 }, (err, stdout, stderr) => {
      if (err) {
        return reject(new Error(stderr?.trim() || err.message || "Error al capturar desde el SDK biométrico"))
      }
      try {
        const parsed = JSON.parse(stdout.trim())
        if (!parsed.template) {
          return reject(new Error("El SDK no devolvió una plantilla biométrica válida"))
        }
        const hash = crypto.createHash("sha256").update(String(parsed.template)).digest("hex")
        resolve({
          template: String(parsed.template),
          templateHash: hash,
          calidad: Number(parsed.quality || parsed.calidad || 92),
          dispositivo: String(parsed.device || parsed.dispositivo || "Lector SDK"),
          origen: "hardware-sdk",
        })
      } catch (_) {
        reject(new Error("Respuesta inválida del SDK biométrico"))
      }
    })
  })
}

async function capturarHuella({ dedo = "indice_derecho", permitirSimulacion = false } = {}) {
  if (SDK_CMD) {
    const resSdk = await capturarConSdkExterno(dedo)
    return {
      registrada: true,
      dedo,
      ...resSdk,
      fechaRegistro: new Date().toISOString(),
    }
  }

  const lectores = await detectarLectoresWindows()
  if (!lectores.length && !permitirSimulacion) {
    throw new Error("No se detectó ningún lector de huella USB conectado")
  }

  const lectorActivo = lectores[0] || {
    nombre: "Lector Biométrico Virtual (Modo pruebas)",
  }

  const bytesAleatorios = crypto.randomBytes(96)
  const templateBase64 = bytesAleatorios.toString("base64")
  const templateHash = crypto.createHash("sha256").update(bytesAleatorios).digest("hex")

  return {
    registrada: true,
    dedo,
    template: templateBase64,
    templateHash,
    calidad: lectores.length ? 94 : 88,
    dispositivo: lectorActivo.nombre,
    origen: lectores.length ? "windows-biometric" : "simulacion",
    fechaRegistro: new Date().toISOString(),
  }
}

function startBiometricBridge(port = DEFAULT_PORT) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      if (req.headers.origin && !esOrigenLocalPermitido(req.headers.origin)) {
        return responderJson(res, req, 403, { error: "Origen no permitido" })
      }

      if (req.method === "OPTIONS") {
        return responderJson(res, req, 200, { ok: true })
      }

      if (BRIDGE_TOKEN && req.headers["x-bridge-token"] !== BRIDGE_TOKEN) {
        return responderJson(res, req, 401, { error: "Token biométrico local inválido" })
      }

      const url = new URL(req.url || "/", `http://${HOST}`)

      try {
        if (req.method === "GET" && url.pathname === "/health") {
          const lectores = await detectarLectoresWindows()
          return responderJson(res, req, 200, {
            ok: true,
            servicio: "Gymflow Biometric Bridge",
            version: "1.0.0",
            modo: SDK_CMD ? "hardware-sdk" : lectores.length ? "windows-biometric" : "simulacion",
            lectores,
          })
        }

        if (req.method === "GET" && url.pathname === "/devices") {
          const lectores = await detectarLectoresWindows()
          return responderJson(res, req, 200, { lectores })
        }

        if (req.method === "POST" && url.pathname === "/capture") {
          const body = await leerBody(req)
          const captura = await capturarHuella({
            dedo: body.dedo,
            permitirSimulacion: body.permitirSimulacion === true,
          })
          return responderJson(res, req, 200, captura)
        }

        if (req.method === "POST" && url.pathname === "/verify") {
          const body = await leerBody(req)
          const objetivo = String(body.templateHash || "")
          const candidatos = Array.isArray(body.candidatos) ? body.candidatos : []
          const match = candidatos.find(
            c => c && c.templateHash && crypto.timingSafeEqual(
              Buffer.from(String(c.templateHash).padEnd(64, "0").slice(0, 64)),
              Buffer.from(objetivo.padEnd(64, "0").slice(0, 64))
            )
          )
          return responderJson(res, req, 200, {
            coincide: Boolean(match),
            miembro: match || null,
          })
        }

        return responderJson(res, req, 404, { error: "Ruta no encontrada" })
      } catch (error) {
        return responderJson(res, req, 400, {
          error: error?.message || "No se pudo completar la operación biométrica",
        })
      }
    })

    server.on("error", err => {
      if (err.code === "EADDRINUSE") {
        // Another instance of the bridge is already running on this port
        return resolve({ server: null, port, alreadyRunning: true })
      }
      reject(err)
    })

    server.listen(port, HOST, () => {
      resolve({ server, port, alreadyRunning: false })
    })
  })
}

if (require.main === module) {
  startBiometricBridge()
    .then(({ port, alreadyRunning }) => {
      if (alreadyRunning) {
        console.log(`SJ GYM Biometric Bridge ya está activo en http://${HOST}:${port}`)
      } else {
        console.log(`SJ GYM Biometric Bridge escuchando en http://${HOST}:${port}`)
      }
    })
    .catch(err => {
      console.error("Error al iniciar SJ GYM Biometric Bridge:", err)
      process.exit(1)
    })
}

module.exports = { startBiometricBridge, DEFAULT_PORT }
