<template>
  <div class="dashboard-view">
    <div class="hero-glass-banner glass-panel pa-5 pa-md-6 mb-6">
      <div class="d-flex flex-wrap align-center justify-space-between">
        <div class="mb-3 mb-md-0">
          <div class="section-eyebrow">Resumen general</div>
          <h1 class="section-title mb-1">Panel de Control</h1>
          <div class="text-body-2 grey--text">
            Monitorea visitas, ingresos y actividad de tu gimnasio en tiempo real.
          </div>
        </div>
        <div class="d-flex flex-wrap align-center">
          <v-btn color="primary" to="/registrar-visita" class="mr-3 mb-2 mb-sm-0 px-5">
            <v-icon left small>mdi-qrcode-scan</v-icon>
            Registrar visita
          </v-btn>
          <v-btn outlined to="/nuevo-miembro" class="px-5 mb-2 mb-sm-0">
            <v-icon left small>mdi-account-plus-outline</v-icon>
            Nuevo miembro
          </v-btn>
        </div>
      </div>
    </div>

    <div class="section-eyebrow px-1">Actividad de visitas</div>
    <cartas-personalizadas :cartas="datosVisitas" />

    <v-row class="mt-1">
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasVisitasHora"
          :valores="valoresVisitasHora"
          :color="'primary'"
          :titulo="'Visitas por hora'"
          :subtitulo="'Distribución horaria de accesos'"
        />
      </v-col>
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasVisitasSemana"
          :valores="valoresVisitasSemana"
          :color="'accent'"
          :titulo="'Visitas semana'"
          :subtitulo="'Visitas registradas esta semana'"
        />
      </v-col>
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasVisitasMes"
          :valores="valoresVisitasMes"
          :color="'primary'"
          :titulo="'Visitas mes'"
          :subtitulo="'Visitas registradas por día del mes'"
        />
      </v-col>
    </v-row>

    <div class="section-eyebrow px-1 mt-6">Resumen de pagos</div>
    <cartas-personalizadas :cartas="datosPagos" />

    <v-row class="mt-1">
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasPagosSemana"
          :valores="valoresPagosSemana"
          :color="'primary'"
          :titulo="'Pagos semana'"
          :subtitulo="'Ingresos registrados esta semana'"
        />
      </v-col>
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasPagosMes"
          :valores="valoresPagosMes"
          :color="'primary'"
          :titulo="'Pagos mes'"
          :subtitulo="'Ingresos registrados este mes'"
        />
      </v-col>
      <v-col cols="12" sm="6" lg="4">
        <sparkline-component
          :etiquetas="etiquetasPagosMeses"
          :valores="valoresPagosMeses"
          :color="'primary'"
          :titulo="'Pagos por meses'"
          :subtitulo="'Ingresos acumulados por mes del año'"
        />
      </v-col>
    </v-row>

    <v-overlay :value="cargando" opacity="0.55" color="#130030">
      <v-progress-circular indeterminate color="primary" size="60"></v-progress-circular>
    </v-overlay>
  </div>
</template>

<script>
import HttpService from "../Servicios/HttpService"
import Utiles from "../Servicios/Utiles"
import CartasPersonalizadas from "./Dialogos/CartasPersonalizadas.vue"
import SparklineComponent from "./Dialogos/SparklineComponent.vue"

export default {
  name: "InicioComponent",
  components: { CartasPersonalizadas, SparklineComponent },

  data: () => ({
    cargando: false,
    datosVisitas: [],
    datosPagos: [],
    etiquetasVisitasHora: [],
    valoresVisitasHora: [],
    etiquetasVisitasSemana: [],
    valoresVisitasSemana: [],
    etiquetasVisitasMes: [],
    valoresVisitasMes: [],
    etiquetasPagosSemana: [],
    valoresPagosSemana: [],
    etiquetasPagosMes: [],
    valoresPagosMes: [],
    etiquetasPagosMeses: [],
    valoresPagosMeses: [],
  }),

  mounted() {
    this.obtenerDatos()
  },

  methods: {
    obtenerDatos() {
      this.cargando = true
      HttpService.obtenerConDatos(
        {
          metodo: "obtener",
        },
        "inicio.php"
      ).then(resultado => {
        this.crearCartas(resultado.datosVisitas, resultado.datosPagos)
        this.etiquetasVisitasHora = Utiles.obtenerClaves(resultado.visitasHora)
        this.valoresVisitasHora = Utiles.obtenerValores(resultado.visitasHora)
        const visitasSemana = Utiles.cambiarDiaSemana(resultado.visitasSemana)
        this.etiquetasVisitasSemana = Utiles.obtenerClaves(visitasSemana)
        this.valoresVisitasSemana = Utiles.obtenerValores(visitasSemana)
        this.etiquetasVisitasMes = Utiles.obtenerClaves(resultado.visitasMes)
        this.valoresVisitasMes = Utiles.obtenerValores(resultado.visitasMes)
        const pagosSemana = Utiles.cambiarDiaSemana(resultado.pagosSemana)
        this.etiquetasPagosSemana = Utiles.obtenerClaves(pagosSemana)
        this.valoresPagosSemana = Utiles.obtenerValoresPagos(pagosSemana)
        this.etiquetasPagosMes = Utiles.obtenerClaves(resultado.pagosMes)
        this.valoresPagosMes = Utiles.obtenerValoresPagos(resultado.pagosMes)
        const pagosMeses = Utiles.cambiarNumeroANombreMes(resultado.pagosMeses)
        this.etiquetasPagosMeses = Utiles.obtenerClaves(pagosMeses)
        this.valoresPagosMeses = Utiles.obtenerValoresPagos(pagosMeses)
      })
      .catch(() => {})
      .finally(() => {
        this.cargando = false
      })
    },

    crearCartas(visitas, pagos) {
      this.datosVisitas = [
        {
          icono: "mdi-calendar-star",
          nombre: "Total visitas",
          total: visitas.totalVisitas,
        },
        {
          icono: "mdi-calendar-today",
          nombre: "Visitas hoy",
          total: visitas.visitasHoy,
        },
        {
          icono: "mdi-calendar-range",
          nombre: "Visitas semana",
          total: visitas.visitasSemana,
        },
        {
          icono: "mdi-calendar-month",
          nombre: "Visitas mes",
          total: visitas.visitasMes,
        },
      ]
      this.datosPagos = [
        {
          icono: "mdi-currency-usd",
          nombre: "Total pagos",
          total: "$" + pagos.totalPagos,
        },
        {
          icono: "mdi-cash-fast",
          nombre: "Pagos hoy",
          total: "$" + pagos.pagosHoy,
        },
        {
          icono: "mdi-chart-timeline-variant",
          nombre: "Pagos semana",
          total: "$" + pagos.pagosSemana,
        },
        {
          icono: "mdi-wallet-outline",
          nombre: "Pagos mes",
          total: "$" + pagos.pagosMes,
        },
      ]
    },
  },
}
</script>

<style scoped>
.hero-glass-banner {
  background: linear-gradient(135deg, rgba(84, 9, 189, 0.58) 0%, rgba(28, 3, 68, 0.78) 100%) !important;
  border: 1px solid rgba(204, 255, 0, 0.22) !important;
}
</style>
