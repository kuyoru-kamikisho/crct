import Vue from 'vue'
import VueRouter from 'vue-router'

Vue.use(VueRouter)

// Avoid NavigationDuplicated errors when clicking the active tab
const originalPush = VueRouter.prototype.push
VueRouter.prototype.push = function push(location, onResolve, onReject) {
  if (onResolve || onReject) {
    return originalPush.call(this, location, onResolve, onReject)
  }
  return originalPush.call(this, location).catch((err) => {
    if (err && err.name === 'NavigationDuplicated') return err
    throw err
  })
}

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/spectrum',
    name: 'spectrum',
    component: () => import('@/views/SpectrumView.vue'),
  },
  {
    path: '/stats',
    name: 'stats',
    component: () => import('@/views/StatsView.vue'),
  },
  {
    path: '/calc',
    name: 'calc',
    component: () => import('@/views/CalcView.vue'),
  },
  {
    path: '/calendar',
    name: 'calendar',
    component: () => import('@/views/CalendarView.vue'),
  },
  {
    path: '*',
    redirect: '/',
  },
]

const router = new VueRouter({
  mode: 'hash',
  routes,
})

export default router
