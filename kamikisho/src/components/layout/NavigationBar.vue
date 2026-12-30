<template>
  <div id="NavigationBar">
    <v-app-bar short class="px-4" tile app clipped-left fade-img-on-scroll color="rgb(251 251 251 / 92%)">

      <v-app-bar-nav-icon @click="homepageExCommit">
        <img class="k-nav-icon k-absolute k-cursor-pointer k-nav-img k-z-index-1"
          src="@/assets/index/homepage/sitebar-icon.png" />
      </v-app-bar-nav-icon>

      <v-tabs :value="activeTab" show-arrows background-color="transparent" color="red accent-3" right align-with-title>
        <v-tab @click="navCommit(0)">
          首页
        </v-tab>

        <v-menu
          v-model="toolsMenuOpen"
          offset-y
          left
          open-on-hover
          :open-delay="60"
          :close-delay="180"
          :close-on-content-click="false"
          content-class="k-tools-menu-content"
          transition="slide-y-transition"
        >
          <template v-slot:activator="{ on, attrs }">
            <v-tab
              v-bind="attrs"
              v-on="on"
              class="k-tools-tab"
              :class="{ 'v-tab--active': isToolRoute }"
              @click="toolsMenuOpen = !toolsMenuOpen"
            >
              站内工具
              <v-icon small class="ml-1 k-tools-chevron" :class="{ 'is-open': toolsMenuOpen }">
                {{ icons.chevronDown }}
              </v-icon>
            </v-tab>
          </template>

          <div class="k-tools-panel" @mouseleave="hoveredTool = null">
            <div class="k-tools-header">
              <span class="k-tools-title">站内工具</span>
              <span class="k-tools-count">{{ internalTools.length }} 项</span>
            </div>

            <div class="k-tools-grid">
              <button
                v-for="tool in internalTools"
                :key="tool.id"
                type="button"
                class="k-tool-tile"
                :class="{ 'is-active': $route && $route.path === tool.path }"
                @mouseenter="hoveredTool = tool"
                @mouseleave="hoveredTool = null"
                @focus="hoveredTool = tool"
                @blur="hoveredTool = null"
                @click="openTool(tool)"
              >
                <span class="k-tool-icon" :style="{ background: tool.bg, color: tool.color }">
                  <v-icon size="24" :color="tool.color">{{ tool.icon }}</v-icon>
                </span>
                <span class="k-tool-name">{{ tool.name }}</span>
              </button>
            </div>

            <transition name="k-desc-fade">
              <div v-if="hoveredTool && hoveredTool.desc" class="k-tools-desc">
                {{ hoveredTool.desc }}
              </div>
            </transition>
          </div>
        </v-menu>

        <v-tab href="https://www.pixiv.net/users/17723835">
          Pixiv
        </v-tab>
        <v-tab href="https://x.com/kuyoru_illust">
          x.com
        </v-tab>
        <v-tab href="https://space.bilibili.com/85638760">
          Bilibili
        </v-tab>
      </v-tabs>
    </v-app-bar>
    <div v-if="isOldDomain" class="link-tip">
      <span>注意：本网站计划于2026年9月24日之后迁移至 </span>
      <a href="https://anime.kuyoru.top/">https://anime.kuyoru.top/</a>
    </div>
  </div>
</template>

<script>
import { mdiCalculatorVariant, mdiChartBar, mdiChevronDown, mdiWaveform } from '@mdi/js'
import { reportLinkClick } from '@/utils/analytics'

