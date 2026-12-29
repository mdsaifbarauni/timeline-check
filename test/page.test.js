// Exercise the bundled event handlers with a small DOM stub, without a browser.
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
function page() {
  const elements={};
  const downloads=[];
  for (const [,id] of html.matchAll(/ id="([^"]+)"/g)) {
    elements[id] = {
      rows:[], textContent:'', focus(){}, append(){},
      replaceChildren(){ this.rows=[]; this.textContent=''; },
      insertRow(){
        const cells=[];
        this.rows.push(cells);
        return {insertCell(){const cell={}; cells.push(cell); return cell;}};
      }
    };
  }
  const document = {
    getElementById: id=>elements[id],
    createElementNS: ()=>({setAttribute(){}}),
    createElement: ()=>({click(){}})
  };
  const URL={createObjectURL(blob){downloads.push(blob); return 'blob:test';}};
  vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],
    {document,URL,Blob,setTimeout(){}});
  const choose = text=>elements.file.onchange({target:{files:[{text:async()=>text}]}});
  return {elements,downloads,choose};
}
test('demo, filtering and clear', () => {
  const {elements:e}=page();
  e.demo.onclick();
  assert.equal(e.rows.rows.length,3);
  e.filter.value='short';
  e.filter.onchange();
  assert.equal(e.rows.rows.length,1);
  assert.equal(e.rows.rows[0][2].textContent,'500 m');
  e.reset.onclick();
  assert.equal(e.result.hidden,true);
  assert.equal(e.rows.rows.length,0);
});
test('malformed file clears stale results and hides sensitive text', async () => {
  const {elements:e,choose}=page();
  e.demo.onclick();
  await choose('PRIVATE');
  assert.match(e.message.textContent,/Invalid JSON/);
  assert.doesNotMatch(e.message.textContent,/PRIVATE/);
  assert.equal(e.result.hidden,true);
});
test('large result set paginates and exports only counts', async () => {
  const {elements:e,choose,downloads}=page();
  await choose(JSON.stringify({semanticSegments:Array(53).fill({activity:{name:'PRIVATE'}})}));
  assert.equal(e.rows.rows.length,50);
  e.more.onclick();
  assert.equal(e.rows.rows.length,53);
  assert.equal(e.more.hidden,true);
  e.save.onclick();
  const text=await downloads[0].text();
  assert.doesNotMatch(text,/PRIVATE|findings/);
  assert.equal(JSON.parse(text).totals.incomplete,53);
});
