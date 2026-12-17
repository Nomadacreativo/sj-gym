<template>
  <section class="mb-2">
    <v-row>
      <v-col
        cols="12"
        sm="6"
        lg="3"
        v-for="(item, index) in cartas"
        :key="index"
      >
        <div class="kpi-glass-card glass-panel glass-panel-hover pa-5">
          <div class="d-flex align-start justify-space-between mb-4">
            <div>
              <div class="kpi-label">{{ item.nombre }}</div>
              <div class="kpi-value mt-1">{{ item.total }}</div>
            </div>
            <div class="kpi-icon-badge" :class="index === 0 ? 'kpi-icon-badge--lime' : 'kpi-icon-badge--violet'">
              <v-icon :color="index === 0 ? '#1A1A1A' : '#CCFF00'" size="24">
                {{ item.icono }}
              </v-icon>
            </div>
          </div>

          <div class="kpi-bar-track">
            <div
              class="kpi-bar-fill"
              :class="index % 2 === 0 ? 'kpi-bar-fill--lime' : 'kpi-bar-fill--white'"
              :style="{ width: barWidth(index) }"
            ></div>
          </div>
        </div>
      </v-col>
    </v-row>
  </section>
</template>

<script>
export default {
  name: "CartasPersonalizadas",
  props: ["cartas"],
  methods: {
    barWidth(index) {
      const widths = ["82%", "64%", "74%", "58%"]
      return widths[index % widths.length]
    },
  },
}
</script>

<style scoped>
.kpi-glass-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.kpi-label {
  font-size: 0.78rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(232, 226, 255, 0.72);
}

.kpi-value {
  font-family: "Audiowide", sans-serif;
  font-size: 1.85rem;
  line-height: 1.15;
  color: #FFFFFF;
}

.kpi-icon-badge {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.kpi-icon-badge--lime {
  background: linear-gradient(135deg, #D6FF33 0%, #CCFF00 100%);
  box-shadow: 0 8px 20px rgba(204, 255, 0, 0.3);
}

.kpi-icon-badge--violet {
  background: rgba(84, 9, 189, 0.58);
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.kpi-bar-track {
  width: 100%;
  height: 5px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;
}

.kpi-bar-fill {
  height: 100%;
  border-radius: 9999px;
}

.kpi-bar-fill--lime {
  background: linear-gradient(90deg, #CCFF00 0%, #E8FF80 100%);
}

.kpi-bar-fill--white {
  background: linear-gradient(90deg, #B388FF 0%, #FFFFFF 100%);
}
</style>
