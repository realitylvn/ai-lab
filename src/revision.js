// A single input is an identified original. Blind comparisons remain a separate workflow.
let revision = null
async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join('')
}
function setupRevision(active, demo) {
  revision = active ? { demo, guard: null, comparison: null } : null
  $('center').textContent = 'Mark center'
  $('receive').textContent = 'Open revised frame'
  for (const id of ['testFlat', 'testShape']) $(id).setAttribute('aria-pressed', 'false')
  document.body.classList.toggle('revision', active)
  for (const id of ['single', 'revision']) setVisible(id, active)
  setVisible('blind', !active)
  setVisible('result', false)
  setVisible('tryPasses', demo)
  setVisible('receive', active && !demo)
  setVisible('modes', !active)
  setVisible('planTip', !demo)
  setVisible('savePlan', !demo)
  setVisible('restorePlan', !demo)
  $('returnError').textContent = ''
  $('reason').value = ''
  $('tolerance').checked = false
  $('flagA').textContent = active ? 'Original' : 'A'
  $('flagB').textContent = active ? 'Revision' : 'B'
  showMarks(true)
  if (!active) return
  if (demo) {
    box = { x: 228, y: 114, w: 110, h: 196 }
    revision.guard = { x: 522, y: 190, w: 225, h: 150 }
    $('note').value = 'Does the blue band look lit? Does the eye still draw your attention first?'
  }
  initialQuestion = demo
    ? 'Can the strip read as light without changing the eye?'
    : 'What should change in the next render?'
  $('goal').value = initialQuestion
  $('note').placeholder = 'Describe the change and what needs to stay intact.'
  $('singleTip').textContent = demo
    ? 'Try both returns. Uniform raises the light evenly. Shaped concentrates it in the center. Compare the blue box and check the dashed one.'
    : 'Mark the change in blue. Protect another area with a dashed line. Save your marks before closing the page.'
  title()
}
function showMarks(show) {
  panel.classList.toggle('hideMarks', !show)
  $('overlays').textContent = show ? 'Hide marks' : 'Show marks'
}
function revisionControls() {
  const ready = !!revision?.comparison
  setVisible('protect', !!revision && !ready)
  setVisible('removeGuard', !!revision?.guard && !ready)
  setVisible('overlays', !!revision && !!(box || revision.guard) && !selecting)
  if (!revision) return
  const { guard, demo } = revision
  $('kind').textContent = demo
    ? 'Presence · ' + (revision.label || 'Original')
    : ready
      ? 'Revision review'
      : 'Original'
  $('protect').setAttribute('aria-pressed', String(selecting === 'guard'))
  $('protect').textContent = selecting === 'guard' ? 'Cancel protection' : 'Protect area'
  $('center').textContent = selecting === 'guard' ? 'Protect center' : 'Mark center'
  $('saveCrop').disabled = !box || box.w * box.h > 8000000
  $('savePlan').disabled = !pair[0].fingerprint || !box
  $('restorePlan').disabled = !pair[0].fingerprint
  for (const id of ['exportIntent', 'receive', 'testFlat', 'testShape']) $(id).disabled = !box
  $('hint').textContent = selecting
    ? selecting === 'guard'
      ? 'Drag over the area to protect.'
      : 'Drag over the detail to revise.'
    : ready
      ? 'A is the original. B is the revision. The blue box marks the change.' +
        (guard ? ' The dashed box marks the protected area.' : '')
      : box
        ? (guard ? 'Dashed box protected. ' : 'Use Protect area to check a second detail. ') +
          (box.w * box.h > 8000000
            ? 'Crop exceeds 8 megapixels.'
            : 'Blue box marks the requested change.')
        : 'Mark a change to prepare the brief.'
  if (!ready) $('modeNote').textContent = 'Original'
}
function placeGuard() {
  $('protect').onclick = () => arm(selecting === 'guard' ? false : 'guard')
  $('removeGuard').onclick = () => {
    revision.guard = null
    arm(false)
  }
  $('overlays').onclick = () => showMarks(panel.classList.contains('hideMarks'))
}
function recordPlan() {
  return {
    format: 'Frame Check revision 1',
    original: pair[0].fingerprint,
    dimensions: [W, H],
    question: question(),
    note: $('note').value.trim(),
    target: box,
    protected: revision.guard,
  }
}
function validRect(r, w, h) {
  return (
    !!r &&
    ['x', 'y', 'w', 'h'].every((k) => Number.isSafeInteger(r[k])) &&
    r.x >= 0 &&
    r.y >= 0 &&
    r.w > 0 &&
    r.h > 0 &&
    r.x + r.w <= w &&
    r.y + r.h <= h
  )
}
function parsePlan(data, hash, w, h) {
  if (
    !hash ||
    data?.format !== 'Frame Check revision 1' ||
    data.original !== hash ||
    data.dimensions?.[0] !== w ||
    data.dimensions?.[1] !== h
  )
    throw Error('Open the exact original used for these marks.')
  if (
    typeof data.note !== 'string' ||
    data.note.length > 12000 ||
    typeof data.question !== 'string' ||
    data.question.length > 200 ||
    !validRect(data.target, w, h) ||
    (data.protected !== null && !validRect(data.protected, w, h))
  )
    throw Error('Invalid marks file.')
  const rect = ({ x, y, w, h }) => ({ x, y, w, h })
  return {
    question: data.question,
    note: data.note,
    box: rect(data.target),
    guard: data.protected ? rect(data.protected) : null,
  }
}
function saveRecord(name, data) {
  save(name, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
}
function getPatch(image, x, y, w, h) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d', { alpha: false, willReadFrequently: true })
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  c.drawImage(image, x, y, w, h, 0, 0, w, h)
  return cv
}
function measure(a, b, w, h, target, guard) {
  const make = () => ({ pixels: 0, changed: 0, aboveOne: 0, max: 0 })
  const out = { target: make(), protected: guard ? make() : null, outside: make() }
  const inside = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h
  function count(r, d) {
    r.pixels++
    if (d) r.changed++
    if (d > 1) r.aboveOne++
    if (d > r.max) r.max = d
  }
  // Read original pixel coordinates in bounded tiles. No viewer resampling or overlays.
  for (let y = 0; y < h; y += 512)
    for (let x = 0; x < w; x += 512) {
      const tw = Math.min(512, w - x),
        th = Math.min(512, h - y)
      const [l, r] = [a, b].map((img) => {
        const cv = getPatch(img, x, y, tw, th)
        const bytes = cv.getContext('2d').getImageData(0, 0, tw, th).data
        cv.width = cv.height = 1
        return bytes
      })
      for (let j = 0, i = 0; j < th; j++)
        for (let k = 0; k < tw; k++, i += 4) {
          const d = Math.max(
            Math.abs(l[i] - r[i]),
            Math.abs(l[i + 1] - r[i + 1]),
            Math.abs(l[i + 2] - r[i + 2]),
          )
          count(inside(target, k + x, j + y) ? out.target : out.outside, d)
          if (guard && inside(guard, k + x, j + y)) count(out.protected, d)
        }
    }
  return out
}
function reportCounts() {
  const table = $('readings')
  table.replaceChildren()
  for (const [key, label] of [
    ['target', 'Marked'],
    ['protected', 'Protected'],
    ['outside', 'Outside mark'],
  ]) {
    const row = revision.comparison[key]
    if (!row) continue
    const value = $('tolerance').checked ? row.aboveOne : row.changed
    const div = document.createElement('div'),
      output = document.createElement('output')
    div.textContent = label
    if (key === 'protected') div.className = 'guarded'
    output.textContent =
      value.toLocaleString('en-US') + ' / ' + row.pixels.toLocaleString('en-US') + ' px'
    div.append(output)
    table.append(div)
  }
}
function verdict(v) {
  revision.choice = v
  for (const id of ['keep', 'redo']) $(id).setAttribute('aria-pressed', String(id === v))
  $('saveVerdict').disabled = !v
}
async function compareReturn(item, label) {
  if (!box || loading || drag || !revision) return
  if (
    (revision.choice || $('reason').value) &&
    !confirm('Replace the current return and its decision? Save first if needed.')
  )
    return
  const id = ++loadNumber
  loading = true
  $('returnError').textContent = 'Checking original pixels…'
  try {
    const next = await decode(item)
    if (id !== loadNumber) return
    if (next.image.naturalWidth !== W || next.image.naturalHeight !== H)
      throw Error('Use a revision with the same dimensions as the original.')
    if (!box || drag) throw Error('Finish marking the change first.')
    const readings = measure(pair[0].image, next.image, W, H, box, revision.guard)
    revision.comparison = readings
    revision.label = label
    pair = [pair[0], next]
    editQuestion(false)
    setVisible('draft', false)
    setVisible('result', true)
    setVisible('modes', true)
    $('receive').textContent = 'Try another revision'
    $('intent').textContent = $('note').value.trim()
    $('reason').value = ''
    $('returnError').textContent = ''
    for (const [k, name] of [
      ['testFlat', 'Uniform'],
      ['testShape', 'Shaped'],
    ])
      $(k).setAttribute('aria-pressed', String(label === name))
    $('flagB').textContent = label
    verdict(null)
    reportCounts()
    arm(false)
    if (!revision.viewed || view === 'a') {
      split = 0.5
      mode('b')
      revision.viewed = true
    } else paint()
  } catch (e) {
    if (id === loadNumber) $('returnError').textContent = e.message
  } finally {
    if (id === loadNumber) loading = false
  }
}
function attachRevision() {
  placeGuard()
  $('exportIntent').onclick = () => {
    if (!box) return
    const r = revision.guard
    const text = [
      'Frame Check | Single-frame revision',
      question(),
      W + ' × ' + H + ' px. Coordinates from top left.',
      'Change — ' + regionText(),
      r ? 'Protect — ' + r.w + ' × ' + r.h + ' px at (' + r.x + ', ' + r.y + ').' : '',
      $('note').value.trim(),
      'Return the same camera, framing and dimensions. Flag changes outside the requested area.',
    ]
      .filter(Boolean)
      .join('\n')
    save('Revision.txt', new Blob([text], { type: 'text/plain;charset=utf-8' }))
  }
  $('saveCrop').onclick = () => {
    const { x, y, w, h } = box
    getPatch(pair[0].image, x, y, w, h).toBlob((blob) => {
      if (blob) save('Detail.png', blob)
      else msg('Crop could not be saved. Mark a smaller area.')
    }, 'image/png')
  }
  $('savePlan').onclick = () => {
    if (!box) {
      $('returnError').textContent = 'Mark the change first.'
      return
    }
    saveRecord('Marks.json', recordPlan())
  }
  $('restorePlan').onclick = () => $('planFile').click()
  $('planFile').onchange = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f || !revision || revision.comparison || loading) return
    const id = loadNumber
    try {
      if (f.size > 1000000) throw Error('Marks file exceeds 1 MB.')
      const data = JSON.parse(await f.text())
      if (id !== loadNumber || !revision || revision.comparison) return
      const p = parsePlan(data, pair[0].fingerprint, W, H)
      if (
        (box || revision.guard || $('note').value || question() !== initialQuestion) &&
        !confirm('Replace the current marks and note?')
      )
        return
      box = p.box
      revision.guard = p.guard
      $('goal').value = p.question
      $('note').value = p.note
      $('returnError').textContent = ''
      editQuestion(false)
      showMarks(true)
      arm(false)
    } catch (err) {
      $('returnError').textContent =
        err instanceof SyntaxError ? 'Invalid marks file.' : err.message
    }
  }
  $('receive').onclick = () => $('revisionFile').click()
  $('revisionFile').onchange = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (file) compareReturn({ file, name: file.name }, 'Revision')
  }
  $('testFlat').onclick = () => compareReturn(samples.presence[1], 'Uniform')
  $('testShape').onclick = () => compareReturn(samples.presence[2], 'Shaped')
  $('keep').onclick = () => verdict('keep')
  $('redo').onclick = () => verdict('redo')
  $('tolerance').onchange = reportCounts
  $('saveVerdict').onclick = () => {
    if (!revision.choice) return
    saveRecord('Review.json', {
      ...recordPlan(),
      revision: pair[1].fingerprint,
      pass: revision.label,
      counts: revision.comparison,
      tolerance: Number($('tolerance').checked),
      decision: revision.choice === 'keep' ? 'Keep' : 'Revise',
      reason: $('reason').value.trim(),
    })
  }
  $('reopen').onclick = () => {
    if (loading || !confirm('Return to your original marks? Save the current verdict first.'))
      return
    pair = [pair[0]]
    revision.comparison = null
    revision.label = null
    revision.viewed = false
    $('reason').value = ''
    verdict(null)
    $('returnError').textContent = ''
    $('receive').textContent = 'Open revised frame'
    for (const id of ['testFlat', 'testShape']) $(id).setAttribute('aria-pressed', 'false')
    setVisible('draft', true)
    setVisible('result', false)
    setVisible('modes', false)
    showMarks(true)
    arm(false)
    mode('a')
  }
}
