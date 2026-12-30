<template>
  <section id="section2" @dblclick.stop="db">
    <v-sheet color="transparent" class="k-site-box-class k-relative" v-for="(topic,index) in site" :key="index">

      <a :id="topic.title" class="k-absolute k-element-penetrate"
         style="height: 10px;width: 10px;background-color: red;bottom: 250px;visibility: hidden"> </a>

      <a class="k-a-title k-cursor-default">
        <div class="k-title-icon"></div>
        <span v-text="topic.title"></span>
      </a>

      <v-sheet color="transparent" class="k-items">
        <a
          class="k-link-item k-relative k-a-hover"
          v-for="(sl,i) in topic.List"
          :href="sl.link"
          :key="i"
          @click="onLinkClick(topic.title, sl)"
        >
          <div class="k-div k-relative">
            <p class="k-absolute k-left-0 k-top-0 k-p k-p-common"></p>
            <span class="k-link-text k-link-text-common">{{ sl.name }}</span>
            <i :class="'k-absolute k-top-0 k-i-left k-'+sl.area"></i>
            <i :class="'k-absolute k-top-0 k-i-right k-'+sl.area"></i>
          </div>
        </a>
      </v-sheet>
    </v-sheet>
  </section>
</template>

<script>
/**
 * 本组件用于构成快捷方式页面，本页初始化时不对外显示，显示条件为点击左上角站标
 */

import { reportLinkClick } from '@/utils/analytics'

