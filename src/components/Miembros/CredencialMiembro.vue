<template>
  <div id="credencial">
    <div class="credencial">
      <div class="nav">
        <div>
          <img width="50" :src="urlImagen(logoGimnasio)" alt="Logo" />
        </div>
        <div>
          <b>{{ nombreGimnasio || "SJ GYM" }}</b>
          <p style="font-size: 10px;">Tel: {{ telefonoGimnasio }}, {{ direccionGimnasio }}</p>
        </div>
      </div>
      <p class="nombre">{{ miembro.nombre }}</p>
      <p class="matricula">{{ miembro.matricula || matricula }}</p>
      <img class="imagen" :src="urlImagen(miembro.imagen)" alt="Foto del miembro" />
      <p>Teléfono: <b>{{ miembro.telefono }}</b></p>
      <p>Dirección: <b>{{ miembro.direccion }}</b></p>
      <p>Miembro desde: <b>{{ miembro.fechaRegistro }}</b></p>
    </div>
    <div class="credencial">
      <b>En caso de accidente, comunicarse con:</b>
      <p>Nombre: <b>{{ miembro.nombreContacto }}</b></p>
      <p>Teléfono: <b>{{ miembro.telefonoContacto }}</b></p>
      <p>Enfermedad(es): <b>{{ miembro.enfermedad || "Ninguna" }}</b></p>
      <p>Tiene seguro en: <b>{{ miembro.institucion || "N/A" }}</b></p>
      <br />
      <p style="font-size: 12px; font-weight: 700;">SJ GYM</p>
      <img src="@/assets/logo.png" width="72" alt="SJ GYM" style="border-radius: 14px;" />
    </div>
  </div>
</template>

<script>
import Printd from "printd"
import Utiles from "../../Servicios/Utiles"

export default {
  name: "CredencialMiembro",
  props: ["matricula", "miembro"],

  data: () => ({
    nombreGimnasio: "",
    logoGimnasio: "",
    telefonoGimnasio: "",
    direccionGimnasio: "",
    cssText: `
      .nav {
        margin-top: 10px;
        columns: 10px 2;
        column-gap: 0;
      }
      .credencial {
        padding: 10px;
        width: 300px;
        height: 400px;
        border: 1px solid black;
        text-align: center;
        float: left;
        background-image: linear-gradient(50deg, #c5d0fc 23.53%, #cbe0f2 23.53%, #cbe0f2 50%, #c5d0fc 50%, #c5d0fc 73.53%, #cbe0f2 73.53%, #cbe0f2 100%);
        background-size: 300px 400px;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .credencial > p {
        margin: 0 !important;
        padding: 0 !important;
      }
      .nombre {
        font-family: "Lucida Sans Unicode", "Lucida Grande", sans-serif;
        font-size: 28px;
        color: #0824A1;
        font-weight: 700;
      }
      .matricula {
        font-family: "Courier New", Courier, monospace;
        font-size: 24px;
        color: #7C6D7D;
        font-weight: 700;
        font-variant: small-caps;
      }
      .imagen {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        margin: 8px auto;
        display: block;
        object-fit: cover;
      }
    `,
  }),

  beforeMount() {
    this.nombreGimnasio = localStorage.getItem("nombreGimnasio") || "SJ GYM"
    this.logoGimnasio = localStorage.getItem("logoGimnasio") || ""
    this.telefonoGimnasio = localStorage.getItem("telefonoGimnasio") || ""
    this.direccionGimnasio = localStorage.getItem("direccionGimnasio") || ""
  },

  mounted() {
    this.d = new Printd()
    this.imprimir()
  },

  methods: {
    urlImagen(imagen) {
      return Utiles.generarURL(imagen)
    },

    imprimir() {
      this.$nextTick(() => {
        const zona = document.getElementById("credencial")
        if (zona && this.d) {
          this.d.print(zona, [this.cssText])
        }
        setTimeout(() => this.$emit("impreso", false), 300)
      })
    },
  },
}
</script>

<style scoped>
.nav {
  margin-top: 10px;
  columns: 10px 2;
  column-gap: 0;
}
.credencial {
  padding: 10px;
  width: 300px;
  height: 400px;
  border: 1px solid black;
  text-align: center;
  float: left;
  background-image: linear-gradient(50deg, #c5d0fc 23.53%, #cbe0f2 23.53%, #cbe0f2 50%, #c5d0fc 50%, #c5d0fc 73.53%, #cbe0f2 73.53%, #cbe0f2 100%);
  background-size: 300px 400px;
  color: #1A1A1A;
}
.credencial > p {
  margin: 0 !important;
  padding: 0 !important;
}
.nombre {
  font-family: "Lucida Sans Unicode", "Lucida Grande", sans-serif;
  font-size: 28px;
  color: #0824A1;
  font-weight: 700;
}
.matricula {
  font-family: "Courier New", Courier, monospace;
  font-size: 24px;
  color: #7C6D7D;
  font-weight: 700;
  font-variant: small-caps;
}
.imagen {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  margin: 8px auto;
  display: block;
  object-fit: cover;
}
</style>
