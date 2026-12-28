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
    component: () => import('@/components/index/HomeView.vue'),
  },
  {
    path: '/spectrum',
    name: 'spectrum',
    component: () => import('@/components/spectrum/AudioSpectrum.vue'),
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
