<template>
  <section id="section1">
    <div class="k-welcome-card">
      <p class="k-p1 text-sm-h5 text-md-h5 text-lg-h4">
        玖夜的小站
      </p>
      <p class="k-p2 text-sm-subtitle-1 text-md-subtitle-1 text-lg-subtitle-1">
        雪落无声，愿你在此处停驻片刻，拾得一片宁静与喜欢。
      </p>

      <div class="k-quote-wrap" role="button" tabindex="0" title="点击切换下一句语录" @click="nextQuote"
        @keydown.enter.prevent="nextQuote" @keydown.space.prevent="nextQuote">
        <transition name="k-quote-fade" mode="out-in">
          <div :key="quoteIndex" class="k-quote-content">
            <p class="k-quote-text">“{{ currentQuote.text }}”</p>
            <p class="k-quote-source">—— 《{{ currentQuote.source }}》</p>
          </div>
        </transition>
        <span class="k-quote-hint">点击换一句</span>
      </div>
    </div>
  </section>
</template>

<script>
const ANIME_QUOTES = [
  { text: "只要有想见的人，就不再是孤身一人了。", source: "夏目友人帐" },
  { text: "纵有疾风起，人生不言弃。", source: "起风了" },
  { text: "发生过的事情不会忘记，只是想不起来罢了。", source: "千与千寻" },
  { text: "也许前路永夜，即便如此我也要前进，因为星光即使微弱也会为我照亮前路。", source: "四月是你的谎言" },
  { text: "樱花下落的速度，是每秒五厘米。", source: "秒速五厘米" },
  { text: "我想知道，“我爱你”究竟是什么意思。", source: "紫罗兰永恒花园" },
  { text: "正因为生来什么都没有，因此我们能拥有一切。", source: "游戏人生" },
  { text: "重要的人，不能忘记的人，不想忘记的人——你叫什么名字？", source: "你的名字。" },
  { text: "世界这么大，人生这么长，总会有这么一个人，让你想要温柔地对待。", source: "哈尔的移动城堡" },
  { text: "就算相隔再远，抬头看到的依然是同一片天空。", source: "云之彼端，约定的地方" },
  { text: "我并不是什么都知道，我只知道自己所知道的。", source: "化物语" },
  { text: "这个世上有好人。仅此一点，就让人有了一种被拯救的感觉。", source: "化物语" },
  { text: "这个世上根本就没有证明自己正确的方法，但是正因如此，一口咬定自己的错误也同样是不对的。", source: "化物语" },
  { text: "一直一个人待着，就会觉得是不是只有自己很特别呢。", source: "化物语" },
  { text: "人只能自救，谁也无法救别人。", source: "化物语" },
  { text: "世界是由奇迹构成的。大体上，都是些无所谓的奇迹。", source: "化物语" },
  { text: "如果担心某事并不能带来解决方案，那么一开始就不值得担心。", source: "化物语" },
  { text: "无知是罪，但笨蛋不是罪。笨蛋不是罪，而是罚。", source: "化物语" },
  { text: "铜40克、锌25克、镍15克，加上恶意的97公斤中含有的害羞5克，我的狂言就是这样炼成的。", source: "化物语" },
  { text: "伪物的价值要压倒性地高。因为在那其中，有着想要成为真物的意志。", source: "伪物语" },
  { text: "要想知道真实，首先要知道谎言。", source: "伪物语" },
  { text: "不管多么沉重，那都是你必须背负的东西。可不能全部丢给别人去承担啊。", source: "伪物语" },
  { text: "别把自己的人生搞得好像只有恋爱大过天一样。就算无法获得幸福，只要能成为想成为的人就行了。", source: "恋物语" },
  { text: "别傻了，世上才没有什么实现梦想的魔法。能让梦想实现的，只有无比现实的努力。", source: "恋物语" },
]

export default {
  name: "WelcomeCard",
  data() {
    return {
      quotes: ANIME_QUOTES,
      quoteIndex: Math.floor(Math.random() * ANIME_QUOTES.length),
    }
  },
  computed: {
    currentQuote() {
      return this.quotes[this.quoteIndex]
    },
  },
  methods: {
    nextQuote() {
      if (this.quotes.length <= 1) return
      let next = this.quoteIndex
      while (next === this.quoteIndex) {
        next = Math.floor(Math.random() * this.quotes.length)
      }
      this.quoteIndex = next
    },
  },
}
</script>

<style scoped lang="less">
#section1 {
  width: 100%;
  padding: 0 16px;
}

.k-welcome-card {
  max-width: 680px;
  margin: 0 auto;
  padding: 24px 28px 20px;
  border-radius: 16px;
  background-color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.88);
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.1);
  text-align: center;
  user-select: none;
}

.k-p1 {
  color: #181a20;
  font-weight: 700;
  letter-spacing: 0.14em;
  margin-bottom: 8px;
}

.k-p2 {
  color: #3a404c;
  font-weight: 400;
  letter-spacing: 0.06em;
  line-height: 1.7;
  margin-bottom: 18px;
}

.k-quote-wrap {
  position: relative;
  padding: 14px 18px 12px;
  border-radius: 12px;
  background-color: rgba(255, 255, 255, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.75);
  cursor: pointer;
  transition: background-color 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    background-color: rgba(255, 255, 255, 0.7);
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);

    .k-quote-hint {
      opacity: 0.85;
    }
  }
}

.k-quote-content {
  min-height: 52px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.k-quote-text {
  color: #1f2430;
  font-size: 15px;
  line-height: 1.75;
  letter-spacing: 0.04em;
  margin-bottom: 6px;
}

.k-quote-source {
  color: #5a6270;
  font-size: 13px;
  font-style: italic;
  text-align: right;
  margin-bottom: 0;
  letter-spacing: 0.04em;
}

.k-quote-hint {
  display: inline-block;
  margin-top: 6px;
  font-size: 11px;
  color: #6b7280;
  opacity: 0.45;
  letter-spacing: 0.08em;
  transition: opacity 0.25s ease;
}

.k-quote-fade-enter-active,
.k-quote-fade-leave-active {
  transition: opacity 0.28s ease, transform 0.28s ease;
}

.k-quote-fade-enter {
  opacity: 0;
  transform: translateY(4px);
}

.k-quote-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media screen and (max-width: 600px) {
  .k-welcome-card {
    padding: 18px 16px 14px;
    border-radius: 12px;
  }

  .k-quote-text {
    font-size: 14px;
  }

  .k-quote-source {
    font-size: 12px;
  }
}
</style>