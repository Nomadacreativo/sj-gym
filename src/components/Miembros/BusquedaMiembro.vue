<template>
  <div>
    <v-card>
      <v-card-text>
        <v-autocomplete
          :items="miembros"
          :filter="customFilter"
          :search-input.sync="busqueda"
          color="primary"
          :loading="cargando"
          item-text="nombre"
          item-value="id"
          clearable
          label="Escribe el nombre o la matrícula del miembro"
          return-object
          v-model="miembroSeleccionado"
        >
          <template v-slot:no-data>
            <div class="px-4 py-2">
              No se encontraron resultados{{ busqueda ? ` con "${busqueda}"` : "" }}
            </div>
          </template>
          <template v-slot:item="data">
            <template v-if="typeof data.item !== 'object'">
              <v-list-item-content v-text="data.item"></v-list-item-content>
            </template>
            <template v-else>
              <v-list-item-avatar>
                <img :src="urlImagen(data.item.imagen)" alt="Foto" />
              </v-list-item-avatar>
              <v-list-item-content>
                <v-list-item-title v-text="data.item.nombre"></v-list-item-title>
                <v-list-item-subtitle v-text="data.item.matricula"></v-list-item-subtitle>
              </v-list-item-content>
            </template>
          </template>
        </v-autocomplete>
      </v-card-text>
    </v-card>
  </div>
</template>
<script>
import HttpService from "../../Servicios/HttpService";
import Utiles from "../../Servicios/Utiles";

export default {
  name: "BusquedaMiembro",

  data: () => ({
    cargando: false,
    busqueda: "",
    miembros: [],
    miembroSeleccionado: null,
    temporizadorBusqueda: null,
  }),

  beforeDestroy() {
    if (this.temporizadorBusqueda) {
      clearTimeout(this.temporizadorBusqueda);
    }
  },

  methods: {
    urlImagen(imagen) {
      return Utiles.generarURL(imagen);
    },

    buscarMiembros(termino) {
      const texto = String(termino || "").trim();
      if (!texto) {
        this.miembros = [];
        return;
      }
      const payload = {
        metodo: "obtener_nombre_matricula",
        busqueda: texto,
      };
      this.cargando = true;
      HttpService.obtenerConDatos(payload, "miembros.php")
        .then((resultados) => {
          this.miembros = Array.isArray(resultados) ? resultados : [];
        })
        .catch(() => {})
        .finally(() => {
          this.cargando = false;
        });
    },

    customFilter(item, queryText) {
      const textOne = String(item?.nombre || "").toLowerCase();
      const textTwo = String(item?.matricula || "").toLowerCase();
      const searchText = String(queryText || "").toLowerCase();

      return textOne.indexOf(searchText) > -1 || textTwo.indexOf(searchText) > -1;
    },
  },

  watch: {
    busqueda(nuevoValor) {
      if (this.temporizadorBusqueda) {
        clearTimeout(this.temporizadorBusqueda);
      }
      this.temporizadorBusqueda = setTimeout(() => {
        this.buscarMiembros(nuevoValor);
      }, 220);
    },

    miembroSeleccionado(miembro) {
      this.$emit("seleccionado", miembro);
    },
  },
};
</script>
