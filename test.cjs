'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const R=require('./core');
test('blank request can be saved but cannot be exported',()=>{
  const a=R.blank();
  assert.equal(R.problems(a).length,2);
  assert.throws(()=>R.format(a));
  assert.throws(()=>R.csv(a));
  assert.deepEqual(R.load(JSON.stringify(a)),a);
});
test('quantities must be integers within bounds',()=>{
  const a=R.example();
  for(const q of ['0','1.1','001','+2','-5','1e5','9999999999','NaN','']) {
    a.items[0].qty=q;
    assert.throws(()=>R.format(a));
  }
  a.items[0].qty='999999999';
  assert.ok(R.format(a).includes('999999999 pieces'));
});
test('named place and real calendar dates are checked',()=>{
  const a=R.example();
  a.place='';
  assert.throws(()=>R.csv(a),/place or port/);
  a.term=R.terms[0];
  a.deadline='2028-02-29';
  assert.ok(R.format(a).includes('2028-02-29'));
  a.deadline='2027-02-29';
  assert.throws(()=>R.format(a));
});
test('mixed units, punctuation, non-ASCII text and multiple parts survive',()=>{
  const a=R.example();
  a.items.push({...R.blankItem(),part:'角码, 3" / é',qty:'120',unit:'sets',requirements:'A\nB'});
  const csv=R.csv(a);
  assert.ok(csv.startsWith('\ufeff'));
  assert.equal(csv.trim().split('\r\n').length,3);
  assert.ok(csv.includes('"角码, 3"" / é"'));
  assert.ok(csv.includes('"A B"'));
  assert.ok(R.format(a).includes('120 sets'));
  assert.deepEqual(R.load(JSON.stringify(a)),a);
});
test('CSV neutralizes formula prefixes in every field including hidden whitespace',()=>{
  for(const op of ['=','+','-','@','＝','＋','－','＠']){
    const a=R.example();
    a.project=' \t'+op+'2+2';
    a.items[0].reference='\u200b'+op+'2+2';
    const csv=R.csv(a);
    assert.ok(csv.includes('"'+String.fromCharCode(39)+op+'2+2"'));
    assert.ok(csv.includes('"'+String.fromCharCode(39)+'\u200b'+op+'2+2"'));
  }
});
test('malformed or oversized files and unrecognized options do not load',()=>{
  const a=R.example();
  for(const bad of ['{}','{',' '.repeat(400001),'null',JSON.stringify({...a,version:2}),
    JSON.stringify({...a,items:[]}),JSON.stringify({...a,term:'made up'}),
    JSON.stringify({...a,items:Array(21).fill(a.items[0])}),JSON.stringify({...a,notes:'a'.repeat(1001)})])
      assert.throws(()=>R.load(bad));
  const safe=R.load(JSON.stringify({...a,unused:'anything',items:[{...a.items[0],unused:123}]}));
  assert.deepEqual(safe,a);
});
test('input cannot add object properties or change the document schema',()=>{
  const a=R.example();
  const raw=JSON.stringify(a).replace('{"version"', '{"__proto__":{"payload":true},"version"');
  assert.deepEqual(R.load(raw),a);
  assert.equal({}.payload,undefined);
});
test('example files match current outputs',()=>{
  const read=n=>fs.readFileSync(path.join(__dirname,'example.'+n),'utf8').replace(/\r\n/g,'\n');
  const a=R.load(read('json'));
  assert.deepEqual(a,R.example());
  assert.equal(read('txt'),R.format(a)+'\n');
  assert.equal(read('csv'),R.csv(a).replace(/\r\n/g,'\n'));
});
