'use strict'
// Local imports stay separate from retailer-verified quotes. Raw pasted text never goes to storage or a server.
function walmartInvite(){
 const nearby=storeRows().filter(v=>v.wm),r=nearby.find(v=>String(v.id)===priceBranch)||nearby[0]
 if(!r)return ''
 return `<div class="wmInvite"><div>${ic('pin',18)}<span><strong>Walmart #${r.wm}</strong><small>${r.addr}</small></span></div>${btn('wmImport:'+r.id,'Import cart prices','btn subtle')}</div>`
}
function wmDay(){
 const now=new Date()
 return new Date(now.valueOf()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
function openWalmart(id){
 const r=storeRows().find(x=>x.id===id&&x.wm)
 if(!r||!saveListDraft())return
 const anchor=$('#itemBranches')&&dialog.open?shopPick:''
 const stores=storeRows().filter(v=>v.wm)
 modal('Import Walmart prices',`<form id="importWM" autocomplete="off">
 <label ${stores.length===1?'hidden':''}>Pickup store<select name="branch" id="wmBranch">${options(stores.map(x=>[x.id,displayBranch(x)+' · '+x.addr]),id)}</select></label>
 <div id="wmStore"></div>
 <p class="fine">Select the same pickup store at Walmart. Copy product names or UPCs with prices from your cart or receipt, one item per line. Leave out contact, order and payment details.</p>
 <label>Items and prices<textarea name="lines" spellcheck="false" maxlength="6000" rows="5" required placeholder="Product name, size  $0.00&#10;UPC  $0.00"></textarea></label>
 <label>Price date<input type="date" name="day" min="2000-01-01" max="${wmDay()}" value="${wmDay()}" required></label>
 <p class="fine">Review up to 25 items at a time. Pasted text stays on this device. Only items you confirm are added to your list.</p>
 <div class="error" role="alert"></div>${submit('Review prices')}</form>`)
 $('#wmBranch').value=String(id)
 $('#importWM').dataset.pack=anchor
 wmLocation()
 loadStock()
}
function wmLocation(){
 const r=storeRows().find(x=>x.wm&&x.id===+$('#wmBranch').value)
 if(r)$('#wmStore').innerHTML=`<strong>Walmart #${r.wm}</strong> · ${r.addr}<div class="itemActions">${officialLink(r,'Store details')}${ext('https://www.walmart.com/cart','Open Walmart cart')}</div>`
}
function readWM(text,store){
 const lines=text.split(/\r?\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean)
 const found=[],ids=[...text.matchAll(/\b(?:store|supercenter|walmart|st)\s*(?:#|no\.?)\s*0*(\d{1,6})\b/gi)]
 if(ids.some(m=>Number(m[1])!==Number(store)))return {error:'The store number in this text differs from the selected Walmart. Check your pickup store.'}
 const skip=/\b(?:tax|subtotal|total|transaction|change due|cash|checkout|debit|credit|visa|discover|mastercard|amex|ebt|tender|payment|balance|fees?|delivery|tip|shipping|order|saving[s]?|discount|coupon|returns?|refund|phone|address|paid|rewards|was|you save|walmart\+|estimated|store #|per lb)\b|@|\d{15}|https?:|<|>|\b\d{3}[- ]\d{3}[- ]\d{4}\b/i
 let previous='',ignored=0
 for(const line of lines){
  const qty=line.match(/^qty\.?\s*:?\s*(\d{1,2})$/i)
  if(qty&&+qty[1]>0&&previous){previous=qty[1]+' x '+previous;continue}
  if(skip.test(line)||line.length>200||/[-−]\s*\$|\/\s*(?:lb|oz|ea|ct)\b|¢\s*\//i.test(line)){
   previous='';if(/\.\d\d/.test(line))ignored++;continue
  }
  const money=line.match(/(?:^|\s|(?=\$))\$?\s*(\d{1,3})\.(\d\d)(?:\s*[a-z])?$/i)
  if(!money){
   if(/\$/.test(line))ignored++
   previous=!/\$|^qty\b|^add\b|^remove\b|^save\b|^pickup\b/i.test(line)&&/[a-z]{2}|\d{8}/i.test(line)?line:''
   continue
  }
  let label=(line.slice(0,money.index).trim()||previous).trim()
  previous=''
  const total=Number(money[1]+money[2])
  const count=label.match(/^(?:qty\s*:?\s*(\d{1,2})|(\d{1,2})\s*x)\s+/i)
  const quantity=Number(count?.[1]||count?.[2]||1)
  if(count)label=label.slice(count[0].length)
  if(!total||!quantity||quantity>total||/\$|(?:^|\s)\d+\.\d{2}\s*$|^\d+$/.test(label)&&!/^\d{8,14}$/.test(label)||!/[a-z]{2}|\d{8}/i.test(label)){ignored++;continue}
  const title=textClean(label)
  if(!title||title.length>120){ignored++;continue}
  found.push({title,total,quantity})
 }
 if(!found.length)return {error:'No item prices recognized. Copy each product name or UPC followed by its price, such as “Milk 1 gal $3.50”.'}
 if(found.length>25)return {error:'Import up to 25 items at once. Split this list into smaller batches.'}
 return {found,ignored}
}
function wmSuggestions(title,anchor){
 const id=title.match(/\b\d{8,14}\b/)?.[0]?.replace(/^0+/,'')
 const mapped=id&&(barKeys[id]||'u'+id)
 if(mapped&&stockBook.has(mapped))return {keys:[mapped],barcode:true}
 const words=[...new Set(searchName(title).split(' ').filter(v=>v.length>2&&/[a-z]/.test(v)))].slice(0,9)
 const scores=[]
 if(words.length)for(const [k,it] of stockBook){
  const weight=words.filter(w=>it.key.includes(w)).length
  if(weight<Math.min(2,words.length))continue
  const size=it.pack&&searchName(title).includes(searchName(it.pack))?6:0
  const rank=weight*3+size+(p.buy?.[k]?5:0)+(k.startsWith('i')?2:0)
  scores.push({k,rank})
 }
 const keys=scores.sort((a,b)=>b.rank-a.rank).slice(0,6).map(x=>x.k)
 if(anchor&&stockBook.has(anchor)&&!keys.includes(anchor))keys.unshift(anchor)
 for(const [k] of shoppingEntries())if(!keys.includes(k)&&keys.length<28)keys.push(k)
 return {keys,barcode:false}
}
async function parseWalmart(form){
 const r=storeRows().find(v=>v.wm&&v.id===+form.elements.branch.value)
 if(!r)return
 const error=form.querySelector('[role=alert]'),day=form.elements.day.value
 const result=readWM(form.elements.lines.value,r.wm)
 if(result.error){error.textContent=result.error;return}
 const {found,ignored}=result
 if(!products.length&&catalogReady){
  error.textContent='Looking for package matches…'
  await catalogReady.catch(()=>{})
  if(!form.isConnected||!dialog.open||+form.elements.branch.value!==r.id)return
 }
 const fields=found.map(({title,total,quantity},i)=>{
  const {keys,barcode}=wmSuggestions(title,form.dataset.pack)
  const choices=keys.map(k=>[k,lineName(k)+(p.buy?.[k]?' · on list':'')])
  return `<fieldset class="wmItem" data-row="${i}"><legend>${i+1}. ${title}</legend>
  <label>${barcode?'Barcode match':'Choose the exact package'}<select name="k${i}" required>
  ${options([['','Choose a package…'],...choices,['new','New item · use name above'],['skip','Skip this item']],barcode?keys[0]:'')}</select></label>
  <small class="wmPicked"></small>
  <div class="wmValues"><label>Line total ($)<input type="number" inputmode="decimal" name="cost${i}" required step=".01" min=".01" max="999.99" value="${(total/100).toFixed(2)}"></label>
  <label>Packages<input type="number" inputmode="numeric" name="qty${i}" min="1" max="99" required value="${quantity}"></label></div>
  <small class="unitPreview"></small></fieldset>`
 }).join('')
 modal('Review Walmart prices',`<form id="confirmWM" data-index="${r.id}" data-day="${day}">
 <div><strong>${displayBranch(r)} · ${day}</strong><p>${r.addr}</p></div>
 <p class="fine">${found.length} item${found.length===1?'':'s'} found. ${ignored?ignored+' other price lines skipped. ':''}Check sizes, line totals and quantities. Choosing an existing package updates its count and your price at this store. A new item has no automatic matches.</p>
 ${fields}<p class="fine" role="status" id="wmPreview"></p>
 <label class="check"><input type="checkbox" required name="confirmed">I checked the prices, packages and store #${r.wm}.</label>
 <div role="alert" class="error"></div>${submit('Add to my list')}${btn('wmImport:'+r.id,'Start over','textbtn')}</form>`)
 const next=$('#confirmWM')
 next.rowsFound=found
 next.addEventListener('input',()=>wmPreview(next))
 wmPreview(next)
}
function wmPreview(f){
 let sum=0,count=0
 for(const {dataset:{row:i}} of f.querySelectorAll('.wmItem')){
  const qty=Number(f.elements['qty'+i].value),total=Math.round(Number(f.elements['cost'+i].value)*100)
  const key=f.elements['k'+i].value,price=Math.round(total/qty)
  f.elements['cost'+i].disabled=f.elements['qty'+i].disabled=key==='skip'
  const match=f.querySelector('[data-row="'+i+'"] .wmPicked')
  match.textContent=stockBook.has(key)?lineName(key):''
  match.hidden=!match.textContent
  const preview=f.querySelector('[data-row="'+i+'"] .unitPreview')
  preview.textContent=qty>0&&total>0?money(price)+' per package'+(price*qty!==total?' · rounded to nearest cent':''):''
  if(key&&key!=='skip'&&qty>0&&total>0){sum+=price*qty;count++}
 }
 $('#wmPreview').textContent=count+' selected · '+money(sum)+' before tax and fees'
}
function commitWalmart(f){
 const r=storeRows().find(x=>x.id===+f.dataset.index&&x.wm)
 if(!r||!f.elements.confirmed.checked||!f.rowsFound)return
 const msg=f.querySelector('[role=alert]'),pending=new Map()
 let id=Date.now()
 for(const [i,row] of f.rowsFound.entries()){
  let k=f.elements['k'+i].value
  if(k==='skip')continue
  const qty=Number(f.elements['qty'+i].value),price=Math.round(Number(f.elements['cost'+i].value)*100/qty)
  if(!Number.isInteger(price)||price<=0||price>99999||!Number.isInteger(qty)||qty<1||qty>99){msg.textContent='Check the total and quantity for each line.';return}
  let it=stockBook.get(k)
  if(k==='new'){
   while(stockBook.has('c'+id))id++
   k='c'+id++
   it={k,name:row.title,pack:'1 package',key:searchName(row.title)}
  }
  if(!it||pending.has(k)){msg.textContent='Use one row per package. Combine duplicate totals and quantities, then skip the extra row.';return}
  pending.set(k,{it,qty,price})
 }
 if(!pending.size){msg.textContent='Choose at least one item.';return}
 p.buy??={}
 for(const [k,{it,qty,price}] of pending){
  stockBook.set(k,it)
  p.buy[k]={name:it.name,pack:it.pack,qty}
  itemPrices.set(itemTag(r,k),{price,user:true,date:f.dataset.day,source:'cart'})
  checkedItems.delete(itemTag(r,k))
 }
 variants=[];listRefresh=null;syncPurchases();persist()
 compareOpen(r.id);toast('Added '+pending.size+' prices for Walmart #'+r.wm)
}

// Clear an unsubmitted paste as soon as the sheet is dismissed.
document.addEventListener('close',e=>{
 const paste=e.target.querySelector?.('#importWM textarea')
 if(paste&&!e.target.open)paste.value=''
},true)
