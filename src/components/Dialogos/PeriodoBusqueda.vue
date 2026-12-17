<template>
  <v-menu
    ref="menu"
    v-model="menu"
    :close-on-content-click="false"
    :return-value.sync="fechas"
    transition="scale-transition"
    offset-y
    min-width="auto"
  >
    <template v-slot:activator="{ on, attrs }">
      <v-text-field
        :value="textoFechas"
        label="Selecciona un periodo"
        prepend-icon="mdi-calendar"
        readonly
        outlined
        dense
        v-bind="attrs"
        v-on="on"
      ></v-text-field>
    </template>
    <v-date-picker
      v-model="fechas"
      range
      no-title
      scrollable
      :first-day-of-week="1"
      locale="es"
    >
      <v-spacer></v-spacer>
      <v-btn text color="primary" @click="menu = false">Cancelar</v-btn>
      <v-btn text color="primary" @click="buscar">Buscar</v-btn>
    </v-date-picker>
  </v-menu>
</template>

<script>
export default {
  name: "PeriodoBusqueda",

  data: () => ({
    fechas: [],
    menu: false,
  }),

  computed: {
    textoFechas() {
      return this.fechas.length ? [...this.fechas].sort().join(" al ") : ""
    },
  },

  methods: {
    buscar() {
      if (this.$refs.menu) {
        this.$refs.menu.save(this.fechas)
      }
      this.$emit("buscar", this.fechas)
      this.menu = false
    },
  },
}
</script>
