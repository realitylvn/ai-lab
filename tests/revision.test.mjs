import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { measureStills } from '../entries/presence/2026-12-18-band/measure.mjs'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url))
const code = read('src/revision.js').toString()
const api = runInNewContext(code + '\n;({measure,parsePlan})')
test('restore binds marks to the original and rejects stale or malformed input', () => {
  const r = { x: 0, y: 0, w: 2, h: 1 }
  const p = {
    format: 'Frame Check revision 1',
    original: 'fixture',
    dimensions: [3, 1],
    question: 'keep?',
    note: '',
    target: r,
    protected: null,
  }
  const restore = (changes) => api.parsePlan({ ...p, ...changes }, 'fixture', 3, 1)
  assert.equal(restore({}).box.w, 2)
  assert.equal(restore({ protected: r }).guard.y, 0)
  for (const changes of [
    { original: 'other' },
    { dimensions: [2, 1] },
    { protected: { ...r, x: -1 } },
    { target: { ...r, h: 0.2 } },
    { target: { ...r, x: 2 } },
    { note: 7 },
    { note: 'a'.repeat(12001) },
  ])
    assert.throws(() => restore(changes))
})
test('counts use native coordinates across tile boundaries with an overlapping guard', () => {
  const fixture = runInNewContext(
    code +
      '\n;getPatch=(data,x,y,w,h)=>({getContext:()=>({getImageData:()=>({data:data.slice(4*x,4*(x+w))})})});measure',
  )
  const a = new Uint8Array(513 * 4),
    b = a.slice()
  b[0] = 1
  b[4 * 510 + 3] = 22
  b[4 * 511 + 1] = 2
  b[4 * 512 + 2] = 75
  const result = fixture(a, b, 513, 1, { x: 511, y: 0, w: 2, h: 1 }, { x: 0, y: 0, w: 512, h: 1 })
  assert.deepEqual(JSON.parse(JSON.stringify(result)), {
    target: { pixels: 2, changed: 2, aboveOne: 2, max: 75 },
    protected: { pixels: 512, changed: 2, aboveOne: 1, max: 2 },
    outside: { pixels: 511, changed: 1, aboveOne: 0, max: 1 },
  })
  assert.equal(fixture(a, a, 513, 1, { x: 0, y: 0, w: 1, h: 1 }, null).protected, null)
})
test('Presence contains the three exact review stills and reproduces the readings', () => {
  const dir = 'entries/presence/2026-12-18-band/'
  const demo = read(dir + 'Presence.html').toString()
  for (const name of ['original', 'matched', 'return'])
    assert.ok(demo.includes(read(dir + name + '.png').toString('base64')))
  const [base, gain, uniform, shaped] = measureStills()
  assert.deepEqual(
    [base.mean, gain.mean, uniform.mean, shaped.mean],
    [81.902, 151.448, 88.895, 88.996],
  )
  assert.deepEqual([uniform.spread, shaped.spread], [0.91, 127.77])
  for (const row of [uniform, shaped])
    assert.deepEqual([row.marked, row.markedOverOne, row.eyeOverOne], [3566, 3566, 0])
  assert.deepEqual([uniform.eye, shaped.eye], [3, 35])
})