export default {
  name: 'NavigationBar',
  data: () => ({
    isOldDomain: location.host === 'anime.kuyoru.com',
    toolsMenuOpen: false,
    hoveredTool: null,
    icons: {
      chevronDown: mdiChevronDown,
    },
    // 新增站内工具时只需往此数组追加配置项即可自动排布成 3 列网格
    internalTools: [
      {
        id: 'spectrum',
        name: '声之形',
        desc: '上传本地音频，实时生成可定制配色的动态频谱可视化画面',
        path: '/spectrum',
        icon: mdiWaveform,
        color: '#e11d48',
        bg: 'rgba(225, 29, 72, 0.12)',
      },
      {
        id: 'stats',
        name: '网站数据',
        desc: '查看访客 IP、浏览器分布、热门链接点击、热搜排行与最近操作流水',
        path: '/stats',
        icon: mdiChartBar,
        color: '#0284c7',
        bg: 'rgba(2, 132, 199, 0.14)',
      },
      {
        id: 'calc',
        name: '汇计算',
        desc: '支持括号、根号、次方、三角函数与实时汇率换算的科学计算器',
        path: '/calc',
        icon: mdiCalculatorVariant,
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.14)',
      },
    ],
  }),
  computed: {
    isToolRoute() {
      const path = this.$route && this.$route.path
      return this.internalTools.some((t) => t.path === path)
    },
    activeTab() {
      return this.isToolRoute ? 1 : 0
    },
  },
  watch: {
    $route() {
      this.toolsMenuOpen = false
      this.hoveredTool = null
    },
  },
  methods: {
    navCommit(n) {
      if (this.$route && this.$route.path !== '/') {
        this.$router.push('/')
      }
      this.$store.commit({
        type: 'nav',
        navchoose: n
      })
    },
    openTool(tool) {
      this.toolsMenuOpen = false
      this.hoveredTool = null
      if (!tool || !tool.path) return
      const isExternal = /^https?:\/\//.test(tool.path)
      reportLinkClick({
        name: tool.name,
        url: isExternal ? tool.path : `${window.location.origin}/#${tool.path}`,
        category: '站内工具',
      })
      if (isExternal) {
        window.open(tool.path, '_blank', 'noopener,noreferrer')
        return
      }
      if (!this.$route || this.$route.path !== tool.path) {
        this.$router.push(tool.path)
      }
    },
    homepageExCommit() {
      if (this.$route && this.$route.path !== '/') {
        this.$router.push('/')
      }
      if (this.$store.state.s2p === true) {
        this.$store.commit('s2p')
      }
      this.$store.commit('navCloseItem')
      this.$store.commit('homepageEx')
      if (this.$store.state.homepageExtra === true) {
        localStorage.setItem('k_home', 'on')
      } else {
        localStorage.setItem('k_home', 'off')
      }
    },
  },

  /**
   * 记录是否已经切换过主页面的显示内容
   */
  beforeCreate() {
    let k_home = localStorage.getItem('k_home');
    if (k_home === 'on' || k_home === null) {
      this.$store.commit({
        type: "homepageInit",
        k_home: true
      })
      if (!k_home) localStorage.setItem('k_home', 'on')
    } else {
      this.$store.commit({
        type: "homepageInit",
        k_home: false
      })
    }
  }
}
</script>

<style scoped lang="less">
#NavigationBar {
  position: relative;
}

.k-nav-icon {
  transform: translateX(48px);
  transition: clip-path .4s ease;
}

@media screen and (max-width: 1168px) {
  .k-nav-icon {
    transform: translateX(50px);
    clip-path: polygon(0 0, 33% 0, 33% 100%, 0% 100%);
    transition: clip-path .4s ease;
  }
}

.k-nav-img {
  width: 142px;
}

.k-tools-chevron {
  transition: transform 0.2s ease;

  &.is-open {
    transform: rotate(180deg);
  }
}

.link-tip {
  color: white;
  position: absolute;
  top: 56px;
  left: 0;
  padding: 6px 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, .5);

  a {
    text-decoration: underline;
    color: currentColor;
  }
}
</style>

<style lang="less">
.k-tools-menu-content {
  border-radius: 18px !important;
  background: transparent !important;
  box-shadow: none !important;
  margin-top: 8px;
  overflow: visible !important;
}

.k-tools-panel {
  width: 312px;
  max-width: calc(100vw - 24px);
  padding: 14px 12px 12px;
  border-radius: 18px;
  background-color: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.92);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06);
  box-sizing: border-box;
}

.k-tools-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 10px;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.07);
}

.k-tools-title {
  font-size: 13px;
  font-weight: 700;
  color: #181a20;
  letter-spacing: 0.06em;
}

.k-tools-count {
  font-size: 11px;
  color: #6b7280;
}

.k-tools-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
  padding: 2px;
}

.k-tool-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 6px;
  border-radius: 14px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    background-color: rgba(255, 255, 255, 0.85);
    border-color: rgba(255, 255, 255, 0.95);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
    transform: translateY(-1px);
  }

  &.is-active {
    background-color: rgba(225, 29, 72, 0.08);
    border-color: rgba(225, 29, 72, 0.22);
  }
}

.k-tool-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease;

  .k-tool-tile:hover & {
    transform: scale(1.06);
  }
}

.k-tool-name {
  font-size: 12px;
  font-weight: 600;
  color: #1f2430;
  line-height: 1.3;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.k-tools-desc {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  background-color: rgba(15, 23, 42, 0.05);
  color: #374151;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
}

.k-desc-fade-enter-active,
.k-desc-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.k-desc-fade-enter,
.k-desc-fade-leave-to {
  opacity: 0;
  transform: translateY(3px);
}

@media screen and (max-width: 600px) {
  .k-tools-menu-content {
    left: 12px !important;
    right: 12px !important;
    max-width: calc(100vw - 24px) !important;
  }

  .k-tools-panel {
    width: 100%;
    padding: 12px 10px 10px;
  }

  .k-tools-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .k-tool-tile {
    padding: 12px 8px;
  }
}
</style>
