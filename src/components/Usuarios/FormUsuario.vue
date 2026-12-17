<template>
  <div>
    <v-form ref="form" v-model="formValido">
      <v-card elevation="5" class="mx-auto">
        <v-card-text>
          <v-text-field
            label="Nombre de usuario"
            v-model="usuario.usuario"
            :rules="reglas"
            required
            hide-details="auto"
          ></v-text-field>
          <v-text-field
            label="Nombre completo"
            v-model="usuario.nombre"
            :rules="reglas"
            required
            hide-details="auto"
          ></v-text-field>
          <v-text-field
            label="Teléfono"
            v-model="usuario.telefono"
            :rules="reglas"
            required
            hide-details="auto"
          ></v-text-field>
          <v-text-field
            v-if="esNuevo"
            label="Contraseña inicial"
            type="password"
            autocomplete="new-password"
            v-model="usuario.password"
            :rules="[reglas[0], reglasPassword]"
            required
            hide-details="auto"
          ></v-text-field>
          <v-text-field
            v-if="esNuevo"
            label="Confirmar contraseña"
            type="password"
            autocomplete="new-password"
            v-model="usuario.confirmarPassword"
            :rules="[reglas[0], reglasConfirmacion]"
            required
            hide-details="auto"
          ></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-btn text @click="$router.push({ name: 'Usuarios' })"> Cancelar </v-btn>
          <v-spacer></v-spacer>

          <v-btn
            color="primary"
            text
            @click="registrar"
            :disabled="!formValido"
          >
            Registrar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-form>
  </div>
</template>
<script>
export default {
  name: "FormUsuario",
  props: {
    usuario: { type: Object, required: true },
    esNuevo: { type: Boolean, default: false }
  },
  data: () => ({
    formValido: false,
    formHasErrors: false,
    reglas: [(value) => !!value || "Debes colocar este campo."],
  }),

  mounted() {
    this.formValido = false;
  },

  methods: {
    registrar() {
      if (!this.$refs.form.validate()) return
      this.$emit("registrado", this.usuario);
    },
  },

  computed: {
      reglasPassword() {
        return value => value && value.length >= 12 || "Mínimo 12 caracteres"
      },
      reglasConfirmacion() {
        return value => value === this.usuario.password || "Las contraseñas no coinciden"
      },
      form () {
        return {
          usuario: this.usuario.usuario,
          nombre: this.usuario.nombre,
          telefono: this.usuario.telefono
        }
      },
    },
};
</script>