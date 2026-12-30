"""What stands on a release's page: releases/1.2.0.md with the table of downloads. python3 releases/notes.py 1.2.0 owner/repo"""
import re
import sys
from pathlib import Path

VERSION = re.compile(r'\d+\.\d+\.\d+(-[0-9A-Za-z]+(\.[0-9A-Za-z]+)*)?')


def notes(version, repo, test_key=False):
    if not VERSION.fullmatch(version):
        sys.exit(f'::error::A version looks like 1.0.0, or 1.1.0-beta.1, not {version}')
    page = Path(__file__).parent / f'{version}.md'
    if not page.exists():
        sys.exit(f'::error::releases/{version}.md is missing')
    link = lambda end: f'[Folio-{version}-{end}](https://github.com/{repo}/releases/download/v{version}/Folio-{version}-{end})'
    table = f"""## 下载 Download

| 设备 Device | 文件 File |
| --- | --- |
| Windows 安装版 installer | {link('windows-x64.exe')} |
| Windows 免安装版 portable | {link('windows-x64-portable.exe')} |
| Mac，M1 及更新的芯片，macOS 13 或更新 Apple silicon, macOS 13 or later | {link('mac-arm64.dmg')} |
| Mac，Intel 芯片，macOS 13 或更新 Intel, macOS 13 or later | {link('mac-x64.dmg')} |
| 安卓 8 或更新 Android 8 or later | {link('android.apk')} |
| Linux | {link('linux-x86_64.AppImage')} |
| Debian, Ubuntu | {link('linux-amd64.deb')} |

**第一次打开 The first start**

安装包还没有签名，系统会提醒你。The apps are not signed yet, so your system will warn you.

- **Windows：** 点“更多信息”，再点“仍要运行”。Choose *More info*, then *Run anyway*.
- **Mac：** 先打开一次，再到“系统设置 ▸ 隐私与安全性”点“仍要打开”。Open it once, then choose *Open Anyway* under *System Settings ▸ Privacy & Security*.
- **安卓 Android：** 允许浏览器或文件管理器安装应用。如果提示缺少组件，先更新 Android System WebView。Allow your browser or file manager to install apps. If a part is too old, update Android System WebView.

校验码在 `SHA256SUMS.txt`。每个文件都由 GitHub 从这里的源代码构建，可以用 `gh attestation verify <文件> --repo {repo}` 核对。
Checksums are in `SHA256SUMS.txt`. GitHub built every file from the source here; `gh attestation verify` proves it."""
    if test_key:
        table = f"""> **试用版 Trial build:** 这个安卓包用临时钥匙签名，不能升级到正式版，请不要公开。The Android app is signed with a temporary key and can't be updated to a release. Don't publish it.

{table}"""
    text = page.read_text('utf-8').strip()
    here = '<!-- download -->'
    return (text.replace(here, table, 1) if here in text else f'{text}\n\n{table}') + '\n'


if __name__ == '__main__':
    sys.stdout.write(notes(sys.argv[1], sys.argv[2], '--test-key' in sys.argv))