export default {
  name: "SiteDirectory",

  data: () => ({
    site:
        [
          {
            title: "动漫/漫画",
            List: [
              {name: "哔哩哔哩", link: "https://www.bilibili.com/", area: "g"},
              {name: "樱之空", link: "https://skr.skr2.cc:666/", area: "g"},
              {name: "AGE动漫", link: "http://www.age.tv/", area: "g"},
              {name: "MX动漫", link: "https://www.mxdm6.fans/", area: "b"},
              {name: "咕咕番", link: "https://www.gugu3.com/", area: "g"},
              {name: "NyaFun", link: "https://www.nyafun.org/", area: "b"},
              {name: "樱花动漫", link: "https://www.yinhuadm.vip/", area: "b"},
              {name: "爱恋动漫BT", link: "https://www.kisssub.org/", area: "b"},
              {name: "girigiri", link: "https://girigirilove.top/", area: "r"},
              {name: "omoFun", link: "https://www.omofun.in/", area: "b"},
              {name: "奇奇动漫", link: "https://www.qiqidongman.com/", area: "g"},
              {name: "Hanime1", link: "https://hanime1.me/", area: "r"},
              {name: "Kemono", link: "https://kemono.party/", area: "r"},
              {name: "NHentai", link: "https://nhentai.net/", area: "r"},
              {name: "漫画柜", link: "https://www.manhuagui.com/", area: "b"},
              {name: "jump+", link: "https://shonenjumpplus.com/", area: "r"},
              {name: "古风漫画网", link: "https://www.123gf.com/", area: "g"},
              {name: "E-hentai", link: "https://e-hentai.org/", area: "r"},
              {name: "18comic", link: "https://18comic.vip/", area: "r"},
              {name: "ACG盒子", link: "https://www.acgbox.link/", area: "g"},
            ],
          },
          {
            title: "AI工具",
            List: [
              {name: "ChatGPT", link: "https://chatgpt.com/", area: "r"},
              {name: "Gemini", link: "https://gemini.google.com/", area: "r"},
              {name: "DeepSeek", link: "https://chat.deepseek.com/", area: "g"},
              {name: "豆包", link: "https://www.doubao.com/", area: "g"},
              {name: "Grok", link: "https://grok.com/", area: "r"},
              {name: "Perplexity", link: "https://www.perplexity.ai/", area: "r"},
              {name: "Kimi", link: "https://www.kimi.com/", area: "g"},
              {name: "通义千问", link: "https://www.qianwen.com/", area: "g"},
              {name: "腾讯元宝", link: "https://yuanbao.tencent.com/", area: "g"},
              {name: "NotebookLM", link: "https://notebooklm.google.com/", area: "r"},
              {name: "Midjourney", link: "https://www.midjourney.com/", area: "r"},
              {name: "即梦AI", link: "https://jimeng.jianying.com/", area: "g"},
              {name: "可灵AI", link: "https://klingai.com/", area: "g"},
              {name: "Cursor", link: "https://www.cursor.com/", area: "b"},
              {name: "Runway", link: "https://runwayml.com/", area: "r"},
              {name: "Suno", link: "https://suno.com/", area: "r"},
              {name: "智谱清言", link: "https://chatglm.cn/", area: "g"},
              {name: "秘塔搜索", link: "https://metaso.cn/", area: "g"},
              {name: "LiblibAI", link: "https://www.liblib.art/", area: "g"},
              {name: "文心一言", link: "https://yiyan.baidu.com/", area: "g"},
            ],
          },
          {
            title: "创作",
            List: [
              {name: "Pixiv", link: "https://www.pixiv.net/", area: "r"},
              {name: "Fanbox", link: "https://www.fanbox.cc/", area: "r"},
              {name: "Pinterest", link: "https://www.pinterest.jp/", area: "r"},
              {name: "花瓣", link: "https://huaban.com/", area: "g"},
              {name: "Lofter", link: "https://www.lofter.com/", area: "g"},
              {name: "米画师", link: "https://www.mihuashi.com/", area: "g"},
              {name: "Yand.re", link: "https://yande.re/post", area: "r"},
              {name: "模之屋", link: "https://www.aplaybox.com/", area: "g"},
              {name: "香蕉网", link: "https://gamebanana.com/", area: "b"},
              {name: "BOOTH", link: "https://booth.pm/", area: "r"},
              {name: "BowlRoll", link: "https://bowlroll.net/", area: "r"},
              {name: "Sketchfab", link: "https://sketchfab.com/", area: "b"},
              {name: "Poly Haven", link: "https://polyhaven.com/", area: "b"},
              {name: "爱给网", link: "https://www.aigei.com/", area: "g"},
              {name: "CGTrader", link: "https://www.cgtrader.com/", area: "b"},
            ],
          },
          {
            title: "社区",
            List: [
              {name: "微博", link: "https://weibo.com/", area: "r"},
              {name: "米游社", link: "https://bbs.mihoyo.com/", area: "g"},
              {name: "推特-X", link: "https://x.com/", area: "b"},
              {name: "OpenBase", link: "https://openbase.com/", area: "b"},
              {name: "Github", link: "https://github.com/", area: "b"},
              {name: "reddit", link: "https://www.reddit.com/", area: "b"},
            ],
          },
          {
            title: "工具",
            List: [
              {name: "Convertio", link: "https://convertio.co/zh/", area: "b"},
              {name: "Forex", link: "https://www.xe.com/zh-CN/", area: "g"},
              {name: "百度翻译", link: "https://fanyi.baidu.com/", area: "g"},
              {name: "谷歌翻译", link: "https://translate.google.cn/", area: "g"},
              {name: "沪江小D", link: "https://dict.hjenglish.com/", area: "g"},
              {name: "谷歌邮箱", link: "https://mail.google.com/", area: "b"},
              {name: "QQ邮箱", link: "https://mail.qq.com/", area: "g"},
              {name: "百度网盘", link: "https://pan.baidu.com/", area: "g"},
              {name: "谷歌云盘", link: "https://drive.google.com/", area: "b"},
              {name: "Font1001", link: "https://www.1001fonts.com/", area: "b"},
            ],
          },
          {
            title: "编程",
            List: [
              {name: "腾讯云", link: "https://cloud.tencent.com/", area: "g"},
              {name: "转义字符表", link: "https://tool.oschina.net/commons?type=2", area: "g"},
              {name: "ASCII码表", link: "https://tool.oschina.net/commons?type=4", area: "g"},
              {name: "正则表达式", link: "https://c.runoob.com/", area: "g"},
              {name: "Clippy", link: "https://bennettfeely.com/clippy/", area: "b"},
              {name: "Cubic", link: "https://cubic-bezier.com/", area: "b"},
              {name: "Namesilo", link: "https://www.namesilo.com/", area: "g"},
              {name: "CloudFlare", link: "https://dash.cloudflare.com/", area: "b"},
              {name: "Github代理", link: "https://ghproxy.com/", area: "g"},
              {name: "Gradients", link: "https://uigradients.com/", area: "r"},
              {name: "IconFont", link: "https://www.iconfont.cn/", area: "g"},
              {name: "Maven仓库", link: "https://mvnrepository.com/", area: "b"},
              {name: "Yarn仓库", link: "https://yarnpkg.com/", area: "b"},
              {name: "Npm仓库", link: "https://www.npmjs.com/", area: "b"},
              {name: "Java doc", link: "https://docs.oracle.com/en/java/javase/18/docs/api/index.html", area: "g"},
            ],
          },
        ],
  }),
  methods: {
    onLinkClick(category, sl) {
      reportLinkClick({
        name: sl.name,
        url: sl.link,
        category,
      })
    },
    db(e) {
      console.log(e.target)
      if (this.$store.state.homepageExtra) {
        this.$store.commit('s2p')
      }
    }
  }
}
</script>

