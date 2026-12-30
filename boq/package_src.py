# Make the private readable-source package for the owner
import re, zipfile, os
files = ['README.txt', 'shell.html', 'i18n.js', 'dict.txt', 'dict_tr.txt', 'build.py', 'scramble.js', 'package.json', 'boq-takeoff.html', 'app.js.map']
files += [f for f in re.findall(r"\('/\*[A-Z0-9]+\*/','([^']+)'\)", open('build.py').read()) if f != 'i18n.built.js']
# the unit tests of the material-request logic and their two small photos
files += ['tests/' + f for f in sorted(os.listdir('tests')) if f.endswith(('.js', '.py'))] + ['tests/fixtures/' + f for f in sorted(os.listdir('tests/fixtures'))]
out = '../BABY-Engineering-source-PRIVATE-v3.2-2026-12-02.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in files:
        assert os.path.exists(f), f
        z.write(f, 'BABY-Engineering-source/' + f)
print(len(files), 'files ->', out, round(os.path.getsize(out) / 1048576, 2), 'MB')
