<template>
  <div id="app">
    <v-app>
      <login @logeado="onLog" v-if="!logeado" />
      <cambiar-password v-if="debeCambiarPassword"/>
      <div v-if="logeado && !debeCambiarPassword">
        <encabezado />
        <v-main>
          <v-container fluid class="pa-4 pa-md-6">
            <router-view/>
            <pie-component />
          </v-container>
        </v-main>
       
      </div>
        <v-snackbar
        v-model="mostrarMensaje"
        :timeout="3000"
        :color="mensaje.color"
        top
        >
            {{ mensaje.texto }}
        </v-snackbar>
    </v-app>


  </div>
</template>

<script>
import Encabezado from './components/Encabezado.vue'
import Login from './components/Usuarios/Login.vue'
import CambiarPassword from './components/Usuarios/CambiarPassword.vue'
import PieComponent from './components/Dialogos/PieComponent.vue'
import HttpService from './Servicios/HttpService'

export default {
  name: 'App',
  components: { Encabezado, Login, CambiarPassword, PieComponent },

  data:()=>({
    logeado: false,
    debeCambiarPassword: false,
    mostrarMensaje: false,
    mensaje: {
      texto: "",
      color:""
    }
  }),

  created() {
    this.onApiError = event => {
      this.mostrarMensaje = true
      this.mensaje = { texto: event.detail, color: "error" }
    }
    this.onAuthExpired = () => {
      this.logeado = false
      this.debeCambiarPassword = false
      localStorage.removeItem("nombreUsuario")
      localStorage.removeItem("idUsuario")
    }
    window.addEventListener("api-error", this.onApiError)
    window.addEventListener("auth-expired", this.onAuthExpired)
  },

  mounted() {
    HttpService.obtenerConDatos({ metodo: "estado_sesion" }, "usuarios.php")
      .then(estado => {
        if (estado.usuario) {
          this.logeado = true
          this.debeCambiarPassword = estado.requiereCambio
          this.establecerUsuario(estado.usuario.nombreUsuario)
          this.obtenerInformacionNegocio()
        }
      })
      .catch(() => {})
  },

  beforeDestroy() {
    window.removeEventListener("api-error", this.onApiError)
    window.removeEventListener("auth-expired", this.onAuthExpired)
  },

  methods: {
    onLog(respuesta) {
      if(!respuesta.resultado) {
        this.mostrarMensaje = true
        this.mensaje = {
          texto: "Datos incorrectos, verifica la información",
          color: "error"
        }
        return
      }

      if(respuesta.resultado === "cambia") {
        this.mostrarMensaje = true
        this.mensaje = {
          texto: "Datos correctos. Por favor cambia tu contraseña",
          color: "indigo"
        }
        this.debeCambiarPassword = true
        this.logeado = true
        this.establecerUsuario(respuesta.datos.nombreUsuario)
        return
      }

      if(respuesta.resultado){
        this.logeado = true
        this.establecerUsuario(respuesta.datos.nombreUsuario)
        this.obtenerInformacionNegocio()
        this.mostrarMensaje = true
        this.mensaje = {
          texto: "Datos correctos. Bienvenido",
          color: "success"
        }
        if (this.$route.name !== "InicioComponent") {
          this.$router.push({ name: "InicioComponent" }).catch(() => {})
        }
      }
      
    },

    establecerUsuario(usuario){
      localStorage.setItem('nombreUsuario', usuario)
    },

    obtenerInformacionNegocio(){
      HttpService.obtenerConDatos({ metodo: 'obtener'}, 'ajustes.php')
      .then(resultado => {
          localStorage.setItem("nombreGimnasio", resultado.nombre || "Gymflow")
          localStorage.setItem("logoGimnasio", resultado.logo || "")
          localStorage.setItem("telefonoGimnasio", resultado.telefono || "")
          localStorage.setItem("direccionGimnasio", resultado.direccion || "")
          window.dispatchEvent(new CustomEvent("ajustes-actualizados", { detail: resultado }))
      })
      .catch(() => {})
    }
  }
}
</script>