// Generates the classic script needed for file:// play without fetch or a server.
// Run with --standalone=PATH to also create a single offline HTML release.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const read = name => readFileSync(join(root, name), 'utf8')
const data = JSON.parse(read('../content/chapters.ko.json'))
if (!data.chapters?.length || !data.sources?.length || !data.endings || !data.epilogue) {
  throw new Error('Missing chapter, source or ending data')
}
const sources = new Set(data.sources.map(s => s.id))
for (const row of [...data.chapters, data.epilogue]) {
  if (!row.sourceIds?.length || row.sourceIds.some(id => !sources.has(id))) {
    throw new Error('Check source IDs for ' + row.title)
  }
}
for (const chapter of data.chapters) {
  if (!chapter.choices?.some(c => c.lightDelta > 0) ||
      !chapter.choices.some(c => c.lightDelta < 0)) {
    throw new Error('Expected both light changes in ' + chapter.title)
  }
}
if (data.cast) {
  for (const [id, person] of Object.entries(data.cast)) {
    if (!Number.isInteger(person.frame) || person.frame<0 || person.frame>7 ||
        !person.name || !Array.isArray(person.sources) || person.sources.some(id => !sources.has(id))) {
      throw new Error('Invalid cast member '+id)
    }
  }
  for(const chapter of data.chapters) {
    if(!chapter.people?.length || chapter.people.some(person => !data.cast[person.id] ||
        !Number.isFinite(person.x) || person.x<58 || person.x>2342)) {
      throw new Error('Invalid people layout '+chapter.id)
    }
  }
}
const pack = value => JSON.stringify(value).replace(/</g, '\\u003c')
const script = '// Generated from ../content/chapters.ko.json by sync-content.mjs\n' +
  'window.WOLNAM = ' + pack(data) + '\n'
writeFileSync(join(root, 'chapters.js'), script)
console.log('Synced ' + data.chapters.length + ' chapters')
const target = process.argv.find(a => a.startsWith('--standalone='))?.slice(13)
if (target) {
  const images = {}
  const types = {'.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg',
    '.ogg':'audio/ogg', '.mp3':'audio/mpeg', '.wav':'audio/wav', '.woff2':'font/woff2'}
  for (const name of readdirSync(join(root, 'assets'))) {
    const mime = types[extname(name)]
    if (!mime) continue
    images[name] = 'data:' + mime + ';base64,' +
      readFileSync(join(root, 'assets', name)).toString('base64')
  }
  for (const [index] of data.chapters.entries()) {
    const name = 'bg-' + String(index + 1).padStart(2, '0') + '.webp'
    if (!images[name]) throw new Error('Missing ' + name)
  }
  if (!images['player-atlas.webp']) throw new Error('Missing player atlas')
  if (data.cast && !images['npc-atlas.webp']) throw new Error('Missing NPC atlas')
  let page = read('index.html').replace('<link rel="stylesheet" href="style.css">',
    () => '<style>\n' + read('style.css') + '\n</style>')
  page = page.replace(/<script src="(\w+\.js)"><\/script>/g, (_, name) => {
    const js = name === 'chapters.js'
      ? script + 'window.WOLNAM_FILES = ' + pack(images) + '\n' : read(name)
    return '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>'
  })
  writeFileSync(target, page)
  console.log('Wrote ' + target + ' (' + Math.round(Buffer.byteLength(page)/1024) + ' KiB)')
}
