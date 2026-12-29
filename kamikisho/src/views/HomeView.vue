<template>
  <div class="home-view">
    <transition enter-active-class="animated fadeIn" leave-active-class="animated fadeOut">
      <HomePage v-if="$store.state.navbar[0]"></HomePage>
    </transition>

    <transition enter-active-class="k-animated k-bounceInDown" leave-active-class="k-animated k-bounceOutUp">
      <DirectoryPage v-if="$store.state.homepageExtra"></DirectoryPage>
    </transition>
  </div>
</template>

<script>
import DirectoryPage from "@/components/home/DirectoryPage.vue";

export default {
  name: 'HomeView',
  components: {
    DirectoryPage,
    HomePage: () => import("@/components/home/HomePage.vue"),
  },
}
</script>
