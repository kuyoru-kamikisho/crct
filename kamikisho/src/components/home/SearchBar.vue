<template>
  <v-card width="100%" tile color="transparent" class="mx-auto mb-sm-2 mb-md-4 mb-lg-7 mb-xl-9 mt-3" elevation="0">
    <v-form @submit.prevent>
      <v-row
        v-for="(item,index) in searchers"
        v-show="item.showif"
        :key="item.title"
        align-content="center"
        justify="center"
        no-gutters
        dense
      >
          <v-col class="k-relative" :cols="colsResponse" align-self="center">
            <v-text-field
                height="24"
                :placeholder="item.title"
                :type="item.type"
                v-model="searchContent"
                :value="searchContent"
                :prepend-inner-icon="item.prependicon"
                background-color="#f0f8ff96"
                rounded
                solo
                flat
                hide-details
                loader-height="0"
                class="inputer pa-0"
                @focus="isFocused = true"
                @blur="isFocused = false"
                @keyup.enter="enterKeyUp(index)"
                @keyup.esc="searchContent=''; isFocused = false"
                @keyup.up.prevent="upKeyUp"
            />
            <v-btn class="k-absolute-important-effect" @click="switchListFnc(index)" text icon>
              <v-sheet width="26" color="transparent">
                <v-img :src="item.icon"/>
              </v-sheet>
            </v-btn>
            <v-btn class="k-absolute-important-clear" @click="searchContent=''" text icon>
              <v-sheet width="24" color="transparent">
                <v-img :src="cross"/>
              </v-sheet>
            </v-btn>
          </v-col>
      </v-row>

      <transition name="k-suggest-fade">
        <v-row
          v-show="isFocused && (localHistory.length || hotSearches.length)"
          align-content="center"
          justify="center"
          no-gutters
          dense
        >
          <v-col :cols="colsResponse" class="k-suggest-panel" @mousedown.prevent>
          <div v-if="localHistory.length" class="k-suggest-row">
            <div class="k-suggest-label-col">
              <span class="k-suggest-label">历史搜索</span>
              <button
                type="button"
                class="k-clear-history"
                title="清空本地搜索历史"
                @click="clearHistory"
              >
                清空
              </button>
            </div>
            <div class="k-chip-list">
              <button
                v-for="word in localHistory"
                :key="'h-' + word"
                type="button"
                class="k-chip"
                :title="'填充：' + word"
                @click="fillKeyword(word)"
              >
                {{ truncateKeyword(word) }}
              </button>
            </div>
          </div>

          <div v-if="hotSearches.length" class="k-suggest-row">
            <span class="k-suggest-label">全站热搜</span>
            <div class="k-chip-list">
              <button
                v-for="item in hotSearches"
                :key="'hot-' + item.keyword"
                type="button"
                class="k-chip k-chip-hot"
                :title="'热搜 ' + item.search_count + ' 次 · 点击填充'"
                @click="fillKeyword(item.keyword)"
              >
                <span>{{ truncateKeyword(item.keyword) }}</span>
                <span class="k-chip-count">{{ item.search_count }}</span>
              </button>
            </div>
          </div>
        </v-col>
        </v-row>
      </transition>
    </v-form>
  </v-card>
</template>

<script>
import baidu from '@/assets/index/homepage/baidu.svg'
import google from '@/assets/index/homepage/google.svg'
import bilibili from '@/assets/index/homepage/BILIBILI_LOGO.svg'
import cross from '@/assets/index/homepage/cross.svg'
import {mdiCached, mdiMagnify} from '@mdi/js'
import {fetchHotSearches, reportSearch} from '@/utils/analytics'

const HISTORY_STORAGE_KEY = 'k_search_history'
const MAX_HISTORY = 8

