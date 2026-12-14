const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createStore} = require('./store');
const {createNotesApi} = require('./notes');
function call(api, method, req = {}) {
  const response = {code:200, body:undefined, status(code){this.code=code;return this;},json(body){this.body=body;return this;},end(){return this;}};
  return api[method](req,response);
}
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'quick-notes-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file = path.join(dir,'notes.json');
  return {file, api:createNotesApi(createStore(file))};
}
test('empty list and trimmed note with UUID, timestamp, status 201',t=>{
  const {api}=fixture(t); assert.deepEqual(call(api,'list').body,[]);
  const r=call(api,'create',{body:{text:'  hello  '}}); assert.equal(r.code,201); assert.equal(r.body.text,'hello'); assert.match(r.body.id,/^[\da-f-]{36}$/); assert.ok(Number.isFinite(Date.parse(r.body.createdAt))); assert.equal(call(api,'list').body[0].id,r.body.id);
});
test('invalid note values rejected, 500 characters accepted',t=>{
  const {api}=fixture(t); for(const body of [undefined,{}, {text:123},{text:'   '},{text:'x'.repeat(501)}]) assert.equal(call(api,'create',{body}).code,400); assert.equal(call(api,'create',{body:{text:'x'.repeat(500)}}).code,201);
});
test('newest first, HTML stored literally and file survives reopening',t=>{
  const {api,file}=fixture(t); const old=call(api,'create',{body:{text:'old'}}).body; const newer=call(api,'create',{body:{text:'<b>hi</b>'}}).body; const reopened=createNotesApi(createStore(file)); assert.deepEqual(call(reopened,'list').body.map(n=>n.id),[newer.id,old.id]); assert.equal(call(reopened,'list').body[0].text,'<b>hi</b>');
});
test('edit preserves id and creation time, validates text and unknown id',t=>{
  const {api}=fixture(t); const n=call(api,'create',{body:{text:'original'}}).body; const r=call(api,'update',{params:{id:n.id},body:{text:' revised '}}); assert.equal(r.code,200); assert.equal(r.body.text,'revised'); assert.equal(r.body.createdAt,n.createdAt); assert.ok(r.body.updatedAt); assert.equal(call(api,'update',{params:{id:n.id},body:{text:''}}).code,400); assert.equal(call(api,'update',{params:{id:'missing'},body:{text:'x'}}).code,404);
});
test('delete existing note with 204, absent note with 404',t=>{
  const {api}=fixture(t); const n=call(api,'create',{body:{text:'delete me'}}).body; assert.equal(call(api,'remove',{params:{id:n.id}}).code,204); assert.deepEqual(call(api,'list').body,[]); assert.equal(call(api,'remove',{params:{id:n.id}}).code,404);
});
