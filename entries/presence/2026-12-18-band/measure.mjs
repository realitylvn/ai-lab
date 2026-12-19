// Recheck the four bundled opaque RGB(A) PNG stills with Node.js 22+.
// This decoder is for these files only. It is not used by Frame Check.
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const read = (name) => readFileSync(new URL(name, import.meta.url))
const spans = JSON.parse(read('rows.json'))
const W = 1280,
  H = 720
function paeth(a, b, c) {
  const p = a + b - c,
    x = Math.abs(p - a),
    y = Math.abs(p - b),
    z = Math.abs(p - c)
  return x <= y && x <= z ? a : y <= z ? b : c
}
function open(name) {
  const input = read(name + '.png')
  assert.equal(input.toString('hex', 0, 8), '89504e470d0a1a0a')
  assert.equal(input.readUInt32BE(16), W)
  assert.equal(input.readUInt32BE(20), H)
  assert(input[24] === 8 && [2, 6].includes(input[25]) && !input[28])
  const channels = input[25] === 2 ? 3 : 4,
    line = channels * W
  const chunks = []
  for (let p = 8; p < input.length;) {
    const end = p + 8 + input.readUInt32BE(p)
    if (input.toString('ascii', p + 4, p + 8) === 'IDAT') chunks.push(input.subarray(p + 8, end))
    p = end + 4
  }
  const raw = inflateSync(Buffer.concat(chunks), { maxOutputLength: (line + 1) * H })
  assert.equal(raw.length, (line + 1) * H)
  const data = Buffer.alloc(H * line)
  for (let y = 0, i = 0, j = 0; y < H; y++) {
    const type = raw[j++]
    assert(type <= 4)
    for (let x = 0; x < line; x++, i++) {
      const a = x >= channels ? data[i - channels] : 0,
        b = y ? data[i - line] : 0,
        c = y && x >= channels ? data[i - line - channels] : 0
      data[i] = raw[j++] + [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][type]
      if (channels === 4 && x % 4 === 3) assert.equal(data[i], 255)
    }
  }
  return (x, y, k) => data[(W * y + x) * channels + k]
}
function quantile(sorted, f) {
  const i = (sorted.length - 1) * f,
    j = Math.floor(i)
  return sorted[j] + (i - j) * (sorted[Math.ceil(i)] - sorted[j])
}
function compare(original, current, x, y, w, h) {
  let exact = 0,
    overOne = 0
  for (let v = y; v < y + h; v++)
    for (let u = x; u < x + w; u++) {
      let d = 0
      for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(original(u, v, k) - current(u, v, k)))
      exact += Number(d > 0)
      overOne += Number(d > 1)
    }
  return [exact, overOne]
}
export function measureStills() {
  const original = open('original')
  return ['original', 'gain', 'matched', 'return'].map((name) => {
    const pixel = name === 'original' ? original : open(name)
    const [marked, markedOverOne] = compare(original, pixel, 228, 114, 110, 196)
    const [eye, eyeOverOne] = compare(original, pixel, 522, 190, 225, 150)
    let sum = 0,
      samples = 0
    const ranges = spans.map((row, i) => {
      const values = []
      for (let j = 0; j < row.length; j += 2)
        for (let x = row[j]; x < row[j + 1]; x++) {
          const y = i + 114
          assert(x >= 228 && x < 338)
          const v = 0.2126 * pixel(x, y, 0) + 0.7152 * pixel(x, y, 1) + 0.0722 * pixel(x, y, 2)
          values.push(v)
          sum += v
          samples++
        }
      assert(values.length >= 10)
      values.sort((a, b) => a - b)
      return quantile(values, 0.9) - quantile(values, 0.1)
    })
    assert.equal(ranges.length, 196)
    assert.equal(samples, 3260)
    const mean = +(sum / samples).toFixed(3),
      spread = +quantile(
        ranges.sort((a, b) => a - b),
        0.5,
      ).toFixed(2)
    return { name, marked, markedOverOne, eye, eyeOverOne, mean, spread }
  })
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.table(measureStills())
