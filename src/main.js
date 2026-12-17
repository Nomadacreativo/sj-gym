import Vue from "vue"
import App from "./App.vue"
import router from "./router"
import vuetify from "./plugins/Vuetify"
import "./assets/glass-theme.css"

Vue.config.productionTip = false

new Vue({
  router,
  vuetify,
  render: createElement => createElement(App),
}).$mount("#app")
