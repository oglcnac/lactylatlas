// One entry per released observation. The source fields stay as supplied strings.
const root=document.getElementById('study'),{acc,gene,keys}=root.dataset
const url=new URL(location.href), state=url.searchParams, el=id=>document.getElementById(id)
const labels='Row ID|Site accession|Lysine|Gene|Species|PMID|Sample|Comparison|log2 ratio|Reported P|Adjusted P|Peptide|Source locator|Method|Disease context|Source label|Source accession|Source position|Localization|Isomer|Source fold change|Published log2|Reported protein|Reported position|Observation group'.split('|')
function element(parent,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text
 if(cls)node.className=cls
 parent.append(node);return node
}
function link(parent,text,path){const a=element(parent,'a',text);a.href=path;return a}
function readNum(s){return s.trim()!==''&&Number.isFinite(Number(s))?Number(s):null}
function below05(v){
 const limit=v.trim().match(/^<\s*(0?\.\d+)(?:\s|$)/)
 return limit ? Number(limit[1])<=.05 : readNum(v)!==null&&Number(v)<.05
}
function num(s){return readNum(s)===null?s||'—':String(Number(Number(s).toPrecision(6)))}
function signed(s){return (Number(s)>0?'+':'')+num(s)}
const qty=(v,s,t=s+'s')=>fmt(v)+' '+(v===1?s:t)
const fmt=n=>n.toLocaleString('en-US')
function csv(v){return '"'+((/^[\s]*[=+@-]/.test(v)&&readNum(v)===null?"'":'')+v).replaceAll('"','""')+'"'}
function download(rows){
 const blob=new Blob(['\ufeff',labels.map(csv).join(','),'\r\n',...rows.map(r=>r.map(csv).join(',')+'\r\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='LactylAtlas-measurements.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function details(r){
 const box=el('detail');box.hidden=false;box.replaceChildren()
 const head=element(box,'div','','flex')
 element(head,'h3',(r[3]||r[1])+'  ·  K'+r[2]+'  /  Experimental evidence')
 const close=element(head,'button','Close');close.onclick=()=>{state.delete('row');sync();box.hidden=true;el('open-'+r[0])?.focus()}
 element(box,'p',r[6]+'   ·   '+(r[7]||'Comparison unreported'))
 const values=element(box,'dl','','values'),meta=element(box,'dl')
 function field(c,title,value){const pair=element(c,'div');element(pair,'dt',title);return element(pair,'dd',value||'Unreported')}
 if(r[20])field(values,'Fold change',r[20])
 field(values,'log₂ ratio',signed(r[8]))
 field(values,r[10]?'Raw P':'Reported P',num(r[9]))
 field(values,'Adjusted P',num(r[10]))
 const peptide=field(meta,'Modified peptide',r[11])
 if(r[11]&&r[11].split('K').length===2){
  const [before,after]=r[11].split('K');peptide.textContent=before;element(peptide,'mark','K');peptide.append(after)
 }
 field(meta,'Source coordinate',r[16]+'  K'+r[17]+'  ·  '+r[13])
 if(r[22]||r[23])field(meta,'As reported',[r[22],r[23]].filter(Boolean).join(' '))
 if(r[21])field(meta,'Published log₂ ratio',r[21]+' (rounded)')
 if(r[18])field(meta,'Localization as reported',r[18])
 field(meta,'Disease context',r[14])
 const study=field(meta,'Publication',' ');link(study,'PMID '+r[5],'/papers/'+r[5]+'/')
 field(meta,'Source file · sheet · row',r[12].replace(/^epmc_\d+_/,'').replaceAll('!',' · '))
 field(meta,'Observation ID',r[0])
 if(r[15])element(box,'p','Original table label: '+r[15]+'. Mass alone cannot distinguish these modifications.','warn')
 if(r[1]!==r[16]||r[2]!==r[17])element(box,'p','Mapped coordinate differs from the source. Check the original assignment before interpretation.','warn')
 if(r[24]==='Known mark')element(box,'p','Source group · Known mark with a mapped lysine.')
 if(r[10])link(element(box,'p','The atlas log₂ ratio is calculated from the reported fold change. Raw and adjusted P values come from '),'Supplementary Table 2.','https://pmc-oa-opendata.s3.amazonaws.com/PMC13033730.1/Table2.XLSX')
}
function sync(){history.replaceState(null,'',url)}
function display(rows){
 const counts=acc ? null : JSON.parse(root.dataset.counts)
 const options=(id,values,initial)=>{
  const s=el(id)
  for(const [v,l]of values)s.add(new Option(l,v))
  if([...s.options].some(o=>o.value===initial))s.value=initial
 }
 const distinct=i=>[...new Set(rows.map(r=>r[i]).filter(Boolean))].sort().map(x=>[x,x])
 root.innerHTML=(acc?'<div class="flex"><h2>Site details</h2><a id="more">Open quantitative search →</a></div>':'<h1>Quantitative evidence</h1>')+
 '<p>'+(acc?'Inspect individual measurements and their source rows.':'Explore '+fmt(counts.ratios)+' log₂ ratios and '+fmt(counts.pOnly)+' additional rows with P values only. These include '+fmt(counts.markRatios)+' ratios and '+fmt(counts.markPOnly)+' P-only rows from known marks mapped to a single lysine. Counts are observations, including reciprocal contrasts and repeated measurements.')+'</p>'+
 `<form class="study-filters">${acc?'<label>Site<select id="site"></select></label>':'<label>Site or keyword<input id="q" placeholder="PFKP K688" type="search"></label><label>Species<select id="species"><option value="">All species</option></select></label><label>Method<select id="method"><option value="">All methods</option></select></label>'}
 <label>Evidence group<select id="scope"><option value="">All mapped</option><option value="Placed">Site table</option><option value="Known mark">Known marks</option></select></label>
 <label>Table label<select id="flag"><option value="">Any label</option><option value="plain">Unflagged</option><option value="flag">Flagged only</option></select></label>
 <label>Study<select id="pmid"><option value="">All studies</option></select></label>
 <label>Measurements<select id="direction"><option value="">${acc?'All evidence':'All values'}</option><option value="ratio">With log₂ ratio</option><option value="up">Increased</option><option value="down">Decreased</option><option value="p">Reported P &lt; 0.05</option><option value="adj">Adjusted P &lt; 0.05</option></select></label>
 <label>Order<select id="order"><option value="">Source order</option><option value="high">Highest ratio</option><option value="low">Lowest ratio</option><option value="pv">Lowest P</option></select></label>
 ${acc?'':'<label>Sample<input id="sample" type="search" placeholder="Cell or tissue"></label><label>Comparison<input id="condition" type="search" placeholder="Hypoxia"></label><label>Disease context<input id="disease" type="search" placeholder="Ischemia"></label>'}
 <button id="advanced" type="button" aria-expanded="false">More filters</button></form>
 <div class="flex qbar"><strong id="counts" role="status"></strong><div class="compact"><button id="reset">Reset</button><button id="export" class="primary">Download CSV</button></div></div>
 <section id="detail" class="panel" hidden></section>
 <div id="series"><div class="qhead"><span>Site</span><span>Comparison · sample</span><span>log₂ ratio</span><span>Reported P</span><span>Source</span></div><div id="observations"></div></div>
 <div class="flex qbar"><button id="prev">Previous</button><span id="pages"></span><button id="next">Next</button></div>
 <p>Bars share a zero center and a common scale across the filtered rows. Each comparison follows the direction in the source. Reverse contrasts and repeated peptides may describe the same experiment. A dash indicates missing information. A flagged label calls for review of the source chemistry. An unflagged row alone cannot establish the isomer. Reported P filters include explicit upper bounds. Sorting uses exact numeric values first.</p>
 <p>Adjusted P values are available only for matched records from <a href="/papers/41919225/">PMID 41919225</a>. Use the source table to verify statistical methods.</p>`
 if(acc)options('site',keys.split(',').map(x=>[x,gene+' K'+x]),state.get('site')||location.hash.match(/^#K(\d+)$/)?.[1]||keys.split(',')[0])
 else{options('species',distinct(4));options('method',distinct(13));el('q').value=state.get('q')||state.get('acc')||'';state.delete('acc')}
 const studies=distinct(5).map(([x])=>[x,x.startsWith('PMC')?x:'PMID '+x])
 if(/^(?:PMC)?\d+$/.test(state.get('pmid')||'')&&!studies.some(([x])=>x===state.get('pmid')))studies.push([state.get('pmid'),'PMID '+state.get('pmid')+' · no rows'])
 options('pmid',studies)
 const form=root.querySelector('form')
 const advanced=el('advanced')
 function expand(open){
  form.classList.toggle('expanded',open)
  advanced.setAttribute('aria-expanded',String(open))
  const n=secondary.filter(id=>el(id).value).length
  advanced.textContent=open?'Fewer filters':n?'More filters ('+n+' active)':'More filters'
 }
 const secondary=['species','method','scope','flag','order','sample','condition','disease'].filter(id=>el(id))
 for(const id of secondary)el(id).closest('label').classList.add('secondary')
 expand(false)
 advanced.onclick=()=>expand(!form.classList.contains('expanded'))
 for(const f of form.elements)if(f.id!=='site'&&state.has(f.id)&&(!f.options||[...f.options].some(o=>o.value===state.get(f.id))))f.value=state.get(f.id)
 const val=k=>form.elements.namedItem(k)?.value?.trim()||''
 let selected=[],start=0,magnitude=1
 function pick(r){
  state.set('row',r[0]);sync();details(r);el('detail').scrollIntoView({block:'nearest'})
 }
 function draw(){
  const parent=el('observations');parent.replaceChildren()
  const visible=selected.slice(start,start+15)
  for(const r of visible){
   const tr=element(parent,'div','','qrow')
   let c=element(tr,'div')
   link(c,(r[3].split(';')[0]||r[1])+' K'+r[2],'/proteins/'+r[1]+'/?site='+r[2]+'#measurements')
   element(c,'small',r[1]+' · '+r[4])
   c=element(tr,'div');element(c,'strong',r[7]||'No comparison');element(c,'small',r[6]||'Sample unreported')
   if(r[24]==='Known mark')element(c,'small','Known mark')
   if(r[15])element(c,'small','Table label: '+r[15],'warn')
   if(r[1]!==r[16]||r[2]!==r[17])element(c,'small','Source: '+r[16]+' K'+r[17]+' · Check mapping','warn')
   c=element(tr,'div');element(c,'span',signed(r[8]),'effect')
   if(readNum(r[8])!==null){
    const v=Number(r[8]),bar=element(element(c,'span','','plot'),'i','',v<0?'neg':'')
    bar.style.width=Math.abs(v)*50/magnitude+'%';bar.style[v<0?'right':'left']='50%'
   }
   c=element(tr,'div',num(r[9]));if(r[10])element(c,'small','Adj. '+num(r[10]))
   c=element(tr,'div');const btn=element(c,'button','Details');btn.setAttribute('aria-label','Details for '+r[1]+' K'+r[2]+', observation '+r[0]);btn.id='open-'+r[0];btn.onclick=()=>pick(r);link(element(c,'small'),r[5],'/papers/'+r[5]+'/')
  }
  if(!visible.length)element(parent,'p','No mapped observations match these filters. Reset to see all available records.')
  el('pages').textContent=selected.length?(start+1)+'–'+(start+visible.length)+' of '+fmt(selected.length):'0 results'
  el('prev').disabled=!start;el('next').disabled=start+15>=selected.length;el('export').disabled=!selected.length
 }
 function filter(first=false){
  if(!first)state.delete('row')
  for(const f of form.elements)if(f.value)state.set(f.id,f.value);else state.delete(f.id)
  sync()
  if(!form.classList.contains('expanded')){
   const n=secondary.filter(id=>val(id)).length
   advanced.textContent=n?'More filters ('+n+' active)':'More filters'
  }
  const words=val('q').toLowerCase().split(/\s+/).filter(Boolean)
  const conditions=[['sample',6],['condition',7],['disease',14]].map(([k,i])=>[i,val(k).toLowerCase()]).filter(x=>x[1])
  const exact=[['site',2],['pmid',5],['species',4],['method',13],['scope',24]].map(([k,i])=>[i,val(k)]).filter(x=>x[1])
  const dir=val('direction'),ord=val('order'),flag=val('flag')
  selected=rows.filter(r=>{
   if(flag&&!!r[15]!== (flag==='flag'))return false
   if(exact.some(([i,v])=>r[i]!==v)||conditions.some(([i,v])=>!r[i].toLowerCase().includes(v)))return false
   if(words.length){
    const corpus=[r[1],r[3],r[5],r[6],r[7],r[14],r[0]].join(' ').toLowerCase()
    if(words.some(w=>/^k\d+$/.test(w)?w!=='k'+r[2]:!corpus.includes(w)))return false
   }
   const n=readNum(r[8]),stat=r[dir==='adj'?10:9]
   return !dir|| (dir==='ratio'?n!==null:dir==='up'?n>0:dir==='down'?n<0:below05(stat))
  })
  if(ord){
   const metric=r=>{const n=readNum(r[ord==='pv'?9:8]);return n===null?Infinity:ord==='high'?-n:n}
   selected.sort((a,b)=>metric(a)-metric(b))
  }
  if(acc)el('more').href='/quant/?q='+encodeURIComponent(acc+' K'+val('site'))
  magnitude=selected.reduce((m,r)=>Math.max(m,Math.abs(readNum(r[8])||0)),0)||1
  el('counts').textContent=qty(selected.length,'row')+'  ·  '+qty(new Set(selected.map(r=>r[1]+'|'+r[2])).size,'site')+'  ·  '+qty(new Set(selected.map(r=>r[5])).size,'study','studies')
  const i=selected.findIndex(r=>r[0]===state.get('row'))
  el('detail').hidden=i<0;if(i>=0)details(selected[i])
  start=i<0?0:Math.floor(i/15)*15;draw()
 }
 form.onsubmit=e=>{e.preventDefault();filter()}
 form.oninput=()=>{if(acc&&val('site')!==state.get('site')){el('pmid').value='';const s=el('af-site');if(s&&!s.disabled){s.value=val('site');s.dispatchEvent(new Event('change'))}}filter()}
 el('reset').onclick=()=>{const site=val('site');form.reset();if(acc)el('site').value=site;filter()}
 el('export').onclick=()=>download(selected)
 for(const [id,delta]of [['prev',-15],['next',15]])el(id).onclick=()=>{start+=delta;el('detail').hidden=true;state.delete('row');sync();draw();el('series').scrollIntoView()}
 filter(true)
 if(acc&&location.hash==='#measurements')(el('detail').hidden?root:el('detail')).scrollIntoView()
}
try{
 const name=acc?'e'+([...acc].reduce((sum,c)=>sum+c.charCodeAt(0),0)%64):'quant'
 const response=await fetch('/data/'+name+'.json')
 if(!response.ok)throw Error()
 const [strings,encoded]=await response.json()
 display(encoded.filter(r=>!acc||strings[r[1]]===acc).map(r=>r.map(j=>strings[j])))
}catch(error){root.textContent='Study data could not be loaded. Please refresh or use the downloads page.';console.error(error)}
