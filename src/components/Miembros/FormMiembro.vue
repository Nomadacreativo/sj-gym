<template>
  <div>
    <v-stepper v-model="e6" vertical>
      <v-stepper-step :complete="e6 > 1" step="1">
        Datos del miembro
        <small>Información personal, médica y contacto de emergencia</small>
      </v-stepper-step>

      <v-stepper-content step="1">
        <v-form ref="formDatos" v-model="formDatosPersonales">
          <v-card class="mb-6 pa-4">
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  label="Nombre completo"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosPersonales.nombre"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  label="Teléfono"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosPersonales.telefono"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="8">
                <v-text-field
                  label="Dirección"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosPersonales.direccion"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="4">
                <v-text-field
                  label="Edad"
                  type="number"
                  min="1"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosPersonales.edad"
                ></v-text-field>
              </v-col>
            </v-row>

            <v-divider class="my-3"></v-divider>

            <v-row>
              <v-col cols="12" md="6">
                <v-switch
                  v-model="datosContacto.sufreEnfermedad"
                  label="¿Sufre alguna enfermedad crónica?"
                  color="primary"
                  class="mt-0"
                ></v-switch>
                <v-text-field
                  v-if="datosContacto.sufreEnfermedad"
                  label="Escribe las enfermedades"
                  outlined
                  dense
                  v-model="datosContacto.enfermedad"
                ></v-text-field>
              </v-col>

              <v-col cols="12" md="6">
                <v-switch
                  v-model="datosContacto.tieneSeguro"
                  label="¿Tiene seguro médico?"
                  color="primary"
                  class="mt-0"
                ></v-switch>
                <v-text-field
                  v-if="datosContacto.tieneSeguro"
                  label="Institución de seguro"
                  outlined
                  dense
                  v-model="datosContacto.institucion"
                ></v-text-field>
              </v-col>
            </v-row>

            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  label="Contacto de emergencia (nombre)"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosContacto.nombreContacto"
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  label="Teléfono de emergencia"
                  outlined
                  dense
                  :rules="reglasForm"
                  v-model="datosContacto.telefonoContacto"
                ></v-text-field>
              </v-col>
            </v-row>
          </v-card>

          <v-btn
            color="primary"
            @click="continuarAFoto"
            :disabled="!formDatosPersonales"
            class="mr-2"
          >
            Continuar
          </v-btn>
          <v-btn text to="/miembros">Cancelar</v-btn>
        </v-form>
      </v-stepper-content>

      <v-stepper-step :complete="e6 > 2" step="2">
        Foto y Huella digital
        <small>Escoge una foto y registra la huella biométrica del miembro (opcional)</small>
      </v-stepper-step>

      <v-stepper-content step="2">
        <v-row>
          <!-- Columna Foto -->
          <v-col cols="12" md="6">
            <v-card class="pa-4 fill-height">
              <div class="section-eyebrow">Identificación visual</div>
              <h3 class="mb-3" style="font-size: 1.05rem;">Foto del miembro</h3>
              <v-file-input
                :rules="reglaImagen"
                accept="image/png, image/jpeg, image/bmp"
                placeholder="Selecciona una imagen"
                prepend-icon="mdi-camera"
                label="Foto"
                outlined
                dense
                v-model="imagen"
                type="file"
                @change="onSeleccionarImagen"
              ></v-file-input>
              <div class="d-flex flex-column justify-space-between align-center my-3">
                <img
                  v-if="imagenUrl"
                  :src="imagenUrl"
                  alt="Foto del miembro"
                  width="240"
                  style="border-radius: 16px; object-fit: cover;"
                />
                <div v-else class="text-caption grey--text py-6">
                  Sin foto seleccionada
                </div>
              </div>
            </v-card>
          </v-col>

          <!-- Columna Huella Digital -->
          <v-col cols="12" md="6">
            <v-card class="pa-4 fill-height">
              <div class="d-flex align-center justify-space-between flex-wrap mb-2">
                <div>
                  <div class="section-eyebrow">Biometría</div>
                  <h3 style="font-size: 1.05rem;">Registro de huella digital</h3>
                </div>
                <v-chip
                  small
                  :color="estadoAgente.conectado ? 'success' : 'error'"
                  class="mt-1"
                >
                  <v-icon left x-small>
                    {{ estadoAgente.conectado ? "mdi-usb" : "mdi-usb-off" }}
                  </v-icon>
                  {{ estadoAgente.conectado ? "Agente conectado" : "Agente desconectado" }}
                </v-chip>
              </div>

              <div class="text-caption grey--text mb-3 d-flex align-center justify-space-between flex-wrap">
                <span>
                  <template v-if="estadoAgente.conectado && estadoAgente.lectores.length">
                    Lector: <strong class="white--text">{{ estadoAgente.lectores[0].nombre }}</strong>
                  </template>
                  <template v-else-if="estadoAgente.conectado">
                    Agente listo en modo puente local (sin lector USB físico detectado)
                  </template>
                  <template v-else>
                    Inicia el puente biométrico (<code>npm run bridge</code>) o abre la app de escritorio.
                  </template>
                </span>
                <v-btn
                  x-small
                  text
                  color="primary"
                  :loading="verificandoAgente"
                  @click="verificarAgente"
                >
                  Reconectar
                </v-btn>
              </div>

              <v-select
                v-model="dedoSeleccionado"
                :items="dedosDisponibles"
                item-text="label"
                item-value="value"
                label="Dedo a registrar"
                outlined
                dense
                hide-details
                class="mb-4"
              ></v-select>

              <!-- Pad visual de escaneo -->
              <div
                class="fingerprint-pad pa-4 text-center mb-4"
                :class="{
                  'fingerprint-pad--scanning': capturandoHuella,
                  'fingerprint-pad--captured': huellaDigital && huellaDigital.registrada,
                }"
              >
                <v-icon
                  size="64"
                  :color="huellaDigital && huellaDigital.registrada ? '#CCFF00' : capturandoHuella ? '#CCFF00' : 'rgba(255,255,255,0.45)'"
                >
                  {{ huellaDigital && huellaDigital.registrada ? "mdi-fingerprint" : "mdi-fingerprint" }}
                </v-icon>

                <div class="mt-2 font-weight-semibold white--text">
                  <template v-if="capturandoHuella">
                    Coloca el dedo en el lector biométrico...
                  </template>
                  <template v-else-if="huellaDigital && huellaDigital.registrada">
                    Huella capturada correctamente
                  </template>
                  <template v-else>
                    Listo para capturar huella digital
                  </template>
                </div>

                <div
                  v-if="huellaDigital && huellaDigital.registrada"
                  class="text-caption grey--text mt-1"
                >
                  Calidad: <strong class="primary--text">{{ huellaDigital.calidad }}%</strong> ·
                  {{ huellaDigital.dispositivo }} ·
                  ID: <code>{{ String(huellaDigital.templateHash || '').slice(0, 10) }}</code>
                </div>
              </div>

              <v-alert
                v-if="errorHuella"
                dense
                text
                type="error"
                class="mb-3 text-caption"
              >
                {{ errorHuella }}
              </v-alert>

              <div class="d-flex flex-wrap align-center justify-center">
                <v-btn
                  color="primary"
                  small
                  class="mr-2 mb-2 px-4"
                  :loading="capturandoHuella"
                  :disabled="!estadoAgente.conectado || capturandoHuella"
                  @click="capturarDesdeAgente"
                >
                  <v-icon left small>mdi-fingerprint</v-icon>
                  {{ huellaDigital && huellaDigital.registrada ? "Recapturar huella" : "Capturar huella" }}
                </v-btn>

                <v-btn
                  v-if="soportaWindowsHello"
                  outlined
                  small
                  class="mr-2 mb-2 px-3"
                  :disabled="capturandoHuella"
                  @click="capturarWindowsHello"
                >
                  <v-icon left small>mdi-shield-key-outline</v-icon>
                  Windows Hello
                </v-btn>

                <v-btn
                  v-if="huellaDigital && huellaDigital.registrada"
                  text
                  small
                  color="error"
                  class="mb-2"
                  @click="eliminarHuella"
                >
                  Quitar huella
                </v-btn>
              </div>
            </v-card>
          </v-col>
        </v-row>

        <div class="d-flex justify-center mt-6">
          <v-btn color="primary" large @click="registrar" class="mr-3 px-8">
            <v-icon left>mdi-check-circle-outline</v-icon>
            Registrar miembro
          </v-btn>
          <v-btn text large @click="e6 = 1">Regresar</v-btn>
        </div>
      </v-stepper-content>
    </v-stepper>
  </div>
