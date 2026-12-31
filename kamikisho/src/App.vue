<template>
  <v-app id="app">

    <CursorCollimator v-if="showCursor"></CursorCollimator>

    <SiteBackground v-if="!isToolFullPage"></SiteBackground>

    <NavigationBar ref="Nav"></NavigationBar>

    <transition enter-active-class="k-animated bounceInRight" leave-active-class="k-animated bounceOutRight">
      <DirectoryNav v-if="!isToolFullPage && this.$store.state.s2p"></DirectoryNav>
    </transition>

    <v-main>
      <router-view></router-view>
    </v-main>

    <Tamago v-if="!isToolFullPage && this.$store.state.tamago"></Tamago>

  </v-app>
</template>

<script>
import "./assets/global/css-less/global.less"
import NavigationBar from "@/components/layout/NavigationBar.vue";
import SiteBackground from "@/components/layout/SiteBackground.vue";
import { reportVisit } from "@/utils/analytics";

const app_main = {
  name: 'App',
  components: {
    NavigationBar,
    SiteBackground,
    DirectoryNav: () => import("@/components/home/DirectoryNav.vue"),
    CursorCollimator: () => import("@/components/common/CursorCollimator.vue"),
  },
  data: () => ({
    myInfo: "App.vue",
    showCursor: false,
  }),
  computed: {
    isSpectrumRoute() {
      return this.$route && this.$route.path === '/spectrum'
    },
    isToolFullPage() {
      const path = this.$route && this.$route.path
      return path === '/spectrum' || path === '/stats' || path === '/calc' || path === '/calendar'
    },
    shouldShowForegroundEffect() {
      return !this.isSpectrumRoute || this.$store.state.spectrumEffect
    },
  },
  watch: {
    shouldShowForegroundEffect(val) {
      this.syncForegroundEffect(val)
    },
  },
  methods: {
    /**
     * Tab键调出搜索页
     * @param e
     */
    hp(e) {
      if (this.isSpectrumRoute) return
      const _this = () => this.$refs.Nav.homepageExCommit()
      if (e.key === 'Tab') {
        e.preventDefault()
        e.stopPropagation()
        _this()
      }
    },
    syncForegroundEffect(enabled) {
      const motionOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!enabled) {
        if (this._snowModule) {
          this._snowModule.stopSnow()
        }
        return
      }
      if (!motionOk) return
      if (this._snowModule) {
        this._snowModule.startSnow()
        return
      }
      import("./assets/global/js-effects/snow-float.js").then((mod) => {
        this._snowModule = mod
        if (!this.shouldShowForegroundEffect) {
          mod.stopSnow()
        } else {
          mod.startSnow()
        }
      })
    },
    deferNonCritical() {
      const idle = typeof requestIdleCallback === 'function'
          ? (cb) => requestIdleCallback(cb, {timeout: 1800})
          : (cb) => setTimeout(cb, 1)

      idle(() => {
        const isPointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
        if (this.shouldShowForegroundEffect) {
          this.syncForegroundEffect(true)
        }
        if (isPointerFine) {
          this.showCursor = true
        }
      })
    },
  },
  mounted() {
    document.addEventListener('keydown', (e) => this.hp(e))
    this.deferNonCritical()
    reportVisit()
  }
};

export default app_main
</script>

<style scoped lang="less">
#app {
  font-family: sans-serif;
  -webkit-font-smoothing: antialiased;
}
</style>
