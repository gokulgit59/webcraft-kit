"""Check a built static site before it goes live. It reads files only; nothing is requested from the network.

python check_build.py dist [--max-kb 500] [--spa]
--spa: the pages are drawn by scripts, so do not require #anchors to be in the HTML.
Exit code 0: no failures. 1: something failed. 2: not a folder with an HTML page.
"""
import argparse
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

SECRETS = [
    ('a private key', r'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----'),
    ('an AWS access key', r'\bAKIA[0-9A-Z]{16}\b'),
    ('a GitHub token', r'\bgh[pousr]_[A-Za-z0-9]{36,}\b'),
    ('a secret API key', r'\b(?:sk_live_|sk-ant-|sk-proj-)[A-Za-z0-9_-]{16,}'),
    ('a Supabase secret key', r'\bsb_secret_[A-Za-z0-9_-]{16,}'),
]
TEXT = ('.html', '.js', '.mjs', '.css', '.json', '.txt', '.xml', '.map', '.svg', '.env')


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.refs, self.ids, self.meta, self.title, self.lang, self.icon, self._in_title = [], set(), {}, '', '', False, False

    def handle_starttag(self, tag, attrs):
        a = {k: v or '' for k, v in attrs}
        if tag == 'html':
            self.lang = a.get('lang', '')
        if tag == 'title':
            self._in_title = True
        if a.get('id'):
            self.ids.add(a['id'])
        if tag == 'a' and a.get('name'):
            self.ids.add(a['name'])
        if tag == 'meta':
            self.meta[(a.get('name') or a.get('property', '')).lower()] = a.get('content', '')
        if tag == 'link' and 'icon' in a.get('rel', '').split():
            self.icon = True
        for key in ('href', 'src', 'poster'):
            if a.get(key) and not (tag == 'link' and a.get('rel') in ('preconnect', 'dns-prefetch', 'canonical')):
                self.refs.append(a[key])
        for part in a.get('srcset', '').split(','):
            if part.strip() and not part.strip().startswith('data:'):
                self.refs.append(part.split()[0])

    def handle_endtag(self, tag):
        if tag == 'title':
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def target(root, page_dir, ref):
    """The file a reference points to, None when it is not a file of this site."""
    parts = urlsplit(ref.strip())
    if parts.scheme or parts.netloc or not parts.path:
        return None
    path = unquote(parts.path)
    base = root if path.startswith('/') else page_dir
    return os.path.normpath(os.path.join(base, path.lstrip('/')))


def exists(path):
    return os.path.isfile(path) or os.path.isfile(os.path.join(path, 'index.html')) or os.path.isfile(path + '.html')


def check(root, max_kb, spa):
    results = []
    add = lambda level, name, where, note: results.append({'level': level, 'check': name, 'file': where, 'note': note})
    pages = 0
    for folder, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in ('node_modules', '.git')]
        for name in sorted(names):
            path = os.path.join(folder, name)
            rel = os.path.relpath(path, root).replace(os.sep, '/')
            size = os.path.getsize(path)
            if name == '.env' or name.startswith('.env.'):
                add('fail', 'env-file', rel, 'an environment file is in the build')
            if name.endswith('.map'):
                add('warn', 'source-map', rel, 'publishes your source; meant?')
            if size > max_kb * 1024:
                add('warn', 'large-file', rel, f'{size // 1024} KB, over {max_kb} KB')
            if not (name.endswith(TEXT) or name.startswith('.env')):
                continue
            with open(path, encoding='utf-8', errors='replace') as f:
                text = f.read()
            for label, pattern in SECRETS:
                if re.search(pattern, text):
                    add('fail', 'secret', rel, f'looks like {label}')  # the value is not printed
            if name.endswith(('.html', '.js', '.mjs', '.css')) and re.search(r'https?://(localhost|127\.0\.0\.1)(:\d+)?/', text):
                add('warn', 'localhost', rel, 'holds a localhost address')
            if name.endswith('.css'):
                for ref in re.findall(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)', text):
                    to = target(root, folder, ref)
                    if to and not ref.startswith('#') and not exists(to):
                        add('fail', 'broken-link', rel, f'url({ref}) is not in the build')
            if not name.endswith('.html'):
                continue
            pages += 1
            page = Page()
            page.feed(text)
            if not page.title.strip():
                add('fail', 'title', rel, 'no title')
            if not page.lang:
                add('fail', 'lang', rel, 'no lang on the html element')
            if 'viewport' not in page.meta:
                add('fail', 'viewport', rel, 'no viewport meta')
            for ref in page.refs:
                if ref.startswith('#'):
                    if not spa and ref[1:] and unquote(ref[1:]) not in page.ids and ref != '#top':
                        add('fail', 'anchor', rel, f'{ref} has no target on the page')
                    continue
                to = target(root, folder, ref)
                if to and not exists(to):
                    add('fail', 'broken-link', rel, f'{ref} is not in the build')
            if rel == 'index.html':
                if not page.meta.get('description'):
                    add('fail', 'description', rel, 'no meta description')
                image = page.meta.get('og:image', '')
                if not image:
                    add('warn', 'share-image', rel, 'no og:image: a shared link shows no picture')
                elif not urlsplit(image).scheme:
                    add('fail', 'share-image', rel, 'og:image must be a full https address')
                elif not exists(os.path.join(root, urlsplit(image).path.lstrip('/'))):
                    add('warn', 'share-image', rel, 'the og:image file is not in the build: open the address')
                if not page.icon and not os.path.isfile(os.path.join(root, 'favicon.ico')):
                    add('warn', 'icon', rel, 'no tab icon')
    if pages and not os.path.isfile(os.path.join(root, '404.html')):
        add('warn', 'not-found-page', '404.html', 'no page of your own for a wrong address')
    return pages, results


def main(argv=None):
    p = argparse.ArgumentParser(prog='check_build.py')
    p.add_argument('folder')
    p.add_argument('--max-kb', type=int, default=500)
    p.add_argument('--spa', action='store_true')
    p.add_argument('--json', action='store_true')
    opt = p.parse_args(argv)
    pages, results = check(os.path.abspath(opt.folder), opt.max_kb, opt.spa) if os.path.isdir(opt.folder) else (0, [])
    if not pages:
        print(f'check_build: no HTML page in {opt.folder}', file=sys.stderr)
        return 2
    failed = sum(r['level'] == 'fail' for r in results)
    if opt.json:
        print(json.dumps({'pages': pages, 'failed': failed, 'results': results}))
    else:
        for r in results:
            print(f"{r['level'].upper():4}  {r['check']}  {r['file']}  {r['note']}")
        print(f'{pages} page(s): ' + (f'FAIL: {failed}' if failed else 'PASS'))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
