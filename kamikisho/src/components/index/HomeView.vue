<template>
  <div class="home-view">
    <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
      <HomePage v-if="$store.state.navbar[0]"></HomePage>
    </transition>

    <transition enter-active-class="k-animated k-bounceInDown" leave-active-class="k-animated k-bounceOutUp">
      <ExtraPage v-if="$store.state.homepageExtra"></ExtraPage>
    </transition>
  </div>
</template>

<script>
import ExtraPage from "@/components/index/ExtraPage.vue";

export default {
  name: 'HomeView',
  components: {
    ExtraPage,
    HomePage: () => import("@/components/index/HomePage.vue"),
  },
}
</script>
