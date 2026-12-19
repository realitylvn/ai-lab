// Parse only the image header before decoding. Single-frame stills keep the comparison stable.
function validate(bytes) {
  const v = new DataView(bytes),
    n = v.byteLength
  const str = (i, len) => String.fromCharCode(...new Uint8Array(bytes, i, len))
  const bad = () => {
    throw Error('Choose two valid PNG, JPEG or WebP stills.')
  }
  const motion = () => {
    throw Error('Export one still from each animation before comparing.')
  }
  const size = (w, h) => {
    if (!w || !h || w > 16384 || h > 16384 || w * h > 24000000)
      throw Error('Use stills of up to 24 megapixels and 16,384 pixels per side.')
  }
  if (n < 24) bad()
  if (v.getUint32(0) === 0x89504e47) {
    size(v.getUint32(16), v.getUint32(20))
    for (let i = 8; i + 12 <= n; i += 12 + v.getUint32(i)) {
      if (str(i + 4, 4) === 'acTL') motion()
    }
    return 'image/png'
  }
  if (str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP' && n >= 30) {
    const format = str(12, 4)
    if (format === 'VP8X') {
      if (v.getUint8(20) & 2) motion()
      const u = (i) => v.getUint16(i, true) + (v.getUint8(i + 2) << 16)
      size(1 + u(24), 1 + u(27))
    } else if (format === 'VP8 ') size(v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383)
    else if (format === 'VP8L') {
      const bits = v.getUint32(21, true)
      size((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1)
    } else bad()
    return 'image/webp'
  }
  if (v.getUint16(0) === 0xffd8) {
    for (let i = 2; i + 9 < n;) {
      if (v.getUint8(i++) !== 255) bad()
      while (i < n && v.getUint8(i) === 255) i++
      if (i + 8 >= n) break
      const k = v.getUint8(i++),
        l = v.getUint16(i)
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(k)) {
        size(v.getUint16(i + 5), v.getUint16(i + 3))
        return 'image/jpeg'
      }
      if (l < 2 || k === 218 || k === 217) break
      i += l
    }
  }
  bad()
}

const utf8 = (s) => new TextEncoder().encode(s)
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n >>> 0
})
function archive(files) {
  // Store the two already compressed images and the text in an uncompressed ZIP.
  const body = [],
    dir = []
  let offset = 0,
    sz = 0
  const word = (v) => [v & 255, (v >>> 8) & 255]
  const num = (v) => [...word(v), ...word(v >>> 16)]
  for (const [name, bytes] of files) {
    const n = utf8(name)
    let crc = 0xffffffff
    for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8)
    const fields = [
      ...word(20),
      0,
      0,
      0,
      0,
      0,
      0,
      33,
      0,
      ...num(~crc),
      ...num(bytes.length),
      ...num(bytes.length),
      ...word(n.length),
      0,
      0,
    ]
    const head = new Uint8Array([80, 75, 3, 4, ...fields, ...n])
    const entry = new Uint8Array([
      80,
      75,
      1,
      2,
      20,
      0,
      ...fields,
      0,
      0,
      0,
      0,
      0,
      0,
      ...num(0),
      ...num(offset),
      ...n,
    ])
    body.push(head, bytes)
    dir.push(entry)
    offset += head.length + bytes.length
    sz += entry.length
  }
  const end = new Uint8Array([
    80,
    75,
    5,
    6,
    0,
    0,
    0,
    0,
    ...word(files.length),
    ...word(files.length),
    ...num(sz),
    ...num(offset),
    0,
    0,
  ])
  return new Blob([...body, ...dir, end], { type: 'application/zip' })
}
