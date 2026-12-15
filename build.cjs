const fs = require('fs'),
  esbuild = require('esbuild'),
  zip = require('fflate')
const out = process.argv[2] || 'dist'
fs.mkdirSync(out, { recursive: true })
const read = (f) => fs.readFileSync(f, 'utf-8')
let html = read('page.html')
  .replace('/*STYLES*/', () => read('src/ui/styles.css'))
  .replace(/FONT\(([^)]+)\)/g, (_, f) =>
    fs.readFileSync('node_modules/@fontsource/' + f + '.woff2').toString('base64'),
  )
  .replace('/*GAME*/', () =>
    esbuild
      .buildSync({
        entryPoints: ['src/main.ts'],
        bundle: true,
        minify: true,
        write: false,
        legalComments: 'inline',
      })
      .outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  )
html = html.replace(
  '</html>',
  () =>
    '<\x21--\n' +
    read('node_modules/three/LICENSE') +
    read('node_modules/@fontsource/barlow/LICENSE') +
    '\n--></html>',
)
fs.writeFileSync(out + '/index.html', html)
const files = {}
const sources = [
  '.gitignore',
  '.prettierrc.json',
  'package.json',
  'tsconfig.json',
  'build.cjs',
  'README.md',
  'page.html',
  'scripts/collision.test.mjs',
  ...fs.readdirSync('src', { recursive: true }).map((f) => 'src/' + f.replaceAll('\\', '/')),
]
if (fs.existsSync('package-lock.json')) sources.push('package-lock.json')
for (const file of sources) if (fs.statSync(file).isFile()) files[file] = fs.readFileSync(file)
fs.writeFileSync(out + '/Nagi-source.zip', zip.zipSync(files))
const bundle = {
  'index.html': fs.readFileSync(out + '/index.html'),
  'Nagi-source.zip': fs.readFileSync(out + '/Nagi-source.zip'),
  'README.md': files['README.md'],
}
for (const name of ['Kai-R.glb', 'Sable-4.glb', 'Aero-600.glb', 'Ridge-250.glb']) {
  if (fs.existsSync(out + '/' + name)) bundle[name] = fs.readFileSync(out + '/' + name)
}
fs.writeFileSync(out + '/Nagi-Island.zip', zip.zipSync(bundle))
fs.writeFileSync(out + '/README.md', files['README.md'])
