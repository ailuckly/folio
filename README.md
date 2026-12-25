<p align="right">中文 | <a href="README.en.md">English</a></p>

# Folio

把你的 PDF、EPUB 和文本变成一架看得见、翻得动的书，在浏览器里读。

**[打开 ailuckly.github.io/folio](https://ailuckly.github.io/folio/)**，不用注册，也不用安装。书只存在你自己的设备上，不会上传。

![书架：布面精装书立在橡木搁板上，选中的一本正面朝外](docs/shelf.jpg)

> 这是 [proclus381/folio](https://github.com/proclus381/folio) 的二次开发版本。书架、翻页、光影和排版引擎都是原作者 proclus381 做的，我在上面加了中文界面、便签、书签列表等功能，也修了一些问题，见[这个版本改了什么](#这个版本改了什么)。

## 能做什么

**翻书。** 纸会弯，影子跟着走，背面的字会隐隐透过来。可以捏住页角慢慢掀，也可以在半空把一页按停。

![油灯下正在翻动的一页](docs/night.jpg)

**做笔记。** 钢笔、铅笔、荧光笔和橡皮，支持压感笔；荧光笔会顺着文字行走。还有便签，和能改名、换颜色的书签。写完可以导出一份带标注的 PDF。

![荧光笔标注和一张打开的便签](docs/read.jpg)

**给纯文本排版。** EPUB、TXT 和 Markdown 会重新排成一本真正的书，有扉页、目录、页眉和脚注。有 6 种常用样式，另有 14 种古籍样式，会按书的语言出现：中文书可以排成宋刻本、磁青泥金或民国铅印，竖排，从右往左翻。

![四种样式：古腾堡、打字稿、宋刻本、磁青泥金](docs/styles.jpg)

**布置房间。** 蜡烛、油灯、台灯、炉火、晴窗、雨窗六种光，墙面和搁板可以换。书的布面或皮面、颜色、纸张也能一本本调。

**还有这些：**

- 搜书名，也能搜书里的字；中文、日文按词选取和复制
- 阿拉伯文、希伯来文的书自动从右往左翻
- 横着印的地图和表格，按 `T` 把整本书转过来看
- 按作者、首字母、阅读状态或自己建的书架来分组
- 整个书架可以备份成一个 ZIP，换设备时再恢复
- 打开过一次之后，断网也能用；可以装到桌面或手机主屏幕

## 怎么用

1. 打开[网页](https://ailuckly.github.io/folio/)。第一次要下载一些素材，等几秒。
2. 把书拖进去，或者点右上角的 **＋**。支持 PDF、EPUB、TXT、Markdown。
3. 点一下书就翻开了。左右滑动、点页边，或捏住页角来翻页。

界面默认跟随系统语言，也可以在设置里换成中文或英文。

| 按键 | 作用 | 按键 | 作用 |
| --- | --- | --- | --- |
| `←` `→` | 翻页，或换书 | `⌘F` | 搜索 |
| `Enter` / `Esc` | 打开 / 关闭 | `⌘Z` / `⇧⌘Z` | 撤销 / 重做 |
| `H` `P` `G` `E` | 荧光笔、钢笔、铅笔、橡皮 | `+` `−` `0` | 缩放 |
| `B` | 书签 | `T` / `⇧T` | 顺时针 / 逆时针转动书本 |
| `N` | 便签 | `M` | 放大镜 |
| `R` | 回到刚才的位置 | `F` | 全屏 |
| `L` | 灯光与房间 | | |

Windows 上把 `⌘` 换成 `Ctrl`。

## 用之前要知道

- **记得备份。** 书和笔记都存在浏览器里，清除网站数据就没了，也不会在设备之间同步。设置里的「备份」可以把全部内容存成一个文件。
- **扫描版 PDF** 如果没做过文字识别，就只有图片，搜不到字。
- **有 DRM 的 EPUB** 打不开，MOBI、AZW3 也不支持。
- 我主要在 Mac 的 Chromium 内核浏览器上测试。Safari、Firefox 和手机没有系统测过，遇到问题欢迎[提 issue](https://github.com/ailuckly/folio/issues)。

## 在自己电脑上运行

不需要安装依赖，也没有构建步骤，起一个静态服务器就行：

```bash
git clone https://github.com/ailuckly/folio.git
cd folio
python3 -m http.server 8000
```

然后打开 `http://localhost:8000/?dev`。直接双击 `index.html` 不行，浏览器不允许本地文件加载模块。

`?dev` 会跳过离线缓存，改完代码刷新就能看到。如果之前不带 `?dev` 打开过，先在浏览器里清掉这个地址的网站数据。

**部署：** 把整个目录放到任何静态托管上即可，例如 GitHub Pages。离线功能需要 HTTPS。

**发布前要更新 `sw.js`：** 里面的 `FILES` 是离线缓存的文件清单，`VERSION` 是版本号。改了代码却没换 `VERSION`，老访客会一直看到旧版。文件头提到的 `tools/build-sw.mjs` 原仓库没有公开，目前得自己改。

## 代码在哪里

原生 JavaScript（ES modules），画面用 [Three.js](https://threejs.org)，PDF 用 [pdf.js](https://mozilla.github.io/pdf.js/) 读、用 [pdf-lib](https://pdf-lib.js.org) 导出。三个库都放在 `vendor/` 里，运行时不连任何外部服务。

| 位置 | 内容 |
| --- | --- |
| `js/main.js` | 入口：场景、镜头、输入、书库状态 |
| `js/shelf.js` `js/binding.js` `js/stamping.js` | 书架、布面和皮面、烫印的书名与花纹 |
| `js/reader*.js` `js/turning.js` `js/bend.js` | 打开的书：视角、翻页、纸的弯曲 |
| `js/lights.js` `js/lightfield.js` | 灯光，以及光落在书页上的样子 |
| `js/ink.js` `js/notes.js` `js/markers.js` | 笔迹、便签、书签条 |
| `js/library.js` `js/store.js` `js/backup.js` | 导入导出、IndexedDB 存储、备份 |
| `js/type/` | 排版引擎：读 EPUB、TXT、Markdown，断行、分页、写出 PDF |
| `js/ui*.js` `css/app.css` | 界面 |
| `js/lang.js` `js/lang/zh.js` | 界面翻译 |

**加一种界面语言：** 照着 `js/lang/zh.js` 写一份对照表，再到 `js/lang.js` 里登记。没翻到的词会显示英文。

## 这个版本改了什么

新增：

- 中文界面
- 便签，以及带名称、颜色和列表的书签
- 全屏阅读
- 转动书本，看横着印的页面
- 阿拉伯文、希伯来文书从右往左翻

修复：

- 中文、日文的搜索、选词和复制
- 加密但不需要密码的 PDF，导出后内容损坏
- 恢复备份后，标注和文字对不上
- 书脊和封面上的阿拉伯文、希伯来文、印地文、泰文
- 阿拉伯文、希伯来文排版时的词序、数字位置，以及书内搜索
- 部分显卡上书页变黑

除了中文界面和全屏，其他大多已经[提交给原项目](https://github.com/proclus381/folio/pulls?q=is%3Apr+author%3Aailuckly)。

## 许可

原项目目前**没有附带开源许可证**，已经有人[询问作者](https://github.com/proclus381/folio/issues/5)，我也在等答复。在那之前，这个仓库同样不能当作可以随意使用或再分发的开源项目；想用里面的代码，请先问原作者。

第三方部分按各自的许可证：Three.js、pdf.js 和 pdf-lib 见 `vendor/` 下的文件，界面字体见 `fonts/`，排版用的字体和断词表见 [`assets/type/LICENSES.txt`](assets/type/LICENSES.txt)。

## 致谢

Folio 由 [proclus381](https://github.com/proclus381) 创作。喜欢这个书架的话，请去给[原项目](https://github.com/proclus381/folio)点一颗星。
