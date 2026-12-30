import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decode, score, verdict } from '../entries/motion/2026-12-29-revisions/score.mjs'

const root = new URL('../entries/motion/2026-12-29-revisions/', import.meta.url)
const read = (file) => readFileSync(new URL(file, root))
const rankings = JSON.parse(read('rankings.json'))
const study = JSON.parse(read('study.json'))

test('anonymous ballots assign midranks and reject duplicate candidates', () => {
  const votes = Array(4).fill('A=B>C>D=E')
  assert.deepEqual(decode({ order: '42031', votes })[0], [3, 4.5, 1.5, 4.5, 1.5])
  assert.throws(() => decode({ order: '01234', votes: Array(4).fill('A>B>C>D>D') }))
  assert.throws(() => decode({ order: '01233', votes }))
})

test('adjacent versions need strict agreement and at least half a pooled rank', () => {
  assert.equal(verdict(-0.25, -0.75), 'gain')
  assert.equal(verdict(0.25, 0.75), 'loss')
  assert.equal(verdict(1, 0), 'unresolved')
  assert.equal(verdict(-2, 0.25), 'unresolved')
  assert.equal(verdict(-0.25, -0.5), 'unresolved')
})

test('published motion ranks and outcomes replay from all eight ballots', () => {
  const { shots, means } = score(rankings)
  assert.equal(shots.length, 4)
  assert.equal(study.shots.length, 4)
  assert.deepEqual(means, study.means)
  for (const [i, { name, ranks, verdict }] of shots.entries()) {
    const expected = study.shots[i]
    assert.equal(name, expected.name)
    assert.deepEqual(ranks, expected.ranks)
    assert.equal(verdict, expected.verdict)
    for (let j = 0; j < ranks.length; j++) {
      const clip = read('s' + (i + 1) + '-r' + j + '.mp4')
      assert.equal(clip.toString('ascii', 4, 8), 'ftyp')
      assert.ok(clip.length < 5_000_000)
    }
  }
  assert.deepEqual(shots.map((s) => s.verdict), ['unresolved', 'loss', 'unresolved', 'gain'])
})
