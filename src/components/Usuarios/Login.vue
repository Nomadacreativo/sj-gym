<template>
  <div class="login-canvas">
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="orb orb-3"></div>

    <v-container fluid fill-height class="position-relative">
      <v-row align="center" justify="center" class="ma-0">
        <v-col cols="12" sm="8" md="5" lg="4" xl="3">
          <v-card class="login-glass-card pa-6 pa-sm-8">
            <div class="text-center mb-5">
              <div class="login-logo-wrap mx-auto mb-4">
                <img src="@/assets/logo.png" alt="Logo" class="login-logo" />
              </div>
              <div class="section-eyebrow">SJ GYM</div>
              <h1 class="login-heading white--text">
                {{ esRegistro ? "Crear cuenta" : "Iniciar sesión" }}
              </h1>
              <p class="text-body-2 grey--text mt-1 mb-0">
                {{
                  esRegistro
                    ? "Regístrate con tu correo electrónico o con Google"
                    : "Accede al panel de control de tu gimnasio"
                }}
              </p>
            </div>

            <!-- Selector de modo Iniciar sesión / Registrarse -->
            <div class="auth-mode-toggle d-flex pa-1 mb-5">
              <button
                type="button"
                class="auth-mode-btn flex-grow-1"
                :class="{ 'auth-mode-btn--active': !esRegistro }"
                @click="cambiarModo(false)"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                class="auth-mode-btn flex-grow-1"
                :class="{ 'auth-mode-btn--active': esRegistro }"
                @click="cambiarModo(true)"
              >
                Registrarse
              </button>
            </div>

            <v-alert
              v-if="modoDemo && !esRegistro"
              dense
              text
              color="primary"
              class="demo-alert mb-5"
            >
              <div class="d-flex align-center justify-space-between flex-wrap">
                <span class="text-caption">
                  Demo: <strong>admin</strong> / <strong>admin1234567</strong>
                </span>
                <v-btn
                  x-small
                  text
                  color="primary"
                  class="px-2"
                  @click="rellenarDemo"
                >
                  Usar datos
                </v-btn>
              </div>
            </v-alert>

            <v-form @submit.prevent="enviarFormulario">
              <v-text-field
                v-if="!esRegistro"
                v-model="usuario"
                outlined
                dense
                label="Correo electrónico o usuario"
                name="login"
                type="text"
                autocomplete="username"
                prepend-inner-icon="mdi-email-outline"
                color="primary"
                class="mb-1"
              />

              <v-text-field
                v-if="esRegistro"
                v-model="email"
                outlined
                dense
                label="Correo electrónico"
                name="email"
                type="email"
                autocomplete="email"
                prepend-inner-icon="mdi-email-outline"
                color="primary"
                class="mb-1"
              />

              <v-text-field
                v-if="esRegistro"
                v-model="nombre"
                outlined
                dense
                label="Nombre completo"
                type="text"
                autocomplete="name"
                prepend-inner-icon="mdi-account-outline"
                color="primary"
                class="mb-1"
              />

              <v-text-field
                v-if="esRegistro"
                v-model="telefono"
                outlined
                dense
                label="Teléfono (opcional)"
                type="tel"
                autocomplete="tel"
                prepend-inner-icon="mdi-phone-outline"
                color="primary"
                class="mb-1"
              />

              <v-text-field
                id="password"
                v-model="password"
                outlined
                dense
                name="password"
                label="Contraseña"
                :type="verPassword ? 'text' : 'password'"
                prepend-inner-icon="mdi-lock-outline"
                :append-icon="verPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                @click:append="verPassword = !verPassword"
                color="primary"
                :hint="esRegistro ? 'Usa al menos 12 caracteres' : ''"
                :autocomplete="esRegistro ? 'new-password' : 'current-password'"
                class="mb-1"
              />

              <v-text-field
                v-if="esRegistro"
                v-model="confirmarPassword"
                outlined
                dense
                label="Confirmar contraseña"
                :type="verPassword ? 'text' : 'password'"
                prepend-inner-icon="mdi-lock-check-outline"
                autocomplete="new-password"
                color="primary"
                class="mb-1"
              />

              <v-btn
                type="submit"
                block
                large
                color="primary"
                :loading="cargando"
                :disabled="cargandoGoogle"
                class="mt-3 py-6"
              >
                <v-icon left>
                  {{ esRegistro ? "mdi-account-plus-outline" : "mdi-login" }}
                </v-icon>
                {{ esRegistro ? "Crear cuenta con correo" : "Ingresar al panel" }}
              </v-btn>
            </v-form>

            <!-- Separador -->
            <div class="auth-divider d-flex align-center my-5">
              <v-divider></v-divider>
              <span class="px-3 text-caption grey--text text-no-wrap">
                {{ esRegistro ? "o regístrate con" : "o continúa con" }}
              </span>
              <v-divider></v-divider>
            </div>

            <!-- Botón Google Glassmorphism -->
            <v-btn
              block
              large
              outlined
              :loading="cargandoGoogle"
              :disabled="cargando"
              class="google-glass-btn py-6"
              @click="accederConGoogle"
            >
              <svg class="google-icon mr-3" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12S6.6 21.7 12 21.7c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.2H12z"/>
              </svg>
              <span>{{ esRegistro ? "Registrarse con Google" : "Continuar con Google" }}</span>
            </v-btn>

            <div class="text-center mt-5 text-caption grey--text">
              <template v-if="!esRegistro">
                ¿No tienes cuenta?
                <a class="auth-switch-link" @click.prevent="cambiarModo(true)">Regístrate aquí</a>
              </template>
              <template v-else>
                ¿Ya tienes una cuenta?
                <a class="auth-switch-link" @click.prevent="cambiarModo(false)">Inicia sesión</a>
              </template>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <v-snackbar
        v-model="mostrarMensaje"
        :timeout="3500"
        :color="mensaje.color"
        top
      >
        {{ mensaje.texto }}
      </v-snackbar>
    </v-container>
  </div>
