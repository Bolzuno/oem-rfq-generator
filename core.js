/* Pure RFQ formatter. Do not include real buyer data in public issues. */
'use strict';
const RFQ=(()=>{
  const units=['pieces','sets','pairs','kits','cartons'];
  const terms=['Supplier proposal','EXW','FCA','FOB','CIF','CPT','DAP','DDP'];
  const currencies=['USD','EUR','GBP','CAD','AUD','Other / specify'];
  const lineMax={part:100,reference:80,qty:9,unit:16,material:120,finish:120,dimensions:300,requirements:700};
  const orderMax={project:100,destination:120,currency:40,term:32,place:120,packing:400,sample:250,deadline:10,notes:1000,contact:150};
  const blankItem=()=>({part:'',reference:'',qty:'',unit:'pieces',material:'',finish:'',dimensions:'',requirements:''});
  const blank=()=>({version:1,project:'',destination:'',currency:'USD',term:terms[0],place:'',
    packing:'',sample:'',deadline:'',notes:'',contact:'',items:[blankItem()]});
  const example=()=>({...blank(),project:'Retail shelving range',destination:'Seattle, WA, United States',
    term:'DAP',place:'Seattle, WA 98101, United States',packing:'Two pieces per retail carton. Quote plain and private-label packs separately.',
    sample:'Please quote one sample pair before production.',
    notes:'Please list tooling, freight and production lead time separately.',
    items:[{...blankItem(),part:'Decorative shelf bracket',qty:'500',reference:'SB-200',material:'Steel, grade to confirm',
      finish:'Matte black powder coat',dimensions:'Equal arms, 200 × 200 mm',
      requirements:'Please provide a dimensioned drawing and specify the mounting hardware included.'}]});
  function textFields(raw,max) {
    if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw Error('Invalid draft structure.');
    const out={};
    for(const [k,n] of Object.entries(max)) {
      const v=raw[k];
      if(typeof v!=='string'||v.length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v))
        throw Error('Check the '+k+' field in your draft.');
      out[k]=v.replace(/\r\n?/g,'\n').trim();
    }
    return out;
  }
  function clean(raw) {
    if(raw?.version!==1||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>20)
      throw Error('Choose a version 1 RFQ draft with 1 to 20 line items.');
    const order=textFields(raw,orderMax);
    if(!terms.includes(order.term)||!currencies.includes(order.currency)) throw Error('Unknown quote terms or currency.');
    if(order.deadline) {
      const d=new Date(order.deadline+'T00:00:00Z');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(order.deadline)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==order.deadline)
        throw Error('Enter a valid reply date.');
    }
    return {version:1,...order,items:raw.items.map(it=>{
      const row=textFields(it,lineMax);
      if(!units.includes(row.unit)) throw Error('Choose an allowed quantity unit.');
      return row;
    })};
  }
  function problems(x) {
    const errors=[];
    x.items.forEach((row,i)=>{
      if(!row.part)errors.push({i,key:'part',message:'Part '+(i+1)+' needs a product name.'});
      if(!/^[1-9]\d{0,8}$/.test(row.qty))errors.push({i,key:'qty',message:'Part '+(i+1)+' needs a positive whole quantity.'});
    });
    if(x.term!==terms[0]&&!x.place)
      errors.push({key:'place',message:'Include the named place or port for '+x.term+'.'});
    return errors;
  }
  const valid=x=>{
    const order=clean(x);
    const errors=problems(order);
    if(errors.length) throw Error(errors[0].message);
    return order;
  };
  const quoteBasis=x=>x.term===terms[0]?'Please propose a delivery term and named place.':
    [x.term,x.place||'[named place or port]', 'Incoterms® 2020'].join(' · ');
  function format(x,preview=false) {
    const a=preview?clean(x):valid(x);
    const rows=['Request for quotation'+(a.project?' — '+a.project:''),'',
      'Hello,','Please quote the following hardware items in '+(a.currency===currencies.at(-1)?'the currency specified below or your proposed currency':a.currency)+'.',
      ''];
    const add=(label,v)=>{if(v) rows.push(label+' — '+v);};
    a.items.forEach((it,i)=>{
      rows.push(String(i+1).padStart(2,'0')+'  '+(it.part||'[product name]'));
      add('Reference',it.reference);
      add('Quantity',(it.qty||'[quantity]')+' '+it.unit);
      add('Material',it.material);
      add('Finish',it.finish);
      add('Size / drawing / revision',it.dimensions);
      add('Technical requirements',it.requirements);
      rows.push('');
    });
    rows.push('Delivery and quotation');
    add('Destination',a.destination);
    add('Basis',quoteBasis(a));
    add('Packaging',a.packing);
    add('Samples',a.sample);
    add('Reply requested by',a.deadline);
    add('Notes',a.notes);
    rows.push('','Please state unit prices, minimum order per item, lead times and quote validity. Identify any assumptions or exceptions.','',
      'Thank you'+(a.contact?',':'!'));
    if(a.contact)rows.push(a.contact);
    return rows.join('\n');
  }
  // Escape each field independently, including leading whitespace and full-width operators.
  function csvField(input) {
    const flat=String(input).replace(/[\r\n\t]+/g,' ').trim();
    const safe=/^[\s\u200b-\u200f\ufeff]*[=+@\-＝＋＠－]/u.test(flat)?"'"+flat:flat;
    return '"'+safe.replace(/"/g,'""')+'"';
  }
  function csv(raw) {
    const a=valid(raw);
    const columns=['line',...Object.keys(lineMax),...Object.keys(orderMax)];
    return '\ufeff'+[columns,...a.items.map((it,i)=>[i+1,...Object.keys(lineMax).map(k=>it[k]),
      ...Object.keys(orderMax).map(k=>a[k])])].map(row=>row.map(csvField).join(',')).join('\r\n')+'\r\n';
  }
  function load(text) {
    if(typeof text!=='string'||text.length>400000)throw Error('Choose a smaller RFQ draft.');
    let data;
    try { data=JSON.parse(text.replace(/^\ufeff/,'')); }
    catch { throw Error('Choose a valid JSON draft saved by this tool.'); }
    return clean(data);
  }
  return {units,terms,currencies,orderMax,lineMax,blankItem,blank,example,clean,problems,format,csv,load};
})();
if(typeof module!=='undefined')module.exports=RFQ;
