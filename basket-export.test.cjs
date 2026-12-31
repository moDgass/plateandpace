const test = require('node:test')
const assert = require('node:assert/strict')
const {lines, stores, csv} = require('./basket-export')
const rows = [
  {store:'Shop A',name:'Apples',qty:2,cost:349,privateNote:'omit'},
  {store:'Shop B',name:'Bread',qty:1,cost:null},
  {store:'Shop A',name:'Beans',qty:1,cost:0},
  {store:'Shop A',name:'Rice',qty:2,cost:659}
]
const picked = [true,false,false,false]
test('line subtotals keep cents and distinguish zero from unknown',()=>{
  const all = lines(rows,picked,false)
  assert.deepEqual(stores(all),[
    {store:'Shop A',picked:349,left:659,missing:0,rows:3},
    {store:'Shop B',picked:0,left:0,missing:1,rows:1}])
  assert.match(csv(all),/"0.00","priced"/)
  assert.match(csv(all),/"","unpriced"/)
  assert.doesNotMatch(csv(all),/omit/)
})
test('remaining export follows checkboxes and rejects stale inputs',()=>{
  assert.doesNotMatch(csv(lines(rows,picked,true)),/Apples/)
  assert.equal(lines(rows,rows.map(()=>true),true).length,0)
  assert.throws(()=>lines(rows,[],false))
})
test('spreadsheet formulas and embedded quotes are escaped',()=>{
  const text=csv(lines([{name:'  =1+1',pack:'6" rolls',store:'@shop',qty:1,cost:90}],[true]))
  assert.ok(text.includes("'  =1+1") && text.includes("'@shop") && text.includes('6"" rolls'))
})