</template>

<script>
import HttpService from "../../Servicios/HttpService"

export default {
  name: "Login",

  data: () => ({
    usuario: "",
    email: "",
    password: "",
    confirmarPassword: "",
    nombre: "",
    telefono: "",
    verPassword: false,
    configuracionInicial: false,
    modoRegistro: false,
    modoDemo: import.meta.env.VITE_DEMO_MODE === "true",
    cargando: false,
    cargandoGoogle: false,
    mensaje: {
      texto: "",
      color: "",
    },
    mostrarMensaje: false,
  }),

  computed: {
    esRegistro() {
      return this.modoRegistro
    },
  },

  mounted() {
    HttpService.obtenerConDatos({ metodo: "estado_sesion" }, "usuarios.php")
      .then(estado => {
        this.configuracionInicial = Boolean(estado.configuracionInicial)
        if (this.configuracionInicial) {
          this.modoRegistro = true
        }
      })
      .catch(() => {})
  },

  methods: {
    mostrarAviso(texto, color = "warning") {
      this.mostrarMensaje = true
      this.mensaje = { texto, color }
    },

    cambiarModo(registro) {
      this.modoRegistro = registro
      this.password = ""
      this.confirmarPassword = ""
    },

    rellenarDemo() {
      this.usuario = "admin"
      this.password = "admin1234567"
    },

    async enviarFormulario() {
      if (this.cargando || this.cargandoGoogle) return

      if (this.esRegistro) {
        const correo = String(this.email || "").trim()
        if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
          this.mostrarAviso("Ingresa un correo electrónico válido")
          return
        }
        if (!String(this.nombre || "").trim()) {
          this.mostrarAviso("Debes colocar tu nombre completo")
          return
        }
        if (!this.password || this.password.length < 12) {
          this.mostrarAviso("La contraseña debe tener al menos 12 caracteres")
          return
        }
        if (this.password !== this.confirmarPassword) {
          this.mostrarAviso("Las contraseñas no coinciden")
          return
        }

        const payload = {
          metodo: this.configuracionInicial ? "configurar_inicial" : "registro_email",
          usuario: {
            email: correo,
            usuario: correo.split("@")[0],
            nombre: String(this.nombre).trim(),
            telefono: String(this.telefono || "").trim(),
            password: this.password,
          },
        }

        this.cargando = true
        try {
          const resultado = await HttpService.obtenerConDatos(payload, "usuarios.php")
          this.$emit("logeado", resultado)
        } catch (error) {
          this.mostrarAviso(error.message, "error")
        } finally {
          this.cargando = false
        }
        return
      }

      if (!String(this.usuario || "").trim()) {
        this.mostrarAviso("Debes colocar tu correo electrónico o usuario")
        return
      }
      if (!this.password) {
        this.mostrarAviso("Debes colocar la contraseña")
        return
      }

      const payload = {
        metodo: "login",
        usuario: {
          usuario: String(this.usuario).trim(),
          password: this.password,
        },
      }

      this.cargando = true
      try {
        const resultado = await HttpService.obtenerConDatos(payload, "usuarios.php")
        this.$emit("logeado", resultado)
      } catch (error) {
        this.mostrarAviso(error.message, "error")
      } finally {
        this.cargando = false
      }
    },

    async accederConGoogle() {
      if (this.cargando || this.cargandoGoogle) return
      this.cargandoGoogle = true
      try {
        const resultado = await HttpService.obtenerConDatos(
          { metodo: "login_google" },
          "usuarios.php"
        )
        this.$emit("logeado", resultado)
      } catch (error) {
        this.mostrarAviso(error.message, "error")
      } finally {
        this.cargandoGoogle = false
      }
    },
  },
}
</script>