export default {
  name: "SearchBar",

  computed: {
    colsResponse() {
      switch (this.$vuetify.breakpoint.name) {
        case 'xs':
          return 11 // < 600
        case 'sm':
          return 8 // 600-960
        case 'md':
          return 6 // 960-1264
        case 'lg':
          return 6 // 1264-1700
        case 'xl':
          return 5 // > 1700
      }
    },
  },

  data: () => ({
    cross: cross,
    searchContent: "",
    isFocused: false,
    localHistory: [],
    hotSearches: [],
    searchers: [
      {
        showif: true,
        title: "Baidu",
        redirect: "https://www.baidu.com/s?wd=",
        icon: baidu,
        prependicon: mdiMagnify,
        text: "百度一下",
        appendoutericon: mdiCached,
        background: "transparent",
        color: "red",
        type: "search",
      },
      {
        showif: false,
        icon: google,
        type: "search",
        title: "Google",
        redirect: "https://www.google.com/search?q=",
        prependicon: mdiMagnify,
        appendoutericon: mdiCached,
        text: "谷歌搜索",
        color: "red",
        background: "transparent",

      },
      {
        showif: false,
        title: "bilibili",
        redirect: "https://search.bilibili.com/all?keyword=",
        icon: bilibili,
        appendoutericon: mdiCached,
        text: "哔哩哔哩",
        background: "transparent",
        color: "red",
        prependicon: mdiMagnify,
        type: "search"
      },
    ],
    upIndex: 0
  }),

  methods: {
    switchListFnc(index) {
      this.$data.searchers[index].showif = false
      if (index == 2)
        this.$data.searchers[0].showif = true
      else
        this.$data.searchers[index + 1].showif = true
    },
    loadHistory() {
      try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            this.localHistory = parsed
              .map((v) => String(v || '').trim())
              .filter((v) => v && v.toLowerCase() !== 'tamago')
              .slice(0, MAX_HISTORY)
            return
          }
        }
        // Migrate legacy k_history_0..4 entries if present
        const legacy = []
        for (let i = 0; i < 5; i++) {
          const val = (localStorage.getItem('k_history_' + i) || '').trim()
          if (val && val.toLowerCase() !== 'tamago' && !legacy.includes(val)) {
            legacy.push(val)
          }
        }
        this.localHistory = legacy.slice(0, MAX_HISTORY)
        if (this.localHistory.length) {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(this.localHistory))
        }
      } catch (e) {
        this.localHistory = []
      }
    },
    record(content) {
      const trimmed = (content || '').trim()
      if (!trimmed || trimmed.toLowerCase() === 'tamago') return
      const next = [trimmed, ...this.localHistory.filter((item) => item !== trimmed)].slice(0, MAX_HISTORY)
      this.localHistory = next
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next))
      } catch (e) {
        // ignore storage quota errors
      }
    },
    clearHistory() {
      this.localHistory = []
      this.upIndex = 0
      try {
        localStorage.removeItem(HISTORY_STORAGE_KEY)
        for (let i = 0; i < 5; i++) {
          localStorage.removeItem('k_history_' + i)
        }
      } catch (e) {
        // ignore storage errors
      }
    },
    fillKeyword(word) {
      this.searchContent = word
    },
    truncateKeyword(word, maxLen = 8) {
      const chars = Array.from(String(word || ''))
      if (chars.length <= maxLen) return chars.join('')
      return chars.slice(0, maxLen).join('') + '...'
    },
    async loadHotSearches() {
      this.hotSearches = await fetchHotSearches(8)
    },
    enterKeyUp(index) {
      const content = (this.$data.searchContent || '').trim()
      if (content !== '') {
        if (content !== 'tamago') {
          const searcher = this.$data.searchers[index]
          this.record(content)
          reportSearch({ keyword: content, engine: searcher.title })
          const searchURL = searcher.redirect + encodeURIComponent(content)
          window.location.assign(searchURL)
        } else {
          this.$store.commit('tamago')
          this.$data.searchContent = ''
        }
      }
    },
    upKeyUp() {
      if (!this.localHistory.length) return
      this.$data.searchContent = this.localHistory[this.$data.upIndex] || ''
      this.$data.upIndex = (this.$data.upIndex + 1) % this.localHistory.length
    }
  },

  mounted() {
    this.loadHistory()
    this.loadHotSearches()
  }
}
</script>

<style scoped lang="less">
.inputer {
  font-family: "PingFang SC", "HarmonyOS Sans", "Microsoft YaHei", sans-serif;
  letter-spacing: 1.21rem;

  &::placeholder {
    color: rgba(86, 86, 86, 0.47);
  }

  background-color: transparent;
  box-shadow: 0px 0px 4px rgba(0, 0, 0, 0.43);
}

input[type="search"] {
  font-family: "PingFang SC", "HarmonyOS Sans", "Microsoft YaHei", sans-serif;
  letter-spacing: 1.6rem;
}

.k-btn {
  border: 1px solid rgba(168, 167, 167, 0.82);
  box-sizing: border-box;
  border-left-width: 0;
  box-shadow: 0px 0px 6px rgba(0, 0, 0, 0.33);
}

.k-absolute-important-effect {
  position: absolute !important;
  right: 12px;
  bottom: 50%;
  transform: translateY(50%);
}

.k-absolute-important-clear {
  position: absolute !important;
  right: 54px;
  bottom: 50%;
  transform: translateY(50%);
  transition: transform .4s ease;

  &:hover {
    transition: transform .4s ease;
    transform: rotate(-180deg) translateY(-50%);
  }
}

.k-suggest-panel {
  margin-top: 10px;
  padding: 2px 4px;
  background: transparent;
  border: none;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.k-suggest-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: nowrap;
}

.k-suggest-label-col {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.k-suggest-label {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: #1f2430;
  letter-spacing: 0.04em;
  line-height: 25px;
  white-space: nowrap;
  background: transparent;
  text-shadow: 0 0 6px rgba(255, 255, 255, 0.95), 0 1px 2px rgba(255, 255, 255, 0.9);
}

.k-chip-list {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 58px;
  overflow: hidden;
}

.k-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.85);
  background-color: rgba(255, 255, 255, 0.62);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
  color: #1f2430;
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    background-color: rgba(255, 255, 255, 0.88);
    color: #0284c7;
    box-shadow: 0 3px 12px rgba(2, 132, 199, 0.16);
  }
}

.k-chip-hot {
  border-color: rgba(225, 29, 72, 0.24);

  &:hover {
    color: #e11d48;
    box-shadow: 0 3px 12px rgba(225, 29, 72, 0.16);
  }
}

.k-chip-count {
  font-size: 10px;
  color: #e11d48;
  font-weight: 600;
  opacity: 0.9;
}

.k-clear-history {
  border: none;
  background: transparent;
  color: #374151;
  font-size: 11px;
  font-weight: 500;
  padding: 2px 6px;
  cursor: pointer;
  text-shadow: 0 0 6px rgba(255, 255, 255, 0.95), 0 1px 2px rgba(255, 255, 255, 0.9);
  transition: color 0.2s ease;

  &:hover {
    color: #e11d48;
  }
}

.k-suggest-fade-enter-active,
.k-suggest-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.k-suggest-fade-enter,
.k-suggest-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media screen and (max-width: 600px) {
  .k-suggest-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}
</style>