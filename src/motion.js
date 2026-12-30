const $ = id => document.getElementById(id)
const videos = [...document.querySelectorAll('video')]
const tags = [...document.querySelectorAll('figcaption')]
const picks = [...document.querySelectorAll('[data-vote]')]
const pressed = (el, active) => el.setAttribute('aria-pressed', String(active))
const shuffle = pair => Math.random() < .5 ? pair : pair.reverse()
const revision = n => n === 0 ? 'Original' : 'Revision ' + n
const outcome = {gain:'Clear gain', loss:'Clear loss', unresolved:'Unresolved'}
const label = n => String(n).padStart(2,'0')
let sessions, current, local, shot = 0, urls = [], loading = 0, state = {}, valid = false
function message(text = '', busy = false) {
  $('status').classList.toggle('busy',busy)
  $('status').textContent = text
}
function controls(s) {
  state = s
  const enabled = s.ready && valid
  for (const b of [$('play'),$('time'),...picks]) b.disabled = !enabled
  $('prev').disabled = !enabled || !s.frame
  $('next').disabled = !enabled || s.frame >= s.count - 1
  $('play').textContent = s.playing ? 'Pause' : s.frame === s.count-1 ? 'Replay' : 'Play'
  $('time').max = Math.max(1,s.count - 1)
  $('time').value = s.frame
  $('clock').textContent = enabled ? 'F ' + String(s.frame).padStart(3,'0') + ' / ' +
    String(s.count-1).padStart(3,'0') + ' · ' + s.fps + ' fps' : '—'
}
const player = createTransport(...videos, controls, error => message(error.message))
function resetStudy() {
  sessions = studyData.shots.map((info,i) => {
    const order = shuffle([3,4])
    return {info, i, order, view:order.slice(), fps:24}
  })
  showShot(0)
}
function view(wipe) {
  $('viewer').classList.toggle('wiping',wipe)
  $('split').hidden = !wipe
  pressed($('pair'), !wipe)
  pressed($('wipe'), wipe)
}
function renderNav() {
  sessions.forEach((item,i) => {
    const b = $('shots').children[i]
    pressed(b, current === item)
    b.lastChild.textContent = item.vote ? '✓' : ''
    b.setAttribute('aria-label',item.info.name + (item.vote ? ', reviewed' : ''))
  })
}
function mode(own) {
  player.pause()
  loading++
  valid = false
  pressed($('own'),own)
  pressed($('study'),!own)
  $('shots').hidden = $('method').hidden = own
  $('files').hidden = !own
  $('desk').hidden = true
  $('totals').hidden = true
  message()
}
function showShot(i) {
  mode(false)
  shot = i
  current = sessions[i]
  renderNav()
  compare()
}
function useFiles() {
  mode(true)
  current = null
  for(const url of urls) URL.revokeObjectURL(url)
  urls = []
  local = null
  $('setup').reset()
  $('clips').focus()
}
function labels() {
  tags.forEach((tag,j) => {
    tag.textContent = 'AB'[j] + (current.vote ? '   /   ' +
      (current === local ? current.order[j].name : revision(current.view[j])) : '')
  })
}
async function compare(frame = 0) {
  const token = ++loading
  const own = current === local
  valid = false
  $('files').hidden = true
  $('desk').hidden = false
  $('viewer').style.visibility = 'hidden'
  $('eyebrow').textContent = own ? 'Local review' : current.info.name + '   /   ' + label(shot+1) + ' of 04'
  $('question').textContent = current.info.question
  $('vote').hidden = Boolean(current.vote)
  $('reveal').hidden = !current.vote
  $('hint').textContent = own ? 'Choose to reveal the filenames' : 'Choose to reveal the revisions'
  if(current.vote) results()
  labels()
  message('Loading both clips…',true)
  try {
    const sources = own ? urls : current.view.map(n => motionSources[shot][n])
    await player.load(...sources,current.fps)
    if(token !== loading) return
    if(videos.some(v=>!v.videoWidth || !v.videoHeight)) throw Error('Missing video')
    valid = true
    $('viewer').style.visibility = ''
    player.seek(frame)
    controls(state)
    if(own && Math.abs(videos[0].duration-videos[1].duration)>1/current.fps) {
      $('eyebrow').textContent = 'Local review · Shorter duration'
    }
    message()
  } catch {
    if(token !== loading) return
    $('desk').hidden = true
    $('files').hidden = !own
    if(own) $('clips').value = ''
    message(own ? 'Could not read both videos. Choose two playable files, such as H.264 MP4s.' :
      'This pair could not load. Keep the entries folder with this page or use the standalone download in a browser with H.264 support.')
  }
}
function cell(parent,text,tag='span') {
  const el = document.createElement(tag)
  el.textContent = text
  parent.append(el)
  return el
}
function selection(item) {
  if(item.vote === 'tie') return 'No preference'
  const n = item.vote === 'A' ? 0 : 1
  return item === local ? item.order[n].name : revision(item.order[n])
}
function results() {
  const own = current === local
  const {info,vote} = current
  $('result').textContent = 'Your choice   /   ' + (own && vote!=='tie' ? vote+' · ' : '') + selection(current)
  $('ranks').hidden = $('archive').hidden = $('reset').hidden = own
  $('advance').textContent = own ? 'Compare new clips' : sessions.every(s=>s.vote) ? 'See all results ↓' : 'Next shot →'
  if(own) {
    $('headline').textContent = 'Clips revealed'
    $('reason').textContent = 'A — '+current.order[0].name+'   /   B — '+current.order[1].name+'. Saved decisions include these filenames.'
    return
  }
  $('headline').textContent = 'AI review · ' + outcome[info.verdict] + ' on pass four'
  $('reason').textContent = info.finding
  $('chart').replaceChildren()
  info.ranks.forEach((rank,i)=>{
    const col = cell($('chart'),'','div')
    cell(col,rank.toFixed(2))
    cell(col,'','i').style.setProperty('--y',((rank-1)*25)+'%')
    cell(col,i ? 'R'+i : 'Start')
  })
  $('left').value = current.view[0]
  $('right').value = current.view[1]
  if(!sessions.every(s=>s.vote)) return
  $('totals').hidden = false
  $('rows').replaceChildren()
  const row = values => {
    const el = cell($('rows'),'','div')
    values.forEach(v=>cell(el,v))
  }
  row(['Shot','Your pick','AI · pass four'])
  sessions.forEach(s=>row([s.info.name,selection(s),outcome[s.info.verdict]]))
  $('overall').textContent = 'One gain, one loss and two unresolved comparisons. The average rank across the four shots went from ' +
    studyData.means[3].toFixed(2)+' to '+studyData.means[4].toFixed(2)+'. These four examples give no reliable stopping rule.'
}
function voteFor(vote) {
  if(!valid || current.vote) return
  player.pause()
  current.vote = vote
  current.frame = state.frame
  current.count = state.count
  $('vote').hidden = true
  $('reveal').hidden = false
  renderNav()
  results()
  labels()
  $('headline').focus({preventScroll:true})
  $('reveal').scrollIntoView({block:'nearest'})
}
function save() {
  const list = current === local ? [local] : sessions.filter(s=>s.vote)
  const decisions = list.map(s=>({
    shot:s.info.name, question:s.info.question, reviewFps:s.fps, frame:s.frame, samples:s.count,
    A:s===local?s.order[0].name:revision(s.order[0]), B:s===local?s.order[1].name:revision(s.order[1]),
    choice:s.vote, selected:selection(s)
  }))
  const blob = new Blob([JSON.stringify({tool:'Motion Check',version:motionVersion,decisions},null,2)],{type:'application/json'})
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'motion-check.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
studyData.shots.forEach((info,i)=>{
  const b=cell($('shots'),'','button')
  const image = new Image()
  image.alt=''
  image.src=thumbs[i]
  b.append(image,document.createTextNode(info.name))
  cell(b,'')
  b.onclick=()=>showShot(i)
})
;['left','right'].forEach((id,j)=>{
  const menu=$(id)
  for(let n=0;n<5;n++) menu.add(new Option(revision(n),n))
  menu.onchange=()=>{
    const n=Number(menu.value)
    if(current.view[1-j]===n) current.view.reverse()
    else current.view[j]=n
    compare(state.frame)
  }
})
$('setup').onsubmit = e=>{
  e.preventDefault()
  const pair = [...$('clips').files]
  if(pair.length!==2) return message('Choose exactly two videos together.')
  if(pair[0].name===pair[1].name) return message('Choose clips with distinct filenames so the reveal is unambiguous.')
  if(pair.some(f=>!f.size)) return message('One clip is empty. Choose two playable videos.')
  urls.forEach(url=>URL.revokeObjectURL(url))
  local = current = {order:shuffle(pair), fps:Number(Number($('fps').value).toFixed(3)),
    info:{question:$('prompt').value.trim() || 'Which take would you keep?',name:'Local pair'}}
  urls = local.order.map(f=>URL.createObjectURL(f))
  $('clips').value = ''
  compare()
}
$('own').onclick = ()=>{
  if(!local || !local.vote) return useFiles()
  mode(true)
  current = local
  compare(local.frame)
}
$('study').onclick=()=>showShot(shot)
$('pair').textContent = matchMedia('(max-width:730px)').matches ? 'Stacked' : 'Side by side'
matchMedia('(max-width:730px)').addEventListener('change',e=>{
  $('pair').textContent = e.matches ? 'Stacked' : 'Side by side'
})
$('pair').onclick=()=>view(false)
$('wipe').onclick=()=>view(true)
$('split').querySelector('input').oninput=e=>$('viewer').style.setProperty('--at',e.target.value+'%')
$('time').oninput=e=>player.seek(Number(e.target.value))
$('prev').onclick=()=>player.step(-1)
$('next').onclick=()=>player.step(1)
$('play').onclick=()=>{message();state.playing?player.pause():player.play()}
$('help').onclick=()=>{player.pause();$('instructions').showModal()}
picks.forEach(b=>b.onclick=()=>voteFor(b.dataset.vote))
$('save').onclick=save
$('advance').onclick=()=>{
  if(current === local) return useFiles()
  if(sessions.every(s=>s.vote)) return $('totals').scrollIntoView({block:'center'})
  do {shot=(shot+1)%sessions.length} while(sessions[shot].vote)
  showShot(shot)
  $('shots').scrollIntoView({block:'start'})
}
$('reset').onclick=()=>{if(confirm('Clear all four study decisions and shuffle again?')) resetStudy()}
document.addEventListener('keydown',e=>{
  if(!valid || $('instructions').open || e.altKey || e.metaKey || e.ctrlKey ||
    e.target.closest('button,input,select,summary,a,textarea')) return
  if(![' ','ArrowLeft','ArrowRight'].includes(e.key)) return
  e.preventDefault()
  if(e.key===' ') $('play').click()
  else player.step(e.key==='ArrowLeft'?-1:1)
})
view(false)
resetStudy()
if(location.hash==='#local') useFiles()
