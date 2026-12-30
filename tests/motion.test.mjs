import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { render } from '../build.mjs'

const read = name => readFileSync(new URL('../' + name, import.meta.url))
const name = 'Motion-Check.html'
const sources = html => JSON.parse(html.match(/^const motionSources=(.*)$/m)[1])

test('standalone preserves all 20 clips in study order and permits offline media only', () => {
  const standalone = render(true)[name]
  const paths = sources(read(name).toString())
  const videos = sources(standalone)
  const code = standalone.match(/<script>([\s\S]*?)<\/script>/)[1]
  const hash = createHash('sha256').update(code).digest('base64')
  assert.ok(standalone.includes("script-src 'sha256-" + hash + "'"))
  assert.ok(standalone.includes("connect-src 'none'"))
  assert.ok(standalone.includes('media-src data: blob:;'))
  assert.equal(videos.length,4)
  for (const [i,row] of videos.entries()) {
    assert.equal(row.length,5)
    for (const [j,video] of row.entries()) {
      const file = 'entries/motion/2026-12-29-revisions/s'+(i+1)+'-r'+j+'.mp4'
      assert.equal(paths[i][j],file)
      assert.ok(video === 'data:video/mp4;base64,' + read(file).toString('base64'), file)
    }
  }
})

test('the Lab links to both modes and names the current download', () => {
  const home = read('index.html').toString()
  const version = JSON.parse(read('package.json')).version
  assert.ok(home.includes('href="Motion-Check.html"'))
  assert.ok(home.includes('href="Motion-Check.html#local"'))
  assert.ok(read('README.md').includes('/releases/download/v'+version+'/'+name+')'))
  assert.ok(read('NOTICE').includes('Motion Check'))
})
