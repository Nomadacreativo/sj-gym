import Vue from "vue"
import Vuetify from "vuetify"
import "vuetify/dist/vuetify.min.css"
import "@mdi/font/css/materialdesignicons.css"

Vue.use(Vuetify)

export default new Vuetify({
  theme: {
    dark: true,
    themes: {
      dark: {
        primary: "#CCFF00",
        secondary: "#1A1A1A",
        accent: "#9E6BFF",
        info: "#7C4DFF",
        success: "#CCFF00",
        warning: "#FFB74D",
        error: "#FF6B81",
        anchor: "#CCFF00",
      },
    },
  },
})
