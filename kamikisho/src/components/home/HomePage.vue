<template>
  <v-container class="k-absolute k-x-transform-center">
    <SiteLogo></SiteLogo>
    <WelcomeCard></WelcomeCard>
    <SiteFooter></SiteFooter>
  </v-container>
</template>

<script>
import SiteLogo from "@/components/home/SiteLogo.vue";
import WelcomeCard from "@/components/home/WelcomeCard.vue";
import SiteFooter from "@/components/layout/SiteFooter.vue";

export default {
  name: "HomePage",
  components: {
    SiteLogo,
    WelcomeCard,
    SiteFooter
  },
}
</script>

<style scoped lang="less">

</style>