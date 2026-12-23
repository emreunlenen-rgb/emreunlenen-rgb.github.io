import re, sys, zipfile, pathlib
for path in sys.argv[1:]:
    print('===', path, '===')
    with zipfile.ZipFile(path) as z:
        slides = sorted(n for n in z.namelist() if n.startswith('ppt/slides/slide') and n.endswith('.xml'))
        for i, name in enumerate(slides, 1):
            xml = z.read(name).decode('utf-8', errors='replace')
            texts = re.findall(r'<a:t>([^<]*)</a:t>', xml)
            texts = [t for t in texts if t.strip()]
            print(f'-- slide {i} ({name}) --')
            for t in texts:
                print(' ', t)