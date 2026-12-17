<template>
  <div>
    <v-app-bar app flat height="74" class="glass-topbar px-2 px-md-4">
      <v-btn
        icon
        class="mr-2 glass-icon-btn"
        aria-label="Abrir menú"
        @click.stop="drawer = !drawer"
      >
        <v-icon color="white">mdi-menu</v-icon>
      </v-btn>

      <router-link to="/" class="d-flex align-center text-decoration-none brand-link">
        <img src="@/assets/logo.png" alt="Logo" class="topbar-logo mr-3" />
        <div class="d-flex flex-column">
          <span class="brand-title white--text">{{ nombreGimnasio || "SJ GYM" }}</span>
          <span class="brand-subtitle d-none d-sm-block">Panel de gestión</span>
        </div>
      </router-link>

      <v-spacer></v-spacer>

      <!-- Floating Pill Quick Nav (inspired by style guide) -->
      <div class="pill-quick-nav d-none d-lg-flex align-center">
        <v-tooltip v-for="quick in quickItems" :key="quick.link" bottom>
          <template v-slot:activator="{ on, attrs }">
            <v-btn
              icon
              small
              :to="quick.link"
              exact
              v-bind="attrs"
              v-on="on"
              class="quick-nav-btn mx-1"
              active-class="quick-nav-btn--active"
            >
              <v-icon small>{{ quick.icon }}</v-icon>
            </v-btn>
          </template>
          <span>{{ quick.title }}</span>
        </v-tooltip>
      </div>

      <v-spacer></v-spacer>

      <div class="d-flex align-center">
        <v-chip
          to="/perfil"
          class="user-pill mr-3 d-none d-sm-flex"
          pill
          dark
        >
          <v-avatar left size="26" color="primary">
            <span class="font-weight-bold" style="color: #1A1A1A; font-size: 0.75rem;">
              {{ inicialesUsuario }}
            </span>
          </v-avatar>
          <span class="font-weight-medium">{{ nombreUsuario || "Admin" }}</span>
        </v-chip>

        <v-btn
          outlined
          small
          class="logout-pill px-4"
          @click="salir"
        >
          <v-icon left small>mdi-logout</v-icon>
          <span class="d-none d-sm-inline">Salir</span>
        </v-btn>
      </div>
    </v-app-bar>

    <v-navigation-drawer
      app
      v-model="drawer"
      width="272"
      class="glass-drawer pa-3"
    >
      <div class="drawer-brand-card pa-4 mb-4">
        <div class="d-flex align-center">
          <img
            :src="logoMostrar"
            alt="Logo del gimnasio"
            class="drawer-logo mr-3"
          />
          <div class="overflow-hidden">
            <div class="font-display white--text text-truncate" style="font-size: 1rem;">
              {{ nombreGimnasio || "SJ GYM" }}
            </div>
            <div class="d-flex align-center mt-1">
              <span class="status-dot mr-2"></span>
              <span class="text-caption grey--text text-truncate">
                {{ nombreUsuario || "Administrador" }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="section-eyebrow px-3 mb-2">Navegación</div>
      <v-list dense nav class="pa-0">
        <v-list-item
          v-for="item in items"
          :key="item.title"
          link
          :to="item.link"
          :exact="item.link === '/'"
          class="white--text"
        >
          <v-list-item-icon class="mr-3">
            <v-icon>{{ item.icon }}</v-icon>
          </v-list-item-icon>

          <v-list-item-content>
            <v-list-item-title>{{ item.title }}</v-list-item-title>
          </v-list-item-content>
        </v-list-item>
      </v-list>

      <template v-slot:append>
        <div class="pa-2">
          <v-btn
            block
            color="primary"
            to="/registrar-visita"
            class="py-5"
          >
            <v-icon left>mdi-plus-circle-outline</v-icon>
            Nueva visita
          </v-btn>
        </div>
      </template>
    </v-navigation-drawer>
  </div>
</template>

<script>
import Utiles from "../Servicios/Utiles"
import HttpService from "../Servicios/HttpService"
import logoDefault from "@/assets/logo.png"

export default {
  name: "Encabezado",

  data: () => ({
    drawer: typeof window !== "undefined" ? window.innerWidth >= 1264 : true,
    nombreUsuario: "",
    nombreGimnasio: "",
    logo: "",
    items: [
      { title: "Inicio", icon: "mdi-view-dashboard-outline", link: "/" },
      { title: "Registrar visita", icon: "mdi-qrcode-scan", link: "/registrar-visita" },
      { title: "Miembros", icon: "mdi-dumbbell", link: "/miembros" },
      { title: "Membresías", icon: "mdi-card-account-details-outline", link: "/membresias" },
      { title: "Pagos", icon: "mdi-cash-multiple", link: "/pagos" },
      { title: "Visitas", icon: "mdi-calendar-check-outline", link: "/visitas" },
      { title: "Usuarios", icon: "mdi-account-group-outline", link: "/usuarios" },
      { title: "Configurar", icon: "mdi-cog-outline", link: "/configurar" },
      { title: "Mi perfil", icon: "mdi-shield-account-outline", link: "/perfil" },
    ],
  }),

  computed: {
    quickItems() {
      return this.items.slice(0, 5)
    },
    inicialesUsuario() {
      const nombre = (this.nombreUsuario || "AD").trim()
      return nombre.slice(0, 2).toUpperCase()
    },
    logoMostrar() {
      if (!this.logo || this.logo === "null" || this.logo === "undefined") {
        return logoDefault
      }
      return Utiles.generarURL(this.logo)
    },
  },

  mounted() {
    this.cargarDatosLocales()
    this.onAjustesActualizados = () => this.cargarDatosLocales()
    window.addEventListener("ajustes-actualizados", this.onAjustesActualizados)
  },

  beforeDestroy() {
    window.removeEventListener("ajustes-actualizados", this.onAjustesActualizados)
  },

  methods: {
    cargarDatosLocales() {
      this.nombreUsuario = localStorage.getItem("nombreUsuario") || ""
      const nombreGuardado = localStorage.getItem("nombreGimnasio")
      this.nombreGimnasio = !nombreGuardado || nombreGuardado === "WiGym" || nombreGuardado === "GymFlow" ? "SJ GYM" : nombreGuardado
      this.logo = localStorage.getItem("logoGimnasio") || ""
    },
    async salir() {
      try {
        await HttpService.registrar({ metodo: "logout" }, "usuarios.php")
      } finally {
        localStorage.removeItem("nombreUsuario")
        localStorage.removeItem("idUsuario")
        window.location.reload()
      }
    },
  },
}
</script>

<style scoped>
.topbar-logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  object-fit: cover;
  box-shadow: 0 4px 16px rgba(204, 255, 0, 0.28);
}

