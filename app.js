'use strict';
(() => {
  const keys=Object.keys(RFQ.orderMax);
  const items=byId('items');
  let exampleActive=true, dirty=false, draft=null;
  const controls=['copy','text','csv','print'];
  function options(el,values) {
    el.replaceChildren(...values.map(v=>new Option(v,v)));
  }
  options(byId('term'),RFQ.terms);
  options(byId('currency'),RFQ.currencies);
  function itemValue(el) {
    return Object.fromEntries([...el.querySelectorAll('[data-key]')].map(e=>[e.dataset.key,e.value]));
  }
  function values() {
    return {version:1,...Object.fromEntries(keys.map(k=>[k,byId(k).value])),
      items:[...items.children].map(itemValue)};
  }
  const field=(i,key)=>items.children[i].querySelector('[data-key="'+key+'"]');
  function refresh() {
    const raw=values();
    const originalChoice=raw.term===RFQ.terms[0];
    byId('placeRow').hidden=originalChoice;
    byId('place').required=!originalChoice;
    if(originalChoice)raw.place='';
    byId('state').textContent=exampleActive?(dirty?'Sample edited · check every field':'Example · edit before use'):'Draft · local only';
    byId('state').classList.toggle('changed',!exampleActive);
    const count=items.children.length;
    byId('lineCount').textContent=count===1?'1 item':count+' items';
    byId('add').disabled=count>=20;
    [...items.children].forEach((e,i)=>{
      e.querySelector('legend span').textContent=String(i+1).padStart(2,'0');
      const button=e.querySelector('button');
      button.hidden=count<2;
      button.setAttribute('aria-label','Remove part '+(i+1));
    });
    document.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
    let warning='';
    try {
      draft=RFQ.clean(raw);
      const warnings=RFQ.problems(draft);
      for (const problem of warnings) {
        const el=problem.i===undefined?byId(problem.key):field(problem.i,problem.key);
        el.setAttribute('aria-invalid','true');
      }
      warning=warnings[0]?.message||'';
      const totals=new Map();
      for(const row of draft.items) {
        if(/^[1-9]\d{0,8}$/.test(row.qty)) totals.set(row.unit,(totals.get(row.unit)||0)+Number(row.qty));
      }
      const combined=[...totals].map(([unit,n])=>n.toLocaleString('en-US')+' '+unit).join(' + ');
      byId('summary').textContent=[combined,draft.currency,draft.term].filter(Boolean).join('  ·  ');
      byId('letter').textContent=RFQ.format(draft,true);
    } catch (e) {
      draft=null;
      warning=e.message;
      byId('letter').textContent='';
      byId('summary').textContent='Check your entries.';
    }
    byId('issues').textContent=warning;
    byId('saveDraft').disabled=!draft;
    controls.forEach(k=>{byId(k).disabled=!!warning;});
  }
  function edited() {
    dirty=true;
    byId('error').textContent='';
    refresh();
  }
  // Entries and file contents are assigned only to .value and .textContent.
  function addItem(data) {
    const row=byId('partTemplate').content.firstElementChild.cloneNode(true);
    options(row.querySelector('select'),RFQ.units);
    for (const el of row.querySelectorAll('[data-key]')) {
      const k=el.dataset.key;
      if(el.tagName!=='SELECT') el.maxLength=RFQ.lineMax[k];
      el.value=data[k];
    }
    row.querySelector('button').onclick=()=>{
      if(items.children.length<2)return;
      requestConfirmation('Remove this part?',()=>{
        row.remove();
        edited();
        byId('add').focus();
      });
    };
    items.append(row);
  }
  function display(data,sample=false) {
    exampleActive=sample;
    for (const k of keys) byId(k).value=data[k];
    items.replaceChildren();
    data.items.forEach(addItem);
    byId('error').textContent='';
    dirty=false;
    refresh();
  }
  function requestConfirmation(title,action) {
    const dialog=byId('confirm');
    byId('confirmHeading').textContent=title;
    dialog.returnValue='cancel';
    dialog.onclose=()=>{if(dialog.returnValue==='ok')action();};
    dialog.showModal();
  }
  function replace(data,sample=false) {
    const apply=()=>{
      display(data,sample);
      field(0,'part').focus();
      statusMessage(sample?'Example loaded.':'Draft ready.');
    };
    if(dirty)requestConfirmation('Replace this draft?',apply);
    else apply();
  }
  for (const k of keys) {
    if(byId(k).tagName!=='SELECT') byId(k).maxLength=RFQ.orderMax[k];
    byId(k).addEventListener('input',edited);
  }
  items.addEventListener('input',edited);
  byId('example').onclick=()=>replace(RFQ.example(),true);
  byId('new').onclick=()=>replace(RFQ.blank());
  byId('add').onclick=()=>{
    if(items.children.length>=20)return;
    addItem(RFQ.blankItem());
    edited();
    field(items.children.length-1,'part').focus();
  };
  byId('copy').onclick=()=>copyText(RFQ.format(draft));
  byId('csv').onclick=()=>saveFile('hardware-rfq.csv',RFQ.csv(draft),'text/csv;charset=utf-8');
  byId('text').onclick=()=>saveFile('hardware-rfq.txt',RFQ.format(draft)+'\n');
  byId('print').onclick=()=>window.print();
  byId('saveDraft').onclick=()=>{
    saveFile('hardware-draft.json',JSON.stringify(draft,null,2)+'\n','application/json');
    statusMessage('Download requested. Keep the draft private.');
  };
  byId('loadDraft').onclick=()=>byId('upload').click();
  byId('upload').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    try {
      if(file.size>400000)throw Error('Select a JSON draft smaller than 400 KB.');
      replace(RFQ.load(await file.text()));
    } catch(error) {
      byId('error').textContent=error.message;
      byId('error').scrollIntoView({block:'center'});
    }
  };
  display(RFQ.example(),true);
})();
