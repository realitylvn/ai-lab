function controls(key, update) {
  const buttons = [...document.querySelectorAll('[data-' + key + ']')]
  for (const btn of buttons)
    btn.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === btn))
      update(btn.dataset[key])
    }
}
const shots = {
  cutaway: ['Cell cutaway', 'Exposed turbine blades inside the Ignition cell'],
  housing: ['Outer shell', 'The cell housing with a window above the blades'],
  detail: ['Blade detail', 'Curved steel blades and a blue trim ring'],
}
controls('shot', (shot) => {
  const frame = document.getElementById('object')
  frame.src = 'media/' + shot + '.png'
  frame.alt = shots[shot][1]
  document.getElementById('angle').textContent = shots[shot][0]
})
const wipe = document.getElementById('wipe')
const range = document.getElementById('divider')
range.oninput = () => wipe.style.setProperty('--split', range.value + '%')
range.oninput()
// Peak in cm over both sides, rounded to 3 decimals. Neutral displayed as an upper bound.
const readings = { in: [6.461, 9.591, 11.236], zero: [0, 0, 0.000002], out: [6.327, 9.763, 10.893] }
function draw(roll) {
  document.querySelectorAll('.bars div').forEach((bar, i) => {
    const value = readings[roll][i]
    bar.querySelector('i').style.width = (value / 12) * 100 + '%'
    bar.querySelector('output').textContent = roll === 'zero' ? '<0.001' : value.toFixed(3)
  })
}
controls('roll', draw)
draw('in')
