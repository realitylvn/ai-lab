import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Decode an anonymous ballot into stage order, starting at the original.
export function decode({ order, votes }) {
  if (typeof order !== 'string' || [...order].sort().join('') !== '01234')
    throw Error('Expected a permutation of 01234')
  if (!Array.isArray(votes) || votes.length !== 4) throw Error('Expected four criteria')
  return votes.map((vote) => {
    if (!/^[A-E](?:[=>][A-E]){4}$/.test(vote) || new Set(vote.match(/[A-E]/g)).size !== 5)
      throw Error('Rank each of A through E once')
    const positions = []
    let place = 1
    for (const group of vote.split('>')) {
      const tied = group.split('=')
      for (const letter of tied) {
        const stage = Number(order['ABCDE'.indexOf(letter)])
        positions[stage] = place + (tied.length - 1) / 2
      }
      place += tied.length
    }
    return positions
  })
}

const mean = (xs) => xs.reduce((sum, x) => sum + x, 0) / xs.length
const stageMeans = (rows) => rows[0].map((_, i) => mean(rows.map((row) => row[i])))

// A positive change in rank number means the newer version placed lower.
export function verdict(a, b) {
  if (a * b <= 0 || Math.abs(mean([a, b])) < 0.5) return 'unresolved'
  return a < 0 ? 'gain' : 'loss'
}

export function score({ shots }) {
  const results = shots.map(({ name, ballots }) => {
    if (ballots.length !== 2 || ballots[0].order !== [...ballots[1].order].reverse().join(''))
      throw Error('Expected two opposite viewing orders')
    const judges = ballots.map((ballot) => stageMeans(decode(ballot)))
    const ranks = stageMeans(judges)
    const steps = ranks.slice(1).map((_, i) =>
      verdict(...judges.map((judge) => judge[i + 1] - judge[i])),
    )
    return { name, ranks, steps, verdict: steps.at(-1) }
  })
  return { shots: results, means: stageMeans(results.map((s) => s.ranks)) }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const input = JSON.parse(readFileSync(new URL('rankings.json', import.meta.url), 'utf8'))
  console.log(JSON.stringify(score(input), null, 2))
}
