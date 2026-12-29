<template>
  <section id="s2-plugin" class="k-fixed k-section k-z-index-1">

    <a class="k-a k-relative" v-for="(i,index) in toh" :key="index" :href="'#'+i">
      <span class="k-nav-bar"></span>
      <span class="k-span">{{ i }}</span>
    </a>

  </section>
</template>

<script>
export default {
  name: "S2-Plugin",
  data: () => ({
    toh: ['动漫/漫画', 'AI工具', '图片', '工具', '社区', '编程']
  }),
}
</script>

<style>
@import "../../assets/global/css-less/font.less";
</style>

<style scoped lang="less">
.k-section {
  bottom: 24px;
  right: 20px;
  user-select: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 8px;
  border-radius: 14px;
  background-color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.88);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.12);
}

.k-a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 8px;
  word-break: keep-all;
  white-space: nowrap;
  font-family: PingFang SC, HarmonyOS_Medium, Helvetica Neue, Microsoft YaHei, sans-serif, '汉仪文黑-85W';
  text-decoration: none;
  color: #181a20;
  font-size: 14px;
  font-weight: 600;
  transition: color .25s ease, background-color .25s ease, transform .25s ease, box-shadow .25s ease;

  &:hover {
    color: #0284c7;
    background-color: rgba(255, 255, 255, 0.92);
    transform: translateX(-2px);
    box-shadow: 0 2px 8px rgba(2, 132, 199, 0.15);

    .k-nav-bar {
      opacity: 1;
      transform: scaleY(1);
    }
  }
}

.k-nav-bar {
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: linear-gradient(180deg, #0284c7, #e11d48);
  opacity: 0.4;
  transform: scaleY(0.55);
  transition: opacity .25s ease, transform .25s ease;
}

.k-span {
  line-height: 1.4;
  letter-spacing: .08em;
}
</style>