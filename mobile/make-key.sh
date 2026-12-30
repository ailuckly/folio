#!/bin/sh
# Makes the key the Android releases are signed with, and gives it to GitHub's workflow. Run once, by the maintainer.
set -eu
REPO=ailuckly/folio
KEY="${1:-$HOME/folio-android-release.jks}"
[ -e "$KEY" ] && { echo "已经有钥匙了，不会覆盖：$KEY  (There is a key already.)"; exit 1; }
command -v keytool >/dev/null || { echo '需要先安装 Java 21  (Java is needed.)'; exit 1; }
gh auth status >/dev/null 2>&1 || { echo '需要先运行 gh auth login'; exit 1; }

trap 'stty echo 2>/dev/null || true' EXIT INT TERM
stty -echo
printf '给钥匙设一个密码，至少 12 位 (a password, 12 characters or more): '; read -r PASS; echo
printf '再输入一次 (once more): '; read -r AGAIN; echo
stty echo
[ "$PASS" = "$AGAIN" ] || { echo '两次输入不一样 (They differ.)'; exit 1; }
[ "${#PASS}" -ge 12 ] || { echo '密码太短 (Too short.)'; exit 1; }

export PASS
umask 077
keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -alias folio -keyalg RSA -keysize 4096 -validity 36500 \
  -dname 'CN=Folio, O=ailuckly' -storepass:env PASS -keypass:env PASS
base64 < "$KEY" | tr -d '\n' | gh secret set FOLIO_KEYSTORE_BASE64 --repo "$REPO"
printf %s "$PASS" | gh secret set FOLIO_KEY_PASSWORD --repo "$REPO"
echo
echo "好了。请把这个文件和密码各备份一份，丢了就没法再更新：$KEY"
echo 'Done. Keep a copy of that file and of the password: without them there are no more updates.'
