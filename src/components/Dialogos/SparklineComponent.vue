<template>
  <v-card class="sparkline-glass-card glass-panel-hover pa-4">
    <div class="d-flex align-center justify-space-between mb-3">
      <div>
        <div class="sparkline-title">{{ titulo }}</div>
        <div class="text-caption grey--text">{{ subtitulo }}</div>
      </div>
      <div class="sparkline-dot"></div>
    </div>

    <div class="sparkline-stage pa-3 mb-3">
      <v-sparkline
        v-if="valores && valores.length >= 2"
        :labels="etiquetas"
        :value="valores"
        :gradient="gradiente"
        smooth="12"
        line-width="3"
        padding="14"
        label-size="9"
        stroke-linecap="round"
        auto-draw
      ></v-sparkline>
      <div v-else-if="valores && valores.length === 1" class="text-center py-5">
        <div class="font-display primary--text" style="font-size: 1.6rem;">{{ valores[0] }}</div>
        <div class="text-caption grey--text">{{ etiquetas[0] }}</div>
      </div>
      <div v-else class="text-center py-6 text-caption grey--text">
        Sin datos registrados en este periodo
      </div>
    </div>

    <v-simple-table dense class="sparkline-table" v-if="etiquetas && etiquetas.length">
      <template v-slot:default>
        <thead>
          <tr>
            <th v-for="(etiqueta, index) in etiquetas" :key="index">{{ etiqueta }}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td v-for="(valor, index) in valores" :key="index" class="font-weight-semibold">
              {{ valor }}
            </td>
          </tr>
        </tbody>
      </template>
    </v-simple-table>
  </v-card>
</template>

<script>
export default {
  name: "SparklineComponent",
  props: ["etiquetas", "valores", "color", "titulo", "subtitulo"],
  computed: {
    gradiente() {
      const esPagos = String(this.titulo || "").toLowerCase().includes("pago")
      return esPagos ? ["#CCFF00", "#A6FF00", "#FFFFFF"] : ["#CCFF00", "#B388FF", "#7C4DFF"]
    },
  },
}
</script>

<style scoped>
.sparkline-glass-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.sparkline-title {
  font-family: "Audiowide", sans-serif;
  font-size: 1rem;
  color: #FFFFFF;
}

.sparkline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #CCFF00;
  box-shadow: 0 0 12px rgba(204, 255, 0, 0.8);
}

.sparkline-stage {
  background: rgba(18, 1, 46, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
}

.sparkline-table {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}
</style>
