'use strict'
/* To phan da keo cua thanh truot (.truot trong assets/bo-nut.css): dat --v = phan tram tu dau trai.
   Trang tu doi gia tri bang ma (khong co su kien input) thi goi window.toTruot(). */
;(() => {
  const mot = (r) => {
    const a = Number(r.min || 0), b = Number(r.max || 100)
    r.style.setProperty('--v', (b > a ? ((Number(r.value) - a) / (b - a)) * 100 : 0) + '%')
  }
  window.toTruot = () => document.querySelectorAll('input[type="range"]').forEach(mot)
  document.addEventListener('input', (e) => { if (e.target && e.target.type === 'range') mot(e.target) })
  window.toTruot()
})()
