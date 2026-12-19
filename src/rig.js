const data={{data}}
const $=s=>document.getElementById(s)
let variant='loss',view='wipe'
const descriptions={
 control:'Support stays on through the switch. Compare this clean return with the lost support case.',
 loss:'The switch clears the support shape. The outer ribs collapse even though the three joints return.',
 restore:'Restoring just the support setting brings the outer ribs back into place.'
}
function paint(){
 const loss=variant==='loss',map=view==='drift',wipe=view==='wipe'
 const line=Number($('slide').value)
 $('after').hidden=!loss||map||view==='start'
 $('after').style.clipPath=wipe?'inset(0 0 0 '+line+'%)':'none'
 $('map').hidden=!loss||!map
 $('before').hidden=loss&&(map||view==='loss')
 $('scene').classList.toggle('wipe',wipe)
 $('guide').style.display=wipe?'':'none'
 $('guide').setAttribute('transform','translate('+(14.4*line)+',0)')
 $('skel').style.display=$('bones').checked?'':'none'
 $('left').hidden=!wipe
 $('right').hidden=!wipe
 $('slide').hidden=!wipe
 $('caption').textContent=wipe?'Drag to compare':view==='start'?'Original':map&&loss?'Change map':'Returned surface'
 $('mapNote').textContent=map&&loss?'Blue marks displacement. The warm crest is near 1.349 cm. The colors stay fixed as you adjust the count.':loss?'Look at the outer curve above the middle joint. The metal cuffs stay in place.':'The maximum shift is below 0.000002 cm. The viewer reuses the original view at this scale.'
 $('explain').textContent=descriptions[variant]
 const r=data[variant],t=Number($('tol').value)/100,n=r.values.filter(x=>x>t).length
 $('pose').textContent=r.joints_match?'Match':'Changed'
 $('peak').textContent=(r.peak<.000002?'< 0.000002':r.peak.toFixed(4))+' cm'
 $('mesh').textContent=n?'Changed':'Within tolerance'
 $('mesh').classList.toggle('warn',n>0)
 $('read').textContent=t.toFixed(2)+' cm'
 $('count').textContent=n.toLocaleString('en-US')+' / 14,592'
 for(const b of document.querySelectorAll('[data-case]'))b.setAttribute('aria-pressed',String(b.dataset.case===variant))
 for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===view))
}
for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>{variant=b.dataset.case; if(view==='start')view='loss';paint()}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{view=b.dataset.tab;paint()}
for(const id of ['bones','tol','slide'])$(id).oninput=paint
function drag(e){
 if(view!=='wipe')return
 const r=$('scene').getBoundingClientRect()
 $('slide').value=Math.round((e.clientX-r.left)*100/r.width)
 paint()
}
$('scene').onpointerdown=e=>{if(view==='wipe'){$('scene').setPointerCapture(e.pointerId);drag(e)}}
$('scene').onpointermove=e=>{if($('scene').hasPointerCapture(e.pointerId))drag(e)}
paint()
