"""tools/build-design.py - turns the design/ folder into the Design work page.

    python tools/build-design.py

How to fill design/ (the folder itself stays on this computer, see .gitignore):

    design/
      01 Posters/                 a section; the number only sets the order
        about.txt                 optional: a line or two about this section
        02 Tealive PRU-15.png     an image; its name becomes the caption title
        02 Tealive PRU-15.txt     optional: a sentence about that one image
      02 Logos/
        Luma Clothing/            a sub-section: shown as one project inside "Logos"
          about.txt
          logo.png
          wall mockup.jpg

skip.txt inside a folder lists files to leave off the page, one per line (flat
originals of a mockup, for example). A folder called raw is never published.

Images: .png .jpg .jpeg .webp (export .psd / .ai files as PNG or JPG first).
The script writes web-sized copies to assets/design/ and the list the page reads
to js/content/design.data.js. Run it again whenever the folder changes.
"""
import json, os, re, shutil, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'design')
OUT = os.path.join(ROOT, 'assets', 'design')
DATA = os.path.join(ROOT, 'js', 'content', 'design.data.js')
IMG = ('.png', '.jpg', '.jpeg', '.webp')
LATER = ('.psd', '.ai', '.pdf', '.eps', '.svg', '.tif', '.tiff', '.heic')
FULL, THUMB = 2000, 760   # longest side of the big view, width of the grid picture

Image.MAX_IMAGE_PIXELS = None
skipped = []


def order_key(name):
    m = re.match(r'\s*(\d+)', name)
    return (int(m.group(1)) if m else 10**6, name.lower())


def label(name):
    name = os.path.splitext(name)[0]
    name = re.sub(r'^\s*\d+[\s._-]*', '', name)          # "02 Tealive" -> "Tealive"
    return re.sub(r'[_]+', ' ', name).strip() or name


def slug(name):
    s = re.sub(r'[^a-z0-9]+', '-', label(name).lower()).strip('-')
    return s or 'x'


def read_text(path):
    if not os.path.isfile(path):
        return ''
    with open(path, encoding='utf-8-sig', errors='replace') as f:
        return ' '.join(line.strip() for line in f if line.strip())


def save(im, path, size, by_width=False):
    im = im.copy()
    if by_width:
        if im.width > size:
            im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    else:
        im.thumbnail((size, size), Image.LANCZOS)
    im.save(path, 'WEBP', quality=82, method=6)


def images_in(folder, out_dir, web_dir):
    items, used = [], set()
    skip_file = os.path.join(folder, 'skip.txt')
    skip = set()
    if os.path.isfile(skip_file):
        with open(skip_file, encoding='utf-8-sig') as f:
            skip = {line.strip().lower() for line in f if line.strip()}
    for name in sorted(os.listdir(folder), key=order_key):
        path = os.path.join(folder, name)
        ext = os.path.splitext(name)[1].lower()
        if not os.path.isfile(path) or name.lower() in skip:
            continue
        if ext in LATER:
            skipped.append(os.path.relpath(path, SRC) + '  (export it as PNG or JPG)')
            continue
        if ext not in IMG:
            continue
        try:
            im = Image.open(path)
            im.load()
        except Exception as e:  # broken or unsupported file
            skipped.append(os.path.relpath(path, SRC) + '  (' + str(e) + ')')
            continue
        if im.mode in ('P', 'LA') or (im.mode == 'RGBA' and ext != '.png'):
            im = im.convert('RGBA')
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGB')
        base = slug(name)
        while base in used:
            base += '-2'
        used.add(base)
        os.makedirs(out_dir, exist_ok=True)
        save(im, os.path.join(out_dir, base + '.webp'), FULL)
        save(im, os.path.join(out_dir, base + '-t.webp'), THUMB, by_width=True)
        w, h = im.size
        items.append({
            'title': label(name),
            'caption': read_text(os.path.splitext(path)[0] + '.txt'),
            'src': web_dir + '/' + base + '.webp',
            'thumb': web_dir + '/' + base + '-t.webp',
            'w': w, 'h': h,
        })
        if im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 8:
            items[-1]['cut'] = True          # cut out: the page shows it without a picture frame
    return items


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    sections = []
    if os.path.isdir(SRC):
        for sec in sorted(os.listdir(SRC), key=order_key):
            sec_path = os.path.join(SRC, sec)
            if not os.path.isdir(sec_path) or sec.startswith('.') or sec.lower() == 'raw':
                continue
            s_slug = slug(sec)
            web = 'assets/design/' + s_slug
            groups = []
            loose = images_in(sec_path, os.path.join(OUT, s_slug), web)
            if loose:
                groups.append({'title': '', 'about': '', 'items': loose})
            for sub in sorted(os.listdir(sec_path), key=order_key):
                sub_path = os.path.join(sec_path, sub)
                if not os.path.isdir(sub_path) or sub.startswith('.'):
                    continue
                items = images_in(sub_path, os.path.join(OUT, s_slug, slug(sub)), web + '/' + slug(sub))
                if items:
                    groups.append({'title': label(sub), 'about': read_text(os.path.join(sub_path, 'about.txt')), 'items': items})
            if groups:
                sections.append({'title': label(sec), 'slug': s_slug,
                                 'about': read_text(os.path.join(sec_path, 'about.txt')), 'groups': groups})
    else:
        print('No design/ folder yet at', SRC)

    with open(DATA, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Generated by tools/build-design.py from the design/ folder. Do not edit by hand:\n'
                '   change the folder and run the script again. */\n')
        f.write('window.DESIGN = ' + json.dumps({'sections': sections}, ensure_ascii=False, indent=1) + ';\n')

    count = sum(len(g['items']) for s in sections for g in s['groups'])
    print('%d sections, %d images -> assets/design/, js/content/design.data.js' % (len(sections), count))
    for s in sections:
        print('  %s: %s' % (s['title'], ', '.join('%s (%d)' % (g['title'] or 'main', len(g['items'])) for g in s['groups'])))
    if skipped:
        print('Skipped:')
        for line in skipped:
            print('  ' + line)


main()
