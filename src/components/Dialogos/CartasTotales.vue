<template>
  <section class="mt-6">
    <div class="section-eyebrow">Desglose</div>
    <h2 class="section-title mb-4">{{ titulo }}</h2>
    <v-row>
      <v-col
        cols="12"
        sm="6"
        lg="3"
        v-for="(item, index) in totales"
        :key="index"
      >
        <div class="glass-panel glass-panel-hover pa-5 d-flex align-center justify-space-between">
          <div>
            <div class="text-caption grey--text text-uppercase" style="letter-spacing: 0.08em;">
              {{ item.nombre }}
            </div>
            <div class="font-display white--text mt-1" style="font-size: 1.7rem;">
              {{ item.total }}
            </div>
          </div>
          <div class="totales-badge">
            <v-icon color="primary" size="26">{{ icono }}</v-icon>
          </div>
        </div>
      </v-col>
    </v-row>
  </section>
</template>

<script>
export default {
  name: "CartasTotales",
  props: ["totales", "titulo", "icono", "color"],
}
</script>

<style scoped>
.totales-badge {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  background: rgba(84, 9, 189, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.16);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
</style>
