<template>
  <v-container v-touch="{
    right: rt,
    left: lt,
  }" class="k-absolute k-x-transform-center k-container-ex">
    <SearchBar></SearchBar>
    <SiteDirectory></SiteDirectory>
  </v-container>
</template>

<script>
import SearchBar from "@/components/home/SearchBar.vue";
import SiteDirectory from "@/components/home/SiteDirectory.vue";

export default {
  name: "DirectoryPage",
  components: {
    SearchBar,
    SiteDirectory,
  },
  methods: {
    rt() {
      if (this.$store.state.s2p === true)
        this.$store.commit('s2p')
    },
    lt() {
      if (this.$store.state.s2p === false)
        this.$store.commit('s2p')
    },
  }
}
</script>

<style scoped lang="less">
.k-container-ex {
  padding: 42px 0 32px 0;
  background-color: transparent;
}

@media (min-width: 1904px) {
  .k-container-ex {
    max-width: 1700px;
  }
}
</style>