// Protected (scrambled) copy of the WEB build, for publishing on GitHub Pages.
//   node scramble_web.js baby-boq-web.html baby-boq-web.pub.html [baby-boq-web.js.map]
// The web build has three inline scripts: (1) supabase-js (MIT, already minified, left as published),
// (2) the storage adapter + sign-in gate, (3) the app. The app goes through scramble.js exactly as in the
// other builds; the adapter + gate is scrambled on its own (self-contained, like the IFC reader copy).
// The map stays private: never publish it.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const TOOLS = path.resolve(process.env.TOOLS || path.join(__dirname, '..', 'tools', 'node_modules'));
const need = m => { try { return require(m); } catch (e) { return require(path.join(TOOLS, m)); } };
const JO = need('javascript-obfuscator');
const [inp, out, mapOut] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node scramble_web.js in.html out.html [map]'); process.exit(1); }
const fail = m => { console.error('SCRAMBLE_WEB FAILED: ' + m); process.exit(1); };
let html = fs.readFileSync(inp, 'utf8');
const S = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (S.length !== 3) fail('expected 3 inline scripts in the web build, found ' + S.length);
if (!/^var supabase=/.test(S[0][1])) fail('script 1 is not the supabase-js bundle');
if (!/WEB_STORE/.test(S[1][1]) || !/WEB_GATE/.test(S[1][1])) fail('script 2 is not the adapter + gate');
const held = [S[0][1], S[1][1]];
// hold scripts 1 and 2 aside (back to front so indexes stay right)
for (const i of [1, 0]) html = html.slice(0, S[i].index) + '<script data-hold="' + i + '"></script>' + html.slice(S[i].index + S[i][0].length);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scrw-')), tin = path.join(tmp, 'in.html'), tout = path.join(tmp, 'out.html');
fs.writeFileSync(tin, html);
cp.execFileSync(process.execPath, [path.join(__dirname, 'scramble.js'), tin, tout].concat(mapOut ? [mapOut] : []), { stdio: 'inherit', env: process.env });
html = fs.readFileSync(tout, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
const gate = JO.obfuscate(held[1], { target: 'browser', seed: 20261216, compact: true, simplify: true, identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false, renameProperties: false, stringArray: true, stringArrayThreshold: 1, stringArrayEncoding: ['base64'],
  stringArrayRotate: true, stringArrayShuffle: true, splitStrings: false, controlFlowFlattening: false, deadCodeInjection: false,
  selfDefending: false, debugProtection: false, disableConsoleOutput: false, unicodeEscapeSequence: false }).getObfuscatedCode();
if (/<\/script/i.test(gate)) fail('scrambled gate contains </script');
const sbNote = '/*! supabase-js 2.119.2 — MIT License — Copyright (c) 2020 Supabase */\n';
const put = { 0: '<script>' + sbNote + held[0] + '</script>', 1: '<script>\n/*! © 2026 Bawar Abbas — B.A.B.Y Engineering. All rights reserved. Proprietary; copying prohibited. */\n' + gate + '\n</script>' };
let n = 0;
html = html.replace(/<script data-hold="(\d)"><\/script>/g, (m, i) => { n++; return put[i]; });
if (n !== 2) fail('could not put the held scripts back');
// the content rule made by build.py: the scripts have changed, so their marks are made again (everything else in the rule stays)
const sha = t => "'sha256-" + require('crypto').createHash('sha256').update(t, 'utf8').digest('base64') + "'";
const marks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => sha(m[1]));
if (marks.length !== 3 || html.includes('\r')) fail('cannot make the marks of the content rule');
let nr = 0;
html = html.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?script-src )(?:'sha256-[^']+' ){3}/, (m, a) => { nr++; return a + marks.join(' ') + ' '; });
if (nr !== 1) fail('the content rule is missing');
if (/sourceMappingURL/.test(html)) fail('a source map reference is left in the page');
fs.writeFileSync(out, html);
console.log('web page scrambled:', Math.round(fs.statSync(inp).size / 1024) + ' KB ->', Math.round(html.length / 1024) + ' KB');