</template>

<script>
import Utiles from "../../Servicios/Utiles"
import BiometricService from "../../Servicios/BiometricService"

export default {
  name: "FormMiembro",
  props: ["miembro"],

  data: () => ({
    formDatosPersonales: false,
    reglasForm: [(value) => !!String(value || "").trim() || "Debes colocar este campo."],
    reglaImagen: [
      (value) =>
        !value || value.size < 5000000 || "La foto debe pesar menos de 5 MB!",
    ],
    e6: 1,
    imagen: null,
    imagenUrl: null,
    datosPersonales: {
      nombre: "",
      telefono: "",
      direccion: "",
      edad: 18,
    },
    datosContacto: {
      sufreEnfermedad: false,
      tieneSeguro: false,
      enfermedad: "",
      institucion: "",
      nombreContacto: "",
      telefonoContacto: "",
    },
    // Estado biométrico
    verificandoAgente: false,
    capturandoHuella: false,
    soportaWindowsHello: false,
    errorHuella: "",
    dedoSeleccionado: "indice_derecho",
    dedosDisponibles: [
      { label: "Índice derecho", value: "indice_derecho" },
      { label: "Índice izquierdo", value: "indice_izquierdo" },
      { label: "Pulgar derecho", value: "pulgar_derecho" },
      { label: "Pulgar izquierdo", value: "pulgar_izquierdo" },
      { label: "Medio derecho", value: "medio_derecho" },
    ],
    estadoAgente: {
      conectado: false,
      modo: "desconectado",
      lectores: [],
    },
    huellaDigital: null,
  }),

  mounted() {
    this.formDatosPersonales = false
    this.verificarAgente()
    BiometricService.soportaWebAuthnPlataforma().then(ok => {
      this.soportaWindowsHello = ok
    })
  },

  methods: {
    async verificarAgente() {
      this.verificandoAgente = true
      this.errorHuella = ""
      try {
        this.estadoAgente = await BiometricService.obtenerEstado()
      } finally {
        this.verificandoAgente = false
      }
    },

    async capturarDesdeAgente() {
      this.capturandoHuella = true
      this.errorHuella = ""
      try {
        this.huellaDigital = await BiometricService.capturarHuella({
          dedo: this.dedoSeleccionado,
          permitirSimulacion: true,
        })
      } catch (error) {
        this.errorHuella = error.message || "No se pudo capturar la huella"
      } finally {
        this.capturandoHuella = false
      }
    },

    async capturarWindowsHello() {
      this.capturandoHuella = true
      this.errorHuella = ""
      try {
        this.huellaDigital = await BiometricService.capturarConWindowsHello({
          nombreMiembro: this.datosPersonales.nombre || "Miembro SJ GYM",
          dedo: this.dedoSeleccionado,
        })
      } catch (error) {
        this.errorHuella = error.message || "No se pudo capturar con Windows Hello"
      } finally {
        this.capturandoHuella = false
      }
    },

    eliminarHuella() {
      this.huellaDigital = null
      this.errorHuella = ""
    },

    continuarAFoto() {
      if (this.$refs.formDatos && !this.$refs.formDatos.validate()) return
      this.e6 = 2
      if (!this.estadoAgente.conectado) {
        this.verificarAgente()
      }
    },

    registrar() {
      const miembro = {
        ...this.datosPersonales,
        ...this.datosContacto,
        imagen: this.imagenUrl,
        huellaDigital: this.huellaDigital,
      }

      this.$emit("registrado", miembro)

      this.formDatosPersonales = false
      this.e6 = 1
      this.imagen = null
      this.imagenUrl = null
      this.huellaDigital = null
      this.errorHuella = ""
      this.datosPersonales = {
        nombre: "",
        telefono: "",
        direccion: "",
        edad: 18,
      }
      this.datosContacto = {
        sufreEnfermedad: false,
        tieneSeguro: false,
        enfermedad: "",
        institucion: "",
        nombreContacto: "",
        telefonoContacto: "",
      }
      if (this.$refs.formDatos) {
        this.$refs.formDatos.resetValidation()
      }
    },

    crearImagen(imagen) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const maxDim = 480
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
          const canvas = document.createElement("canvas")
          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)
          const ctx = canvas.getContext("2d")
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          this.imagenUrl = canvas.toDataURL("image/jpeg", 0.82)
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(imagen)
    },

    onSeleccionarImagen() {
      if (!this.imagen) {
        return
      }
      this.crearImagen(this.imagen)
    },
  },

  watch: {
    miembro: {
      deep: true,
      handler() {
        if (!this.miembro || !this.miembro.datosPersonales || !this.miembro.datosContacto) return
        this.datosPersonales = { ...this.miembro.datosPersonales }
        this.datosContacto = { ...this.miembro.datosContacto }
        this.imagenUrl = this.miembro.imagen ? Utiles.generarURL(this.miembro.imagen) : null
        this.huellaDigital = this.miembro.huellaDigital ? { ...this.miembro.huellaDigital } : null
        if (this.huellaDigital && this.huellaDigital.dedo) {
          this.dedoSeleccionado = this.huellaDigital.dedo
        }
      },
    },
  },
}
</script>

<style scoped>
.fingerprint-pad {
  background: rgba(18, 1, 46, 0.62);
  border: 1.5px dashed rgba(255, 255, 255, 0.22);
  border-radius: 20px;
  transition: all 0.25s ease;
}

.fingerprint-pad--scanning {
  border-color: #CCFF00;
  box-shadow: 0 0 24px rgba(204, 255, 0, 0.25);
  animation: pulseGlow 1.3s infinite ease-in-out;
}

.fingerprint-pad--captured {
  border-style: solid;
  border-color: rgba(204, 255, 0, 0.65);
  background: rgba(204, 255, 0, 0.08);
}

@keyframes pulseGlow {
  0%, 100% {
    box-shadow: 0 0 12px rgba(204, 255, 0, 0.2);
  }
  50% {
    box-shadow: 0 0 28px rgba(204, 255, 0, 0.5);
  }
}
</style>