<style scoped>
.login-canvas {
  position: relative;
  min-height: 100vh;
  width: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.orb {
  position: fixed;
  border-radius: 50%;
  filter: blur(80px);
  pointer-events: none;
  z-index: 0;
}

.orb-1 {
  width: 420px;
  height: 420px;
  background: rgba(84, 9, 189, 0.72);
  top: -120px;
  left: -100px;
}

.orb-2 {
  width: 320px;
  height: 320px;
  background: rgba(204, 255, 0, 0.22);
  bottom: -80px;
  right: -60px;
}

.orb-3 {
  width: 260px;
  height: 260px;
  background: rgba(158, 107, 255, 0.35);
  top: 40%;
  right: 18%;
}

.position-relative {
  position: relative;
  z-index: 1;
}

.login-glass-card {
  border-radius: 28px !important;
  border: 1px solid rgba(255, 255, 255, 0.18) !important;
}

.login-logo-wrap {
  width: 72px;
  height: 72px;
  border-radius: 22px;
  padding: 4px;
  background: rgba(204, 255, 0, 0.16);
  border: 1px solid rgba(204, 255, 0, 0.4);
  box-shadow: 0 12px 30px rgba(204, 255, 0, 0.25);
}

.login-logo {
  width: 100%;
  height: 100%;
  border-radius: 18px;
  object-fit: cover;
  display: block;
}

.login-heading {
  font-family: "Audiowide", sans-serif;
  font-size: 1.5rem;
  line-height: 1.2;
}

.auth-mode-toggle {
  background: rgba(18, 1, 46, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 9999px;
}

.auth-mode-btn {
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.72);
  font-family: "Lexend", sans-serif;
  font-size: 0.85rem;
  font-weight: 600;
  padding: 9px 14px;
  border-radius: 9999px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.auth-mode-btn--active {
  background: linear-gradient(135deg, #D6FF33 0%, #CCFF00 100%);
  color: #1A1A1A;
  box-shadow: 0 6px 18px rgba(204, 255, 0, 0.28);
}

.google-glass-btn {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #FFFFFF !important;
  border: 1px solid rgba(255, 255, 255, 0.22) !important;
}

.google-glass-btn:hover {
  background: rgba(255, 255, 255, 0.16) !important;
  border-color: rgba(204, 255, 0, 0.5) !important;
}

.auth-switch-link {
  color: #CCFF00;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
}

.auth-switch-link:hover {
  text-decoration: underline;
}

.demo-alert {
  border-radius: 16px !important;
  border: 1px solid rgba(204, 255, 0, 0.32) !important;
}
</style>
