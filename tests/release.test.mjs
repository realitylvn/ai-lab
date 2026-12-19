import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Script } from 'node:vm'
import { render } from '../build.mjs'

const read = (name) => readFileSync(new URL('../' + name, import.meta.url))
const built = render()
const tool = built['Frame-Check.html']
const home = built['index.html']
const png = (path) => {
  const image = read(path)
  assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a')
  return [image.readUInt32BE(16), image.readUInt32BE(20)]
}

for (const [name, html] of Object.entries(built)) {
  test(name + ' matches source and contains all font notices', () => {
    assert.equal(read(name).equals(Buffer.from(html)), true, 'Rebuild with npm run build')
    assert.ok(Buffer.byteLength(html) < 5_000_000)
    // The homepage also carries the downloadable HTML in its script.
    const style = html.match(/<style>([\s\S]*?)<\/style>/)[1]
    assert.equal(style.match(/data:font\/woff2;base64,/g)?.length, 3)
    assert.ok(html.includes('SIL OPEN FONT LICENSE Version 1.1'))
    assert.ok(html.includes('Copyright 2026 RealityLVN'))
    assert.doesNotMatch(html, /\{\{\w+\}\}/)
  })
  test(name + ' has a valid script hash and local resources', () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    assert.equal(scripts.length, 1)
    const code = scripts[0][1]
    new Script(code)
    const hash = createHash('sha256').update(code).digest('base64')
    assert.ok(html.includes("script-src 'sha256-" + hash + "'"))
    assert.ok(html.includes("connect-src 'none'"))
    assert.doesNotMatch(html, /(?:src|href|action)=["'](?:https?:)?\/\/|@import|url\(["']?https?:/i)
    assert.doesNotMatch(
      code,
      /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|indexedDB)\b/,
    )
  })
}
test('offline download reconstructs the standalone bytes', () => {
  const blob = home.match(/new Blob\(\[(".*?")\],\{type:"text\/html;charset=utf-8"\}/)
  assert.ok(blob)
  assert.equal(JSON.parse(blob[1]) === tool, true)
})
test('both examples contain the exact matched source crops', () => {
  const images = [
    'media/warm.png',
    'media/cool.png',
    ...['original', 'ignition'].map((n) => 'entries/ignition/2026-12-17-core/' + n + '-core.png'),
  ]
  for (const [i, path] of images.entries()) {
    assert.deepEqual(png(path), i < 2 ? [1280, 720] : [536, 512])
    assert.ok(tool.includes('data:image/png;base64,' + read(path).toString('base64')))
  }
  for (const shot of ['housing', 'cutaway', 'detail'])
    assert.deepEqual(png('media/' + shot + '.png'), [1600, 900])
})
test('release links use the current version and local documentation exists', () => {
  const version = JSON.parse(read('package.json')).version
  const readme = read('README.md').toString()
  for (const asset of ['Frame-Check.html', 'Parametric-AI-Lab-' + version + '.zip']) {
    assert.ok(readme.includes('/releases/download/v' + version + '/' + asset + ')'))
  }
  for (const link of readme.matchAll(/\]\((?!https:|#)([^)]+)\)/g)) {
    if (!link[1].endsWith('/')) assert.ok(read(link[1]).length, link[1])
  }
})
