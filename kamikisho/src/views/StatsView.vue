<template>
  <div class="stats-page">
    <div class="stats-container">
      <!-- 顶部标题与操作栏 -->
      <header class="stats-header">
        <div>
          <h1 class="stats-title">
            <v-icon color="#ff5c8d" class="mr-2">{{ icons.chart }}</v-icon>
            网站数据
          </h1>
          <p class="stats-sub">
            {{ lastUpdated ? `上次更新：${lastUpdated}` : '来自 SQLite 统计库的实时访问、点击与搜索数据' }}
          </p>
        </div>

        <div class="stats-actions">
          <div class="top-segmented">
            <button
              v-for="opt in topOptions"
              :key="opt"
              type="button"
              class="seg-btn"
              :class="{ 'is-active': topN === opt }"
              @click="changeTopN(opt)"
            >
              Top {{ opt }}
            </button>
          </div>
          <button type="button" class="refresh-btn" :disabled="loading" @click="loadAll">
            <v-icon small color="#fff" class="mr-1" :class="{ 'is-spinning': loading }">
              {{ icons.refresh }}
            </v-icon>
            刷新
          </button>
        </div>
      </header>

      <!-- 错误提示 -->
      <div v-if="errorMsg" class="stats-error">
        <v-icon small color="#ff5c8d" class="mr-2">{{ icons.alert }}</v-icon>
        <span>获取数据失败：{{ errorMsg }}（请确认后端服务已启动，且 public/config.js 地址正确）</span>
      </div>

      <!-- KPI 总览 -->
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">总访问量</div>
          <div class="kpi-value">{{ summary.total_visits }}</div>
          <div class="kpi-hint">同 IP 1 分钟内限流计 1 次</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">独立 IP 数</div>
          <div class="kpi-value accent-blue">{{ summary.unique_ips }}</div>
          <div class="kpi-hint">累计去重访客 IP</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">链接总点击</div>
          <div class="kpi-value accent-pink">{{ summary.total_clicks }}</div>
          <div class="kpi-hint">导航链接点击累计</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">搜索总次数</div>
          <div class="kpi-value accent-green">{{ summary.total_searches }}</div>
          <div class="kpi-hint">排除空词与彩蛋关键字</div>
        </div>
      </section>

      <!-- 第一行：浏览器分布 & 热搜排行 -->
      <section class="panel-grid">
        <div class="data-card">
          <div class="card-header">
            <h2 class="card-title">浏览器分布</h2>
            <span class="card-meta">{{ summary.browsers.length }} 类</span>
          </div>
          <div v-if="summary.browsers.length" class="bar-list">
            <div v-for="item in summary.browsers" :key="item.browser" class="bar-item">
              <div class="bar-top">
                <span class="bar-name">{{ item.browser }}</span>
                <span class="bar-num">{{ item.cnt }} 次（{{ browserPercent(item.cnt) }}%）</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill fill-blue" :style="{ width: browserPercent(item.cnt) + '%' }"></div>
              </div>
            </div>
          </div>
          <div v-else class="empty-tip">暂无访问数据</div>
        </div>

        <div class="data-card">
          <div class="card-header">
            <h2 class="card-title">全站热搜排行</h2>
            <span class="card-meta">Top {{ topN }}</span>
          </div>
          <div v-if="summary.top_searches.length" class="bar-list">
            <div v-for="(item, idx) in summary.top_searches" :key="item.keyword" class="bar-item">
              <div class="bar-top">
                <span class="bar-name">
                  <span class="rank-badge" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</span>
                  {{ item.keyword }}
                </span>
                <span class="bar-num">{{ item.search_count }} 次 · {{ formatTime(item.last_searched_at) }}</span>
              </div>
              <div class="bar-track">
                <div
                  class="bar-fill fill-pink"
                  :style="{ width: ratioPercent(item.search_count, maxSearchCount) + '%' }"
                ></div>
              </div>
            </div>
          </div>
          <div v-else class="empty-tip">暂无搜索记录</div>
        </div>
      </section>

      <!-- 第二行：热门链接排行 & IP 访问排行 -->
      <section class="panel-grid">
        <div class="data-card">
          <div class="card-header">
            <h2 class="card-title">热门链接排行</h2>
            <span class="card-meta">Top {{ topN }}</span>
          </div>
          <div v-if="summary.top_links.length" class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>站点</th>
                  <th>分类</th>
                  <th class="text-right">点击</th>
                  <th class="text-right">最近点击</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in summary.top_links" :key="item.link_url">
                  <td><span class="rank-badge" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</span></td>
                  <td class="cell-primary">
                    <a :href="item.link_url" target="_blank" rel="noopener noreferrer" class="table-link">
                      {{ item.link_name }}
                    </a>
                  </td>
                  <td><span class="cat-tag">{{ item.category || '-' }}</span></td>
                  <td class="text-right num-cell">{{ item.click_count }}</td>
                  <td class="text-right time-cell">{{ formatTime(item.last_clicked_at) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="empty-tip">暂无点击记录</div>
        </div>

        <div class="data-card">
          <div class="card-header">
            <h2 class="card-title">IP 访问排行</h2>
            <span class="card-meta">Top {{ topN }}</span>
          </div>
          <div v-if="summary.top_ips.length" class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>IP 地址</th>
                  <th>浏览器</th>
                  <th class="text-right">访问</th>
                  <th class="text-right">最近访问</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in summary.top_ips" :key="item.ip">
                  <td><span class="rank-badge" :class="'rank-' + (idx + 1)">{{ idx + 1 }}</span></td>
                  <td class="mono-cell">{{ item.ip }}</td>
                  <td>{{ item.browser }}</td>
                  <td class="text-right num-cell">{{ item.total_visits }}</td>
                  <td class="text-right time-cell">{{ formatTime(item.last_visit_at) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="empty-tip">暂无 IP 数据</div>
        </div>
      </section>

      <!-- 最近操作流水 -->
      <section class="data-card mt-4">
        <div class="card-header">
          <h2 class="card-title">最近操作流水</h2>
          <div class="top-segmented">
            <button
              v-for="tab in logTabs"
              :key="tab.value"
              type="button"
              class="seg-btn"
              :class="{ 'is-active': activeLogTab === tab.value }"
              @click="activeLogTab = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <!-- 访问流水 -->
        <div v-if="activeLogTab === 'visits'" class="table-wrap">
          <table v-if="recent.visits.length" class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>IP 地址</th>
                <th>浏览器</th>
                <th class="text-right">访问时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in recent.visits" :key="'v-' + row.id">
                <td class="muted-cell">{{ row.id }}</td>
                <td class="mono-cell">{{ row.ip }}</td>
                <td>{{ row.browser }}</td>
                <td class="text-right time-cell">{{ formatTime(row.visited_at) }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tip">暂无访问明细</div>
        </div>

        <!-- 点击流水 -->
        <div v-else-if="activeLogTab === 'clicks'" class="table-wrap">
          <table v-if="recent.clicks.length" class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>站点</th>
                <th>分类</th>
                <th>IP 地址</th>
                <th class="text-right">点击时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in recent.clicks" :key="'c-' + row.id">
                <td class="muted-cell">{{ row.id }}</td>
                <td class="cell-primary">
                  <a :href="row.link_url" target="_blank" rel="noopener noreferrer" class="table-link">
                    {{ row.link_name }}
                  </a>
                </td>
                <td><span class="cat-tag">{{ row.category || '-' }}</span></td>
                <td class="mono-cell">{{ row.ip }}</td>
                <td class="text-right time-cell">{{ formatTime(row.clicked_at) }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tip">暂无点击明细</div>
        </div>

        <!-- 搜索流水 -->
        <div v-else class="table-wrap">
          <table v-if="recent.searches.length" class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>关键字</th>
                <th>搜索引擎</th>
                <th>IP 地址</th>
                <th class="text-right">搜索时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in recent.searches" :key="'s-' + row.id">
                <td class="muted-cell">{{ row.id }}</td>
                <td class="cell-primary">{{ row.keyword }}</td>
                <td>{{ row.engine || '-' }}</td>
                <td class="mono-cell">{{ row.ip }}</td>
                <td class="text-right time-cell">{{ formatTime(row.searched_at) }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tip">暂无搜索明细</div>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { mdiAlertCircleOutline, mdiChartBar, mdiRefresh } from '@mdi/js'
import { fetchRecentLogs, fetchStats } from '@/utils/analytics'

export default {
  name: 'StatsView',
  data() {
    return {
      icons: {
        chart: mdiChartBar,
        refresh: mdiRefresh,
        alert: mdiAlertCircleOutline,
      },
      loading: false,
      errorMsg: '',
      lastUpdated: '',
      topN: 20,
      topOptions: [10, 20, 50],
      activeLogTab: 'visits',
      logTabs: [
        { label: '访问记录', value: 'visits' },
        { label: '链接点击', value: 'clicks' },
        { label: '搜索记录', value: 'searches' },
      ],
      summary: {
        total_visits: 0,
        unique_ips: 0,
        total_clicks: 0,
        total_searches: 0,
        browsers: [],
        top_ips: [],
        top_links: [],
        top_searches: [],
      },
      recent: {
        visits: [],
        clicks: [],
        searches: [],
      },
    }
  },
  computed: {
    totalBrowserCount() {
      return this.summary.browsers.reduce((acc, item) => acc + Number(item.cnt || 0), 0)
    },
    maxSearchCount() {
      if (!this.summary.top_searches.length) return 1
      return Math.max(...this.summary.top_searches.map((i) => Number(i.search_count || 0)), 1)
    },
  },
  methods: {
    async loadAll() {
      this.loading = true
      this.errorMsg = ''
      try {
        const [statsData, recentData] = await Promise.all([
          fetchStats(this.topN),
          fetchRecentLogs(30),
        ])
        this.summary = {
          total_visits: statsData.total_visits || 0,
          unique_ips: statsData.unique_ips || 0,
          total_clicks: statsData.total_clicks || 0,
          total_searches: statsData.total_searches || 0,
          browsers: Array.isArray(statsData.browsers) ? statsData.browsers : [],
          top_ips: Array.isArray(statsData.top_ips) ? statsData.top_ips : [],
          top_links: Array.isArray(statsData.top_links) ? statsData.top_links : [],
          top_searches: Array.isArray(statsData.top_searches) ? statsData.top_searches : [],
        }
        this.recent = {
          visits: Array.isArray(recentData.visits) ? recentData.visits : [],
          clicks: Array.isArray(recentData.clicks) ? recentData.clicks : [],
          searches: Array.isArray(recentData.searches) ? recentData.searches : [],
        }
        this.lastUpdated = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      } catch (err) {
        this.errorMsg = (err && err.message) || '网络异常'
      } finally {
        this.loading = false
      }
    },
    changeTopN(n) {
      if (this.topN === n) return
      this.topN = n
      this.loadAll()
    },
    browserPercent(cnt) {
      if (!this.totalBrowserCount) return 0
      return Math.round((Number(cnt || 0) / this.totalBrowserCount) * 1000) / 10
    },
    ratioPercent(val, max) {
      if (!max) return 0
      return Math.max(4, Math.round((Number(val || 0) / max) * 100))
    },
    formatTime(iso) {
      if (!iso) return '-'
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return String(iso).replace('T', ' ').slice(0, 19)
      const pad = (n) => String(n).padStart(2, '0')
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    },
  },
  mounted() {
    this.loadAll()
  },
}
</script>

<style scoped lang="less">
.stats-page {
  min-height: calc(100vh - 56px);
  background: #0b0b0f;
  color: rgba(255, 255, 255, 0.9);
  padding: 24px 20px 56px;
  box-sizing: border-box;
}

.stats-container {
  max-width: 1280px;
  margin: 0 auto;
}

.stats-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 20px;
}

.stats-title {
  display: flex;
  align-items: center;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.06em;
  margin: 0 0 4px;
  color: #ffffff;
}

.stats-sub {
  margin: 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.stats-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.top-segmented {
  display: inline-flex;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 3px;
  gap: 2px;
}

.seg-btn {
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;

  &.is-active {
    background: #ff5c8d;
    color: #ffffff;
  }
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  border: none;
  background: #ff5c8d;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.15s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.is-spinning {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.stats-error {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 10px;
  background: rgba(255, 92, 141, 0.12);
  border: 1px solid rgba(255, 92, 141, 0.35);
  color: #ffb3cb;
  font-size: 13px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

.kpi-card {
  background: #14141a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 16px 18px;
}

.kpi-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
  margin-bottom: 6px;
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
  line-height: 1.2;

  &.accent-blue {
    color: #38bdf8;
  }
  &.accent-pink {
    color: #ff5c8d;
  }
  &.accent-green {
    color: #4ade80;
  }
}

.kpi-hint {
  margin-top: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.panel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.data-card {
  background: #14141a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 16px 18px;
  min-width: 0;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
  margin: 0;
}

.card-meta {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;
}

.bar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  margin-bottom: 5px;
}

.bar-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: rgba(255, 255, 255, 0.88);
}

.bar-num {
  flex-shrink: 0;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.55);
  font-variant-numeric: tabular-nums;
}

.bar-track {
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s ease;

  &.fill-blue {
    background: linear-gradient(90deg, #0284c7, #38bdf8);
  }

  &.fill-pink {
    background: linear-gradient(90deg, #ff5c8d, #ff99b8);
  }
}

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.7);
  flex-shrink: 0;

  &.rank-1 {
    background: rgba(255, 92, 141, 0.28);
    color: #ff99b8;
  }
  &.rank-2 {
    background: rgba(56, 189, 248, 0.24);
    color: #7dd3fc;
  }
  &.rank-3 {
    background: rgba(74, 222, 128, 0.22);
    color: #86efac;
  }
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  max-height: 360px;
  overflow-y: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;

  th {
    position: sticky;
    top: 0;
    background: #14141a;
    text-align: left;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.48);
    padding: 8px 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    white-space: nowrap;
  }

  td {
    padding: 9px 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    color: rgba(255, 255, 255, 0.84);
    white-space: nowrap;
  }

  tbody tr:hover td {
    background: rgba(255, 255, 255, 0.03);
  }
}

.table-link {
  color: rgba(255, 255, 255, 0.92);
  text-decoration: none;

  &:hover {
    color: #ff5c8d;
    text-decoration: underline;
  }
}

.cat-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.72);
}

.mono-cell {
  font-family: Consolas, Menlo, monospace;
  font-size: 12px;
  color: #7dd3fc !important;
}

.num-cell {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #ffffff !important;
}

.time-cell {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.48) !important;
  font-variant-numeric: tabular-nums;
}

.muted-cell {
  color: rgba(255, 255, 255, 0.4) !important;
}

.text-right {
  text-align: right;
}

.empty-tip {
  padding: 28px 0;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

@media screen and (max-width: 960px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .panel-grid {
    grid-template-columns: 1fr;
  }
}

@media screen and (max-width: 600px) {
  .stats-page {
    padding: 16px 12px 40px;
  }
  .kpi-value {
    font-size: 22px;
  }
}
</style>
