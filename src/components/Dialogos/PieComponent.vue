<template>
  <v-footer padless color="transparent" class="mt-8">
    <div class="footer-glass d-flex align-center justify-center py-3 px-5 mx-auto">
      <img src="@/assets/logo.png" alt="Logo" class="footer-logo mr-3" />
      <span class="text-caption grey--text">
        © {{ new Date().getFullYear() }} · <strong class="white--text">SJ GYM</strong> Sistema de Gestión
      </span>
    </div>
  </v-footer>
</template>

<script>
export default {
  name: "PieComponent",
}
</script>

<style scoped>
.footer-glass {
  background: rgba(44, 6, 106, 0.45);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 9999px;
}

.footer-logo {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  object-fit: cover;
}
</style>
