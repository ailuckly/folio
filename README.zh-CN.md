<div align="center">

<img src="icons/icon-192.png" width="96" alt="">

# Folio

**把你的 PDF、EPUB 和文本变成一架看得见、翻得动的书，在浏览器里读。**

[![在线使用](https://img.shields.io/badge/live-demo-1f4a3d)](https://ailuckly.github.io/folio/)
[![Three.js r170](https://img.shields.io/badge/three.js-r170-22324f)](https://threejs.org)
[![无需构建](https://img.shields.io/badge/build-none-c0792a)](#开发)
[![离线可用](https://img.shields.io/badge/works-offline-571f30)](#书只在你手里)
[![许可证：GPL v3](https://img.shields.io/badge/license-GPL--3.0-4a4a55)](LICENSE)
[![欢迎 PR](https://img.shields.io/badge/PRs-welcome-5f6b3a)](#参与贡献)

[在线使用](https://ailuckly.github.io/folio/) · [下载](https://github.com/ailuckly/folio/releases/latest) · [功能](#功能) · [开始使用](#开始使用) · [开发](#开发) · [参与贡献](#参与贡献) · [English](README.md)

</div>

![橡木搁板上的一排布面精装书，选中的一本正面朝外](docs/shelf.jpg)

Folio 把你手头的文件变成书：从书架上抽出来，翻开，一页页读。可以直接在浏览器里用，不用安装；也有 Windows、macOS、Linux 和安卓的安装版。不用注册，书都留在你自己的设备上。

## 功能

### 像纸一样的书页

![捏住页角掀起一页，纸弯过去，落到另一边](docs/turn.webp)

可以捏住页角慢慢掀，也可以在半空把一页按停。纸会弯，影子跟着走，背面的字会隐隐透过来。

### 在书上做笔记

![荧光笔标注和一张打开的便签](docs/read.jpg)

- 钢笔、铅笔、荧光笔和橡皮，支持压感笔
- 用键盘写字：拿着笔点一下纸面就能打字，写出来是手写体；写好的字可以拖到别处
- 荧光笔会顺着文字行走；点一下标注，可以换颜色、复制或删除
- 便签，以及能改名、换颜色的书签
- 导出带标注的 PDF

### 给纯文本好好排版

![四种样式：古腾堡、打字稿、宋刻本、磁青泥金](docs/styles.jpg)

EPUB、TXT 和 Markdown 会排成一本真正的书，有扉页、目录、页眉和脚注。有 7 种常用样式和 12 种古籍样式，会按书的语言和年代出现。剧本和诗歌会保留说话人、分行和行号。TXT 小说会认出分卷和章节，排好目录，书名和作者从开头几行读取。中文书可以排成宋刻本、磁青泥金或民国铅印，竖排，从右往左翻。

### 免费书库

点 **＋ → 免费书库**，可以搜索古腾堡计划、互联网档案馆、Standard Ebooks、维基文库、Perseus 等八个书库，选中的书直接放上书架。

还可以在那里或设置里**添加自己的书库**：Calibre、Calibre-Web、Kavita、Komga 的 OPDS 地址，GitHub 仓库，或者网站上的文件夹。网页版只能读允许网页访问的书库，例如 GitHub；安装版从 1.1 起都能读，包括家里电脑上的书库。

### 布置一间书房

![油灯下正在翻动的一页](docs/night.jpg)

有蜡烛、油灯、台灯、炉火、晴窗、雨窗六种光。墙面和搁板可以换，每本书的布面或皮面、颜色和纸张也能单独调，还可以换上自己的封面图片。

### 还有

- **搜索**书名，或书里的字
- **从右往左的书**：阿拉伯文、希伯来文，以及竖排的中文、日文，按正确的方向打开和翻页
- **转动整本书**，看横着印的地图和表格
- **整理书架**：按作者、首字母、阅读状态，或自己建的书架
- **误删可以撤销**：移除的书能马上放回来
- **中文和英文**界面

## 开始使用

1. 打开 **[ailuckly.github.io/folio](https://ailuckly.github.io/folio/)**。第一次加载要等几秒。
2. 把书拖进页面，或者点右上角的 **＋**。
3. 点一下书就翻开了。滑动、点页边，或捏住页角来翻页。

| 格式 | 显示方式 |
| --- | --- |
| PDF | 按原样显示。扫描件做过文字识别才能搜索。 |
| EPUB | 重新排成书。有 DRM 的打不开。 |
| TXT、Markdown | 重新排成书。中文支持 UTF-8、GBK 和 Big5 编码。 |
| XML（TEI） | 重新排成书。学术版本常用这种格式，比如 Perseus 数字图书馆的文本。 |

<details>
<summary><b>快捷键</b></summary>

<br>

在 Windows 和 Linux 上，把 `⌘` 换成 `Ctrl`。

| 按键 | 作用 |
| --- | --- |
| `←` `→` | 翻页，或在书架上换书 |
| `Enter` / `Esc` | 打开 / 关闭 |
| `Home` / `End` | 到书的开头 / 结尾 |
| `⌘O` | 在书架上添加书 |
| `⌘F` | 搜索 |
| `⌘Z` / `⇧⌘Z` | 撤销 / 重做 |
| `H` `P` `G` `E` | 荧光笔、钢笔、铅笔、橡皮 |
| `B` | 书签 |
| `N` | 便签 |
| `R` | 回到刚才的位置 |
| `+` `−` `0` | 放大、缩小、还原 |
| `T` / `⇧T` | 顺时针 / 逆时针转动书本 |
| `M` | 放大镜 |
| `F` | 全屏 |
| `L` | 灯光与房间 |

</details>

## 安装版

[下载最新版](https://github.com/ailuckly/folio/releases/latest)，支持 Windows、macOS 13 或更新、Linux、安卓 8 或更新。装好后，可以在文件管理器里直接用 Folio 打开 PDF、EPUB、TXT 和 Markdown。安卓平板分屏时，还能把书从旁边的窗口拖进来。

安装包还没有签名，第一次打开时系统会提醒，处理办法写在下载页上。安装版有自己的书架，要把浏览器里的书搬过去，用**设置 → 备份**。

## 书只在你手里

书、笔记和阅读位置都存在浏览器自己的存储里（IndexedDB）。这些内容都不会上传，打开过一次之后断网也能用。只有用免费书库或自己添加的书库时才联网：搜索词和下载请求会发给对应的书库。

这也意味着别处没有副本：清除网站数据，书架就没了，设备之间也不会同步。**设置 → 备份**可以把全部内容存成一个 ZIP，在另一台设备上恢复。

## 浏览器支持

需要 WebGL 2。目前主要在 macOS 的 Chromium 上测试，Safari、Firefox 和手机还没有系统测过，欢迎[反馈](https://github.com/ailuckly/folio/issues)这些环境里的问题。

## 开发

不需要安装依赖，也没有构建步骤，起一个静态服务器就行：

```bash
git clone https://github.com/ailuckly/folio.git
cd folio
python3 -m http.server 8000
```

打开 `http://localhost:8000/?dev`。`?dev` 会跳过离线缓存，改完代码刷新就能看到。如果之前不带 `?dev` 打开过，先清掉这个地址的网站数据。

### 代码结构

原生 JavaScript，ES modules。画面用 [Three.js](https://threejs.org)，PDF 用 [pdf.js](https://mozilla.github.io/pdf.js/) 读取、用 [pdf-lib](https://pdf-lib.js.org) 导出。三个库都放在 `vendor/` 里，不从外部加载任何东西。

```text
index.html            页面和控件
sw.js                 离线缓存
css/app.css           样式
js/
  main.js             入口：场景、镜头、输入、书库状态
  shelf.js            书架；binding.js、stamping.js 负责书的外观
  reader*.js          打开的书；turning.js、bend.js 负责翻页
  lights.js           灯光；lightfield.js 计算光怎样落在书页上
  ink.js              钢笔、铅笔、荧光笔；notes.js、markers.js
  library.js          导入导出；store.js、backup.js
  catalogue.js        免费书库；wikisource.js、ownlib.js（自己的书库）
  ui*.js              界面；lang.js 和 lang/ 负责翻译
  type/               排版引擎：读 EPUB、TXT、Markdown 和 TEI，写出 PDF
desktop/              Windows、macOS、Linux 安装版（Electron）
mobile/               安卓安装版（Capacitor）
releases/             更新说明，以及怎样发布新版本
```

### 部署

把整个目录放到任何静态托管上即可，例如 GitHub Pages。离线功能需要 HTTPS。

发布改动之前，要手动更新 `sw.js`：`FILES` 是离线缓存的文件清单，`VERSION` 是版本号。`VERSION` 不变，老访客会一直看到旧文件。

## 参与贡献

欢迎报告问题、提想法和提交 PR。

- **报告问题：** [新建 issue](https://github.com/ailuckly/folio/issues/new)，写上浏览器、系统和操作步骤。最好附上截图和文件类型，但请不要上传你无权分享的书。
- **提交代码：** 一个 PR 只做一件事。项目没有自动化测试，请写明你试过什么、用的哪个浏览器。
- **翻译界面：** 照着 `js/lang/zh.js` 写一份对照表，再到 `js/lang.js` 里登记。没翻译的词会显示英文。

## 这个版本加了什么

**新增：** 中文界面、便签、能换颜色的书签列表、全屏阅读、转动书本。

**修复：**

- 中文、日文可以正常搜索、选词和复制
- TXT 中文小说能认出章节、书名和作者
- 书脊和封面能正确显示阿拉伯文、希伯来文、印地文和泰文
- 阿拉伯文、希伯来文书里的日期、小数和英文段落顺序正确
- 能认出从右往左读的扫描件和竖排 PDF
- 处理了部分显卡上书页变黑的问题

其中大部分也[提交给了原项目](https://github.com/proclus381/folio/pulls?q=is%3Apr+author%3Aailuckly)。更早的两个修复（导出加密 PDF、恢复备份后标注对得上文字）已经被原项目收录。原项目的新版本会合并到这里，最近一次是 2026 年 12 月 27 日的版本。

## 致谢与许可

Folio 的原作者是 [proclus381](https://github.com/proclus381/folio)，以 [GNU 通用公共许可证第 3 版](LICENSE)发布。这个版本由 [ailuckly](https://github.com/ailuckly) 自 2026 年 12 月起修改，采用同一许可证。

第三方库、字体和书目数据按各自的许可证，见 [COPYRIGHT](COPYRIGHT)。
