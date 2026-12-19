import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { crc32 } from 'node:zlib'

// Exercise the classic browser script in isolation, with native Blob and UTF-8 support.
const source = readFileSync(new URL('../src/formats.js', import.meta.url), 'utf8')
const { validate, archive, utf8 } = runInNewContext(source + '\n;({validate,archive,utf8})', {
  Blob,
  TextEncoder,
})
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)

test('rejects malformed headers, zero dimensions and oversize PNGs before decoding', () => {
  assert.throws(() => validate(new ArrayBuffer(3)), /valid/)
  const png = readFileSync(new URL('../media/warm.png', import.meta.url))
  assert.equal(validate(buffer(png)), 'image/png')
  for (const [w, h] of [
    [0, 1],
    [16385, 2],
    [6000, 4001],
  ]) {
    png.writeUInt32BE(w, 16)
    png.writeUInt32BE(h, 20)
    assert.throws(() => validate(buffer(png)), /megapixels/)
  }
})
test('rejects animation flags in PNG and WebP', () => {
  const png = readFileSync(new URL('../media/warm.png', import.meta.url))
  png.write('acTL', 37)
  const webp = Buffer.alloc(30)
  webp.write('RIFF')
  webp.write('WEBPVP8X', 8)
  webp[20] = 2
  for (const bytes of [png, webp]) assert.throws(() => validate(buffer(bytes)), /animation/)
})
test('crop archive preserves UTF-8, file boundaries, names, checksums and directory offsets', async () => {
  const files = [
    ['brief.txt', utf8('Depth × 2 — 灯')],
    ['A.png', utf8('first')],
    ['B.png', utf8('second')],
  ]
  const zip = Buffer.from(await archive(files).arrayBuffer())
  const end = zip.length - 22
  assert.equal(zip.readUInt32LE(end), 0x06054b50)
  assert.equal(zip.readUInt16LE(end + 10), 3)
  let local = 0,
    central = zip.readUInt32LE(end + 16)
  for (const [name, bytes] of files) {
    assert.equal(zip.readUInt32LE(local), 0x04034b50)
    assert.equal(zip.readUInt32LE(central), 0x02014b50)
    assert.equal(zip.readUInt32LE(central + 42), local)
    assert.equal(zip.readUInt32LE(local + 14), crc32(bytes))
    assert.equal(zip.readUInt32LE(central + 16), crc32(bytes))
    assert.equal(zip.readUInt32LE(local + 18), bytes.length)
    assert.equal(zip.toString('utf8', local + 30, local + 30 + name.length), name)
    assert.equal(zip.toString('utf8', central + 46, central + 46 + name.length), name)
    local += 30 + name.length
    assert.ok(zip.subarray(local, local + bytes.length).equals(bytes))
    local += bytes.length
    central += 46 + name.length
  }
  assert.equal(local, zip.readUInt32LE(end + 16))
  assert.equal(central, end)
})
