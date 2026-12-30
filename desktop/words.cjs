// The menus and messages of the desktop app in Chinese, for a system that is set to it. (The page itself has its own: js/lang.js.)
'use strict';
const { app } = require('electron');

const ZH = {
  File: '文件',
  'Add Books…': '添加书籍…',
  Edit: '编辑',
  Undo: '撤销',
  Redo: '重做',
  Cut: '剪切',
  Copy: '复制',
  Paste: '粘贴',
  'Select All': '全选',
  View: '显示',
  'Full Screen': '全屏',
  'Developer Tools': '开发者工具',
  Window: '窗口',
  Minimize: '最小化',
  Zoom: '缩放',
  Close: '关闭',
  Quit: '退出',
  Help: '帮助',
  'About Folio': '关于 Folio',
  Services: '服务',
  'Hide Folio': '隐藏 Folio',
  'Hide Others': '隐藏其他',
  'Show All': '全部显示',
  'Quit Folio': '退出 Folio',
  'Folio on GitHub': 'GitHub 上的 Folio',
  'The original project': '原项目',
  'Check for Updates…': '检查更新…',
  'Update Automatically': '自动更新',
  'Only the installed app looks for updates.': '安装后的应用才会检查更新。',
  'Folio {0} is ready.': 'Folio {0} 已准备好。',
  'It will be there the next time you open Folio.': '下次打开 Folio 时就是新版。',
  'Folio is already looking for an update.': '正在检查更新。',
  'Folio {0} is the newest version.': 'Folio {0} 已是最新版。',
  'Fetching Folio {0}…': '正在下载 Folio {0}…',
  'Folio {0} is ready: it will be there the next time you open Folio': 'Folio {0} 已准备好，下次打开时生效',
  'Folio {0} is available.': 'Folio {0} 已发布。',
  'You have {0}. Your library stays as it is.': '你现在用的是 {0}。书库不会受影响。',
  Download: '下载',
  Later: '以后再说',
  'Folio couldn’t get the update.': '没能获取更新。',
  'Are you connected to the internet? You can also find the newest version on GitHub.': '请检查网络连接。也可以到 GitHub 下载最新版。',
};

let zh = null;
module.exports = (s, ...v) => {
  zh ??= /^zh/i.test(app.getPreferredSystemLanguages()[0] || app.getLocale());
  return ((zh && ZH[s]) || s).replace(/\{(\d)\}/g, (_, i) => v[i]);
};
