<template>
  <div id="home">
    <div class="k-img-cov" :style="{ backgroundImage: `url(${bgImage})` }" aria-hidden="true"></div>
    <div class="k-black-cover"></div>
  </div>
</template>

<script>
import bgImage from "@/assets/index/homepage/fuyugirl.jpg";

export default {
  name: "SiteBackground",
  data: () => ({
    bgImage,
  }),
};
</script>

<style scoped lang="less">
#home {
  position: relative;
}

.k-img-cov {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-size: cover;
  background-position: center 42%;
  background-repeat: no-repeat;
  background-color: #0d1520;
  pointer-events: none;
  user-select: none;
  z-index: 0;
}

.k-black-cover {
  background-color: rgba(0, 0, 0, 0);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 0;
}
</style>