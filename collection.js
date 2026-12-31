const tabs=[...document.querySelectorAll('[data-row]')],catalog=document.querySelector('#catalog'),title=document.querySelector('#genreTitle'),counter=document.querySelector('#discovered');
const info={F:['Fantascienza','sci'],H:['Horror','hor'],A:['Azione','act'],R:['Romantico','rom']};let all=[];
const found=()=>{try{return localStorage.getItem('cinedeck-found-F04')==='1';}catch{return false;}};
const el=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value!==undefined)a.textContent=value;return a;};
function select(row,updateHash=false){if(!info[row])row='F';if(updateHash&&location.hash!=='#'+row)history.replaceState(null,'','#'+row);
 tabs.forEach(b=>{const active=b.dataset.row===row;b.setAttribute('aria-selected',active);b.tabIndex=active?0:-1;});
 title.textContent=info[row][0];catalog.setAttribute('aria-labelledby','tab'+row);catalog.replaceChildren();counter.textContent=(found()?'1':'0')+' / 52';
 for(const item of all.filter(i=>i.row===row)){
  const a=el(item.ar?'a':'article','card-row '+info[row][1]+(item.ar?' enabled':''));if(item.ar)a.href='./preview.html';
  const seat=el('div','seat');seat.append(el('b','',item.seat),el('span','','SEAT'));
  const detail=el('div','card-info');detail.append(el('small','',item.kind+(item.role?' · '+item.role.toLowerCase():'')),el('h3','',item.title));
  if(item.ar)detail.append(el('span','available',found()?'Scoperta · apri la scheda':'AR disponibile · apri la scheda'));
  a.append(seat,detail);catalog.append(a);
 }
}
for(const t of tabs){t.addEventListener('click',()=>select(t.dataset.row,true));t.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();const n=(tabs.indexOf(t)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;select(tabs[n].dataset.row,true);tabs[n].focus();});}
window.addEventListener('hashchange',()=>select(location.hash.slice(1)));window.addEventListener('pageshow',()=>{if(all.length)select(location.hash.slice(1));});
fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('catalog');return r.json();}).then(rows=>{all=rows;select(location.hash.slice(1));}).catch(()=>{catalog.textContent='Collezione non disponibile. Ricarica la pagina.';});