.brand-title {
  font-family: "Audiowide", sans-serif;
  font-size: 1.08rem;
  line-height: 1.15;
  letter-spacing: 0.03em;
}

.brand-subtitle {
  font-size: 0.72rem;
  color: rgba(232, 226, 255, 0.65);
}

.glass-icon-btn {
  background: rgba(84, 9, 189, 0.35) !important;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.pill-quick-nav {
  background: rgba(54, 9, 128, 0.52);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 9999px;
  padding: 5px 8px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.quick-nav-btn {
  color: rgba(255, 255, 255, 0.78) !important;
}

.quick-nav-btn--active {
  background: #FFFFFF !important;
  color: #1A1A1A !important;
  box-shadow: 0 4px 14px rgba(255, 255, 255, 0.25);
}

.quick-nav-btn--active .v-icon {
  color: #1A1A1A !important;
}

.user-pill {
  background: rgba(84, 9, 189, 0.45) !important;
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
  backdrop-filter: blur(12px);
}

.logout-pill {
  color: #FFFFFF !important;
}

.drawer-brand-card {
  background: rgba(84, 9, 189, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.drawer-logo {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  object-fit: cover;
  box-shadow: 0 6px 18px rgba(204, 255, 0, 0.25);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #CCFF00;
  box-shadow: 0 0 8px #CCFF00;
  display: inline-block;
}
</style>
