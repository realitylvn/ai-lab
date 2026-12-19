import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const dir='entries/rig-check/2026-12-19-switch/'
const app=read(dir+'Rig-Check.html').toString()
const display=JSON.parse(read(dir+'measurements.json'))
const run=JSON.parse(read('tools/rig-check/reports.json'))
test('viewer uses the measured surfaces and the correct joint projection',()=>{
  for(const file of ['start','loss','drift']){
    const image=read(dir+file+'.webp')
    assert.equal(image.toString('ascii',8,12),'WEBP')
    assert.ok(app.includes('data:image/webp;base64,'+image.toString('base64')))
  }
  assert.equal(display.joints.length,3)
  assert(app.includes(display.joints.map(p=>p.join(',')).join(' ')))
  assert(app.includes(JSON.stringify(display.cases)))
})
test('clean return, lost support and recovery agree with the Maya reference',()=>{
  for(const [label,sample] of Object.entries(display.cases)){
    const r=run[label],m=r.surfaces[0]
    assert.equal(r.mode,1)
    assert.equal(r.support,label==='loss'?0:1)
    assert.equal(m.vertices,14592)
    assert.equal(r.joint_count,3)
    assert(r.joints_match&&sample.joints_match)
    assert.equal(m.above,sample.values.length)
    assert(Math.abs(m.peak_cm-sample.peak)<0.00001)
    assert(sample.values.every(v=>v>0.01&&v<=sample.peak+1e-7))
    assert.equal(r.surface_match,label!=='loss')
  }
  const loss=display.cases.loss
  assert.equal(loss.values.length,3536)
  assert(Math.abs(Math.max(...loss.values)-1.348558)<0.00001)
  assert.equal(loss.values.filter(d=>d>1.5).length,0)
})
test('study, Maya toolkit and viewer are discoverable from the release',()=>{
  const v=JSON.parse(read('package.json')).version
  for(const name of ['Rig-Check.html','Rig-Check-'+v+'.zip']){
    assert(read('README.md').includes('/releases/download/v'+v+'/'+name+')'))
  }
  assert(read('index.html').includes(dir+'Rig-Check.html'))
  for(const file of ['rig_check.py','cuff.py','verify_demo.py','README.md']){
    assert(read('tools/rig-check/'+file).length>0)
  }
})