<style scoped lang="less">
section#section2 {
  padding: 8px 0 72px 0;
  user-select: none;
}

.k-site-box-class {
  margin-top: 1.67rem;

  &:hover .k-title-icon {
    .k-title-icon-common();
    background-color: #f81740;
    clip-path: polygon(0% 0%, 0% 100%, 25% 100%, 25% 25%, 75% 25%, 75% 75%, 25% 75%, 25% 100%, 100% 100%, 100% 0%);
    transition: background-color .3s ease;
  }
}

@media screen and (max-width: 960px) {
  .k-site-box-class {
    margin: 1.25rem 12px 0;
  }
}

a {
  text-decoration: none;
  color: black
}

.k-title-icon-common {
  display: inline-block;
  vertical-align: middle;
  width: 7px;
  height: 7px;
  margin-right: .4em;
}

.k-title-icon {
  .k-title-icon-common();
  background-color: #199cb9;
  transition: background-color .3s ease;
}

.k-a-title {
  display: inline-flex;
  align-items: center;
  color: #181a20;
  font-size: 17px;
  font-weight: 700;
  cursor: default !important;
  font-style: italic;
  margin: 0;
  padding: 5px 14px 6px 12px;
  border-radius: 8px 8px 0 0;
  background-color: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-bottom: none;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
  letter-spacing: 0.06em;

  position: relative;
  background-image: linear-gradient(to right, #ee124b, #ec20c0 6px, transparent 6px, transparent 4px);
  background-position: 0 bottom;
  background-repeat: repeat-x;
  background-size: 10px 2px;
}

.k-link-item {
  display: block;
  width: 100%;
  min-width: 0;
}

.k-a-hover {
  &:hover .k-p {
    transform: scaleX(1);
    transform-origin: left center;
    transition: transform .3s cubic-bezier(.42, .07, .66, .99);
  }

  &:hover .k-link-text {
    color: #edfbfc;
    margin-left: .8em;
    transition: color .3s ease, margin-left .3s ease;
  }

  &:hover .k-i-right {
    .k-right-common();
    transform: scaleX(1);
    transform-origin: left center;
    transition: transform .3s ease .3s;
  }
}

.k-items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-left: 0;
  padding: 10px;
  background-color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.88);
  border-radius: 0 10px 10px 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.1);
  box-sizing: border-box;
}

@media screen and (min-width: 600px) {
  .k-items {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    padding: 12px;
  }
}

@media screen and (min-width: 900px) {
  .k-items {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media screen and (min-width: 1180px) {
  .k-items {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

@media screen and (min-width: 1480px) {
  .k-items {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

.k-div {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  height: 36px;
  padding: 0 14px 0 16px;
  overflow: hidden;
  font-weight: 600;
  background-color: rgba(255, 255, 255, 0.45);
  border-radius: 6px;
  box-sizing: border-box;
  transition: background-color 0.2s ease, transform 0.1s ease;

  &:active {
    transform: scale(0.98);
  }
}

.k-link-text {
  color: #16181d;
  margin: 0;
  font-family: PingFang SC, HarmonyOS_Medium, Helvetica Neue, Microsoft YaHei, sans-serif, '汉仪文黑-85W';
  transition: color .3s ease, margin-left .3s ease;
  overflow: hidden;
  text-overflow: ellipsis;
}

.k-link-text-common {
  letter-spacing: .04rem;
  font-size: 14.5px;
  position: relative;
  z-index: 1;
  white-space: nowrap;
}

@media screen and (min-width: 600px) {
  .k-div {
    height: 32px;
  }

  .k-link-text-common {
    font-size: 15px;
    letter-spacing: .05rem;
  }
}

.k-p-common {
  background-color: black;
  width: 100%;
  height: 100%;
  margin: 0;
  z-index: 0;
  pointer-events: none;
}

.k-p {
  transform: scaleX(0);
  transform-origin: right center;
  transition: transform .3s cubic-bezier(.42, .07, .66, .99);
}

.k-i-left {
  width: 4px;
  height: 100%;
  left: 6px;
  z-index: 1;
  pointer-events: none;
}

.k-right-common {
  width: 6px;
  height: 100%;
  right: 10px;
  z-index: 1;
  pointer-events: none;
}

.k-i-right {
  .k-right-common();
  transform: scaleX(0);
  transform-origin: right center;
  transition: transform .3s ease .3s;
}

.k-r {
  background-color: #e11d48;
}

.k-b {
  background-color: #0284c7;
}

.k-g {
  background-color: #22c55e;
}
</style>