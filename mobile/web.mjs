// Puts together what goes into the app (www): the files the website serves, as they are, and phone.js beside them.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const www = new URL('www/', import.meta.url);
rmSync(www, { recursive: true, force: true });
mkdirSync(www);
for (const name of ['assets', 'css', 'fonts', 'icons', 'js', 'vendor', 'manifest.webmanifest', 'LICENSE', 'COPYRIGHT']) cpSync(new URL(name, root), new URL(name, www), { recursive: true });
cpSync(new URL('phone.js', import.meta.url), new URL('js/phone.js', www));
cpSync(new URL('old.html', import.meta.url), new URL('old.html', www));

const html = readFileSync(new URL('index.html', root), 'utf8');
// (the app's files come with it: a service worker would only keep old ones. This has to be gone before main.js looks for it)
const first = '<script>delete Navigator.prototype.serviceWorker</script>\n';
const last = '<script type="module" src="js/phone.js"></script>\n';
const out = html.replace(/<head>\n?/, (m) => m + first).replace('</body>', last + '</body>');
if (!out.includes(first) || !out.includes(last)) throw new Error('index.html: no place for phone.js');
writeFileSync(new URL('index.html', www), out);
