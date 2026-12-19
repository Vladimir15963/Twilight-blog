---
title: ▪ARG解析▪互联网未被发现的悲剧
directoryTitle: ▪ARG解析▪互联网未被发现的悲剧
published: 2025-02-16
updated: 2025-02-16
pinned: false
description: 解析一个2022发生在b站的一个小ARG
tags: [ARG, 解密解析]
category: Examples
licenseName: "Unlicensed"
author: Vladimir
sourceLink: "https://github.com/emn178/markdown"
draft: false
cover: 'https://example.com/image.jpg'
copyProtection:
    blockSelection: true
    blockClipboard: false
    blockContextMenu: true
    blockDevTools: false
---

★本博文仅讲述ARG流程解密的过程，至于故事...。我哪有时间去分析呢，写的一般。请见谅
# 初见
视频讲述顺序按照发布时间排列，这个帖子主要写第一个账号的解密
#### 视频一
2022年5月，b站用户[s1s1s2s2](https://b23.tv/fwEYtse)发布了一期[视频](https://b23.tv/9CeO3tX)(如图)

![p1][1]

这期视频标题为

> “6KKr6ZOB6ZO+5omA56aB6ZSi55qE5aWz5Lq6”

使用baes64解码后标题为

> “被铁链所禁锢的女人”

视频内容是类似老式放映机的字幕过场，字幕内容如下（富文字效果与视频内一致）：

> <u>这是我唯一能将这件事情告诉世人的办法了</u>
> 请你拨开**右侧的迷雾**，向着**残酷进发**
> 虽然这改变不了许多事实，但是我仍希望你能够见证
> **去见证一场并不多见的悲剧**

（我发现markdown的标准语法不支持下划线，html标签也不行，像上面这个html标签一样没效果）

这期视频作为ARG的开端，是介个账号最早的视频，作为媒介引导玩家去了解这个故事。起到了引发读者的阅读兴趣，制造好奇的作用(?
#### 视频二
接着是第二期[视频](https://www.bilibili.com/video/BV1B34y177ug)

![p2][2]
（%u5C11%u5973%u6B7B%u4EA1%u7684%u4E8B%u5B9E%u5DF2%u662F%u677F%u4E0A%u9489%u9489）

不演了，就是一个谜题，让我们来看看是怎么解的⑧~

视频标题用%分割出13个unicode字符，将这些对应的字符码找出来就是一句话

> 少女死亡的事实已是板上钉钉

视频画面救只有故障图，所以谜题救藏在了音频里哟~

利用音频处理，将视频的音频进行反转处理，如何然后就是听力考试咯

音频一直在重复同一段内容

> 15706
> 人类就是如此的可悲
> 奸诈（重复破损音）*n
> 68262

（听那像被人电了一般的“奸诈”我听成了“煎炸”，无意冒犯）

两段数字拼起来是b站用户“[楚楚想要吃蛋糕]()”的UID，这就是通往这个悲剧故事的密钥啦~

我会有新的一个帖子来写这个账号的内容，现在进入下一个视频

#### 视频四
![p3][3]
[视频链接](https://www.bilibili.com/video/BV1B34y177ug)

这个就很简单啦，在视频的第11秒处闪过一个二维码，扫出来是一段字符

> MTU3MDY2ODI2Mg==

将这个字符丢进base64的解码器里，解出来还是1570668262这串UID

这个视频就结束了

#### 视频五

[ 彼 女 の こ と](https://www.bilibili.com/video/BV1xe4y1R7Qx)

这视频是虚拟歌姬唱歌呢，标题翻译可能叫“关于她的事”

这个是歌词：

> 再见
> 爸爸和妈妈
> 我呀，即将去到遥远的地方
> 在这之后
> 我的事
> 全部忘掉
> 这样就好了

(白话：我要似了)

所以我们是要在那之前就下她吗？
（看了看时间，2025）
（视频发布时间2022）
嘶，要跨时空救援，救不了（））

### 动态
这个s1s1s2s2的账号动态里也有东西


在第二个视频发布后作者在动态里用base64加密了一首诗（大约是诗）：

> 女孩啊女孩，你真可爱，性格温柔，讨人喜爱。
> 女孩啊女孩，你真可悲，受人侵害，无人理睬。
> 女孩啊女孩，你真可怜，将你埋葬，葬在未来。
> 你的�宫将会孕育大地，你的血液将会滋润万物。
> 我会背负我自己所有的罪过，来这让世上的人们记住你曾来过。

（省略废话....）

最后一项通往ARG的结束，原文：

>你们想要知道的大部分真相都在这串数字里: VUlEOndwd3d0d3dvdW8= 慢点，但是抓紧时间。 q=1，p=0

这个动态的密文先用base64解密在用提示“q=1，p=0”，这个提示表示26键最上方的那9个键对应0-9，键盘上q=1 w=2 .....

就解密出一串数字：2022522979

这个数字也是UID，[账号链接](https://space.bilibili.com/2022522979)

这个账号里有一篇动态，就是这个arg的结局了，我觉得还没完呢！！！但已经没有更多的谜题了，只有分析现在所有的信息来猜剧情了咯咯咯

[不能就这样没了啊啊啊](https://www.bilibili.com/opus/669762766456750136)

接下来要个帖子写这个arg到底讲了个怎样的故事？
![p4][4]

[1]: https://bee-reg-ab.imagency.cn/p/c8ee08a4decb734f776d314497126732.png
[2]: https://bee-reg-ab.imagency.cn/p/ffa77f70b74d5a1e849ae589bac2fd64.png
[3]: https://bee-reg-ab.imagency.cn/p/ff0416edd0ba1d0bce4653a4c9ee4639.png
[4]: https://bee-reg-ab.imagency.cn/p/2eabbffcfa5ed94f100159e7c5af29ad.png
