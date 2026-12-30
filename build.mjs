// Offline build. Inputs are relative to this file, independent of the working directory.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const bytes = (name) => readFileSync(new URL(name, import.meta.url))
const read = (name) => bytes(name).toString('utf8').replace(/\r\n?/g, '\n')
const data = (name, type) => 'data:' + type + ';base64,' + bytes(name).toString('base64')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const embed = (obj) => JSON.stringify(obj).replaceAll('<', '\\u003c')
const sha = (s, format) => createHash('sha256').update(s).digest(format)
const entry = 'entries/ignition/2026-12-17-core/'
const sample = (name, file) => ({ name: 'Ignition · ' + name, src: data(file, 'image/png') })

export function render(portable = false) {
  const { version } = JSON.parse(read('package.json'))
  const samples = {
    light: [sample('Bright door', 'media/warm.png'), sample('Cool light', 'media/cool.png')],
    core: [
      sample('Original cutaway', entry + 'original-core.png'),
      sample('Star and gimbal', entry + 'ignition-core.png'),
    ],
  }
  const brand = read('src/brand.css').replace(
    /url\(["'](fonts\/[^"']+)["']\)/g,
    (_, p) => 'url(' + data('src/' + p, 'font/woff2') + ')',
  )
  const notices =
    '<details class="credits"><summary>Credits and licenses</summary><pre tabindex="0">' +
    escape(['NOTICE', 'src/fonts/OFL.txt', 'LICENSE'].map(read).join('\n')) +
    '</pre></details>'
  function page(name, script) {
    const home = name === 'home'
    const policy = [
      "default-src 'none'",
      "script-src 'sha256-" + sha(script, 'base64') + "'",
      "style-src 'unsafe-inline'",
      'img-src ' + (home ? "'self' " : '') + 'data: blob:',
      'font-src data:',
      ...(name === 'motion' ? ["media-src " + (portable ? "" : "'self' ") + "data: blob:"] : []),
      "connect-src 'none'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-src 'none'",
      "worker-src 'none'",
    ].join('; ')
    const fields = {
      policy,
      version,
      notices,
      mark: read('src/signature.html').trim(),
      script,
      style: [brand, read('src/base.css'), read('src/' + name + '.css')].join('\n'),
    }
    return read('src/' + name + '.html').replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!Object.hasOwn(fields, key)) throw Error('Unknown field ' + key)
      return fields[key]
    })
  }
  const makeTool = (examples) =>
    page(
      'check',
      "'use strict'\nconst samples=" +
        embed(examples) +
        '\n' +
        read('src/revision.js') +
        '\n' +
        read('src/formats.js') +
        '\n' +
        read('src/check.js'),
    )
  const tool = makeTool(samples)
  const study = 'entries/presence/2026-12-18-band/'
  const replay = makeTool({
    presence: ['original', 'matched', 'return'].map((name) => ({
      name,
      src: data(study + name + '.png', 'image/png'),
    })),
  })
  // Browsers may ignore a download attribute on a sibling file: URL.
  // A blob preserves the exact standalone download when opening the Lab offline.
  const download =
    'if(location.protocol==="file:"){document.querySelector("[download]").href=URL.createObjectURL(new Blob([' +
    embed(tool) +
    '],{type:"text/html;charset=utf-8"}))}'
  const home = page('home', read('src/home.js') + '\n' + download)
  const rig = 'entries/rig-check/2026-12-19-switch/'
  const measurements = JSON.parse(read(rig + 'measurements.json'))
  const code = read('src/rig.js').replace('{{data}}', () => embed(measurements.cases))
  const fields = {
    signature: read('src/signature.html'),
    styles: brand + '\n' + read('src/base.css'),
    license: escape(['NOTICE', 'src/fonts/OFL.txt', 'LICENSE'].map(read).join('\n')),
    script: code,
    digest: sha(code, 'base64'),
    joints: measurements.joints.map(p => p.join(',')).join(' '),
    nodes: measurements.joints.map(([x,y]) => '<circle cx="' + x + '" cy="' + y + '" r="14"/>').join(''),
    ...Object.fromEntries(['start','loss','drift'].map(k => [k,data(rig+k+'.webp','image/webp')])),
  }
  const viewer = read('src/rig.html').replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) throw Error('Unknown field ' + key)
    return fields[key]
  })
  const dir = 'entries/motion/2026-12-29-revisions/'
  const studyData = JSON.parse(read(dir+'study.json'))
  const motionSources = studyData.shots.map((shot, i) => shot.ranks.map((_, n) => {
    const path = dir+'s'+(i+1)+'-r'+n+'.mp4'
    return portable ? data(path, 'video/mp4') : path
  }))
  const thumbs = studyData.shots.map((_,i)=>data('media/shot'+(i+1)+'.webp','image/webp'))
  const motion = page('motion', [
    "'use strict'",
    'const motionVersion='+embed(version),
    'const studyData='+embed(studyData),
    'const motionSources='+embed(motionSources),
    'const thumbs='+embed(thumbs),
    read('src/transport.js'), read('src/motion.js')
  ].join('\n'))
  return {
    'Motion-Check.html': motion,
    'Frame-Check.html': tool, 'index.html': home, [study + 'Presence.html']: replay,
    [rig + 'Rig-Check.html']: viewer,
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const standalone = process.argv[2] === '--standalone'
  const pages = render(standalone)
  if (standalone) {
    const html = pages['Motion-Check.html']
    writeFileSync(process.argv[3], html, {flag:'wx'})
    console.log(process.argv[3], Buffer.byteLength(html), sha(html, 'hex'))
  } else for (const [name, html] of Object.entries(pages)) {
    writeFileSync(new URL(name, import.meta.url), html)
    console.log(name, Buffer.byteLength(html), sha(html, 'hex'))
  }
}
