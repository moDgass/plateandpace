import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = name => readFileSync(new URL('./'+name, import.meta.url))
const hash = (name, alg='sha256', encoding='hex') => createHash(alg).update(read(name)).digest(encoding)
const html = read('index.html').toString()
const files = new Set()
const next = html.replace(/(src|href)="((?:assets\/)?[\w.-]+\.(?:js|css))(?:\?v=[0-9a-f]+)?"(?: integrity="[^"]*")?/g,
  (_, attr, name) => {
    assert(!files.has(name), 'Duplicate '+name)
    files.add(name)
    return `${attr}="${name}?v=${hash(name).slice(0,12)}" integrity="sha384-${hash(name,'sha384','base64')}"`
  })
assert.equal(files.size, html.match(/<script |<link rel="stylesheet"/g).length)
for (const name of ['app.js','model.js','compare.js','guides.js','style.css','assets/nutrition.js']) assert(files.has(name))
const snapshot = JSON.parse(read('assets/menu-update.json'))
assert.equal(snapshot.build, hash('assets/nutrition.js').slice(0,12))
assert(next.includes('Menus checked '+snapshot.completed.slice(0,10)))
for (const name of ['assets/products.js','assets/zxing.min.js','favicon.svg',...Array.from(read('style.css').toString().matchAll(/url\((assets\/[^)]+)\)/g), m=>m[1])]) assert(read(name).length>0)
if (process.argv.includes('--update')) writeFileSync(new URL('./index.html',import.meta.url), next)
else assert(next===html, 'Run node integrity.mjs --update to refresh index.html')
console.log('Verified', files.size, 'script and style references and menu build', snapshot.build)
