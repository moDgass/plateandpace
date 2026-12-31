'use strict'
// Checklist data only. Budget and account details are intentionally out of scope.
const BasketExport = (() => {
  function lines(rows, picked, remaining) {
    if (rows.length !== picked.length) throw Error('Checklist and prices are out of sync')
    return rows.map(({store, name, pack, qty, cost}, i) => {
      const cents = Number.isFinite(cost) && cost >= 0 ? Math.round(cost) : null
      return {store, name, pack, qty, cents, picked: Boolean(picked[i])}
    }).filter(r => !remaining || !r.picked)
  }

  function stores(items) {
    const groups = new Map()
    for (const r of items) {
      if (!groups.has(r.store)) groups.set(r.store, {store:r.store, picked:0, left:0, missing:0, rows:0})
      const group = groups.get(r.store)
      group.rows++
      if (r.cents === null) group.missing++
      else if (r.picked) group.picked += r.cents
      else group.left += r.cents
    }
    return Array.from(groups.values())
  }

  function cell(value) {
    let text = String(value ?? '')
    if (/^[\s\uFEFF]*[=@+\-]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }

  function csv(items) {
    const fields = ['store','item','package','quantity','estimated_total_usd','price_status','picked']
    const data = items.map(r => [r.store, r.name, r.pack, r.qty,
      r.cents === null ? '' : (r.cents / 100).toFixed(2),
      r.cents === null ? 'unpriced' : 'priced', r.picked ? 'yes' : 'no'])
    return [fields, ...data].map(row => row.map(cell).join(',')).join('\r\n') + '\r\n'
  }
  return {lines, stores, csv}
})()
if (typeof module !== 'undefined') module.exports = BasketExport
