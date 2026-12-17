<template>
  <div>
    <div class="mb-5">
      <div class="section-eyebrow">Ajustes generales</div>
      <h1 class="section-title">Configuración del sistema</h1>
    </div>

    <form-configuracion
      :ajustes="datosAjustes"
      @registrar="onRegistrar"
      v-if="datosAjustes"
    />

    <!-- Sección conectada de Tipos y Precios de Membresías -->
    <v-card class="pa-5 mt-6">
      <div class="d-flex flex-wrap align-center justify-space-between mb-4">
        <div>
          <div class="section-eyebrow">Sincronizado con Membresías</div>
          <h2 class="section-title" style="font-size: 1.25rem;">
            Tipos y precios de membresías
          </h2>
          <p class="text-caption grey--text mb-0">
            Los cambios aquí se reflejan automáticamente en la pestaña de Membresías y en el registro de pagos.
          </p>
        </div>
        <v-btn outlined small to="/membresias" class="mt-2 mt-sm-0">
          <v-icon left small>mdi-card-account-details-outline</v-icon>
          Ir a Membresías
        </v-btn>
      </div>

      <!-- Formulario rápido para agregar nuevo tipo/precio -->
      <v-form ref="formNuevaMembresia" v-model="formMembresiaValido" class="mb-4">
        <v-row align="center">
          <v-col cols="12" sm="4">
            <v-text-field
              v-model="nuevaMembresia.nombre"
              outlined
              dense
              hide-details="auto"
              label="Tipo de membresía"
              placeholder="Ej. Mensual VIP"
              :rules="[v => !!String(v || '').trim() || 'Requerido']"
            ></v-text-field>
          </v-col>
          <v-col cols="6" sm="3">
            <v-text-field
              v-model="nuevaMembresia.duracion"
              outlined
              dense
              hide-details="auto"
              type="number"
              min="1"
              label="Duración (días)"
              :rules="[v => (v !== '' && Number(v) > 0) || 'Mayor a 0']"
            ></v-text-field>
          </v-col>
          <v-col cols="6" sm="3">
            <v-text-field
              v-model="nuevaMembresia.precio"
              outlined
              dense
              hide-details="auto"
              type="number"
              min="0"
              prefix="$"
              label="Precio"
              :rules="[v => (v !== '' && Number(v) >= 0) || '0 o mayor']"
            ></v-text-field>
          </v-col>
          <v-col cols="12" sm="2">
            <v-btn
              block
              color="primary"
              :disabled="!formMembresiaValido || guardandoMembresias"
              :loading="guardandoMembresias"
              @click="agregarMembresia"
            >
              <v-icon left small>mdi-plus</v-icon>
              Agregar
            </v-btn>
          </v-col>
        </v-row>
      </v-form>

      <v-divider class="my-4"></v-divider>

      <!-- Lista editable de tipos y precios existentes -->
      <div v-if="membresias.length === 0" class="text-center py-6 grey--text">
        Aún no hay tipos de membresía configurados. Agrega el primero arriba.
      </div>

      <v-row
        v-for="item in membresias"
        :key="item.id"
        align="center"
        class="membresia-config-row mx-0 mb-3 pa-3"
      >
        <v-col cols="12" sm="4" class="py-1">
          <v-text-field
            v-model="item.nombre"
            outlined
            dense
            hide-details
            label="Tipo de membresía"
          ></v-text-field>
        </v-col>
        <v-col cols="6" sm="2" class="py-1">
          <v-text-field
            v-model="item.duracion"
            outlined
            dense
            hide-details
            type="number"
            min="1"
            label="Días"
          ></v-text-field>
        </v-col>
        <v-col cols="6" sm="3" class="py-1">
          <v-text-field
            v-model="item.precio"
            outlined
            dense
            hide-details
            type="number"
            min="0"
            prefix="$"
            label="Precio"
          ></v-text-field>
        </v-col>
        <v-col cols="12" sm="3" class="py-1 d-flex justify-end">
          <v-btn
            small
            color="primary"
            class="mr-2"
            :loading="guardandoId === item.id"
            @click="actualizarMembresia(item)"
          >
            <v-icon left x-small>mdi-content-save-outline</v-icon>
            Guardar
          </v-btn>
          <v-btn
            icon
            small
            color="error"
            aria-label="Eliminar membresía"
            :disabled="guardandoId === item.id"
            @click="eliminarMembresia(item)"
          >
            <v-icon small>mdi-delete-outline</v-icon>
          </v-btn>
        </v-col>
      </v-row>
    </v-card>

    <v-overlay :value="cargando" opacity="0.55" color="#130030">
      <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
    </v-overlay>
    <v-snackbar
      v-model="mostrarMensaje"
      :timeout="3000"
      :color="mensaje.color"
      top
    >
      {{ mensaje.texto }}
    </v-snackbar>
  </div>
</template>

