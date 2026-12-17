const { app, BrowserWindow, shell, session } = require("electron")
const http = require("node:http")
const fs = require("node:fs")
const path = require("node:path")
const { startBiometricBridge, DEFAULT_PORT: BIOMETRIC_PORT } = require("../biometric-bridge/agent.cjs")

const DIST_DIR = path.resolve(__dirname, "..", "dist")
const ICON_PATH = path.resolve(__dirname, "..", "src", "assets", "logo.png")

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
}

let mainWindow = null
let localServer = null
let biometricServer = null

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1")
      let relPath = decodeURIComponent(reqUrl.pathname)
      if (relPath === "/") relPath = "/index.html"

      const safePath = path.resolve(DIST_DIR, "." + relPath)
      const isInsideDist = safePath === DIST_DIR || safePath.startsWith(DIST_DIR + path.sep)
      const targetFile = isInsideDist && fs.existsSync(safePath) && fs.statSync(safePath).isFile()
        ? safePath
        : path.join(DIST_DIR, "index.html")

      const ext = path.extname(targetFile).toLowerCase()
      const headers = {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      }
      if (ext === ".html") {
        headers["Content-Security-Policy"] = [
          "default-src 'self'",
          "script-src 'self' https://apis.google.com https://www.gstatic.com https://gymflow-ba828.firebaseapp.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "img-src 'self' data: blob: https:",
          "frame-src 'self' https://gymflow-ba828.firebaseapp.com https://accounts.google.com",
          `connect-src 'self' http://127.0.0.1:${BIOMETRIC_PORT} https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://*.vercel.app https://firebasestorage.googleapis.com wss://*.firebaseio.com`,
          "object-src 'none'",
          "base-uri 'self'",
          "frame-ancestors 'none'",
        ].join("; ")
      }
      res.writeHead(200, headers)
      fs.createReadStream(targetFile).pipe(res)
    })

    server.on("error", reject)
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address()
      resolve({ server, url: `http://127.0.0.1:${port}/`, origin: `http://127.0.0.1:${port}` })
    })
  })
}

async function createWindow() {
  const { server, url, origin } = await startStaticServer()
  localServer = server

  try {
    const bridge = await startBiometricBridge(BIOMETRIC_PORT)
    biometricServer = bridge.server
  } catch (err) {
    console.error("No se pudo iniciar el puente biométrico:", err)
  }

  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false)
  })

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: "Gymflow — Administración",
    backgroundColor: "#130030",
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  })

  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!targetUrl.startsWith(origin)) {
      event.preventDefault()
    }
  })

  const TRUSTED_AUTH_ORIGINS = [
    "https://gymflow-ba828.firebaseapp.com",
    "https://accounts.google.com",
    "https://apis.google.com",
  ]

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (TRUSTED_AUTH_ORIGINS.some(prefix => targetUrl.startsWith(prefix))) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          width: 520,
          height: 680,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      }
    }
    if (targetUrl.startsWith("https://")) {
      shell.openExternal(targetUrl)
    }
    return { action: "deny" }
  })

  await mainWindow.loadURL(url)
  mainWindow.on("closed", () => {
    mainWindow = null
  })
}

const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(() => {
    createWindow().catch(err => {
      console.error("Error al iniciar Gymflow:", err)
      app.quit()
    })
  })

  app.on("window-all-closed", () => {
    if (localServer) {
      localServer.close()
      localServer = null
    }
    if (biometricServer) {
      biometricServer.close()
      biometricServer = null
    }
    if (process.platform !== "darwin") {
      app.quit()
    }
  })
}
