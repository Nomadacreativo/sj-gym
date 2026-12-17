<template>
  <section class="mt-6">
    <div class="section-eyebrow">Destacados</div>
    <h2 class="section-title mb-4">{{ titulo }}</h2>
    <v-row>
      <v-col
        cols="12"
        sm="6"
        lg="3"
        v-for="(item, index) in totales"
        :key="index"
      >
        <div class="glass-panel glass-panel-hover pa-5">
          <div class="d-flex align-center">
            <v-avatar size="64" class="member-avatar mr-4">
              <v-img :src="urlImagen(item.imagen)"></v-img>
            </v-avatar>
            <div class="overflow-hidden">
              <div class="font-weight-semibold white--text text-truncate">
                {{ item.nombre }}
              </div>
              <div class="text-caption grey--text">{{ item.matricula }}</div>
              <div class="font-display primary--text mt-1" style="font-size: 1.35rem;">
                {{ item.total }}
              </div>
            </div>
          </div>

          <v-divider class="my-3"></v-divider>

          <v-rating
            color="primary"
            background-color="rgba(255,255,255,0.2)"
            :value="numeroEstrellas(item.total)"
            half-increments
            dense
            size="18"
            readonly
          ></v-rating>
        </div>
      </v-col>
    </v-row>
  </section>
</template>

<script>
import Utiles from "../../Servicios/Utiles"

export default {
  name: "CartasTotalesMiembros",
  props: ["totales", "titulo"],

  computed: {
    numeroMayor() {
      if (!this.totales || !this.totales.length) return 1
      return Number(this.totales[0].total) || 1
    },
  },

  methods: {
    urlImagen(imagen) {
      return Utiles.generarURL(imagen)
    },

    numeroEstrellas(total) {
      return parseFloat((Number(total) * 5) / this.numeroMayor)
    },
  },
}
</script>

<style scoped>
.member-avatar {
  border: 2px solid rgba(204, 255, 0, 0.5);
  box-shadow: 0 6px 18px rgba(8, 0, 26, 0.45);
}
</style>