<script>
import FormConfiguracion from "./FormConfiguracion.vue"
import HttpService from "../../Servicios/HttpService"

export default {
  name: "ConfiguracionComponent",
  components: { FormConfiguracion },

  data: () => ({
    datosAjustes: null,
    cargando: false,
    mostrarMensaje: false,
    mensaje: {
      texto: "",
      color: "",
    },
    membresias: [],
    formMembresiaValido: false,
    guardandoMembresias: false,
    guardandoId: null,
    nuevaMembresia: {
      nombre: "",
      duracion: 30,
      precio: "",
    },
  }),

  mounted() {
    this.obtenerAjustes()
    this.obtenerMembresias()
  },

  methods: {
    notificar(texto, color = "success") {
      this.mostrarMensaje = true
      this.mensaje = { texto, color }
    },

    onRegistrar(ajustes) {
      this.cargando = true
      const logoActual = typeof ajustes.logo === "string" ? ajustes.logo : ""
      const imagenCambia = logoActual.includes("data:image")
      const payloadAjustes = { ...ajustes }
      if (!imagenCambia && logoActual.includes("api/")) {
        payloadAjustes.logo = logoActual.split("api/")[1]
      } else {
        payloadAjustes.logo = logoActual
      }
      payloadAjustes.logoCambia = imagenCambia
      HttpService.registrar(
        {
          metodo: "registrar",
          ajustes: payloadAjustes,
        },
        "ajustes.php"
      )
        .then(resultado => {
          if (resultado) {
            localStorage.setItem("nombreGimnasio", payloadAjustes.nombre || "SJ GYM")
            localStorage.setItem("logoGimnasio", payloadAjustes.logo || "")
            localStorage.setItem("telefonoGimnasio", payloadAjustes.telefono || "")
            localStorage.setItem("direccionGimnasio", payloadAjustes.direccion || "")
            window.dispatchEvent(new CustomEvent("ajustes-actualizados", { detail: payloadAjustes }))
            this.notificar("Información general actualizada")
            this.obtenerAjustes()
          }
        })
        .catch(() => {})
        .finally(() => {
          this.cargando = false
        })
    },

    obtenerAjustes() {
      this.cargando = true
      HttpService.obtenerConDatos({ metodo: "obtener" }, "ajustes.php")
        .then(resultado => {
          this.datosAjustes = resultado
        })
        .catch(() => {})
        .finally(() => {
          this.cargando = false
        })
    },

    obtenerMembresias() {
      HttpService.obtenerConDatos({ metodo: "get" }, "membresias.php")
        .then(respuesta => {
          this.membresias = Array.isArray(respuesta)
            ? respuesta.map(m => ({ ...m }))
            : []
        })
        .catch(() => {})
    },

    agregarMembresia() {
      if (!this.$refs.formNuevaMembresia.validate()) return
      this.guardandoMembresias = true
      HttpService.registrar(
        {
          metodo: "post",
          membresia: {
            nombre: String(this.nuevaMembresia.nombre).trim(),
            duracion: Number(this.nuevaMembresia.duracion),
            precio: Number(this.nuevaMembresia.precio),
          },
        },
        "membresias.php"
      )
        .then(respuesta => {
          if (respuesta) {
            this.nuevaMembresia = { nombre: "", duracion: 30, precio: "" }
            this.$refs.formNuevaMembresia.resetValidation()
            this.notificar("Tipo de membresía agregado y sincronizado")
            this.obtenerMembresias()
          }
        })
        .catch(() => {})
        .finally(() => {
          this.guardandoMembresias = false
        })
    },

    actualizarMembresia(item) {
      if (!String(item.nombre || "").trim() || Number(item.duracion) <= 0 || Number(item.precio) < 0) {
        this.notificar("Verifica nombre, duración (>0) y precio (>=0)", "warning")
        return
      }
      this.guardandoId = item.id
      HttpService.registrar(
        {
          metodo: "put",
          membresia: {
            id: item.id,
            nombre: String(item.nombre).trim(),
            duracion: Number(item.duracion),
            precio: Number(item.precio),
          },
        },
        "membresias.php"
      )
        .then(respuesta => {
          if (respuesta) {
            this.notificar("Membresía actualizada en la app")
            this.obtenerMembresias()
          }
        })
        .catch(() => {})
        .finally(() => {
          this.guardandoId = null
        })
    },

    eliminarMembresia(item) {
      this.guardandoId = item.id
      HttpService.eliminar("membresias.php", {
        metodo: "delete",
        id: item.id,
      })
        .then(eliminado => {
          if (eliminado) {
            this.notificar("Tipo de membresía eliminado")
            this.obtenerMembresias()
          }
        })
        .catch(() => {})
        .finally(() => {
          this.guardandoId = null
        })
    },
  },
}
</script>

<style scoped>
.membresia-config-row {
  background: rgba(24, 2, 58, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
}
</style>
