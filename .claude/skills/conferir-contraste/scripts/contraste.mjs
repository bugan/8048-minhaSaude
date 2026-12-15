// Uso: node contraste.mjs "<texto>" "<fundo>" "rótulo" [min]  (repita trios quantas vezes quiser)
const OVER = process.env.OVER || '#ffffff'
const parse = (h) => {
  let s = h.replace('#', '')
  if (s.length === 3 || s.length === 4) s = [...s].map((c) => c + c).join('')
  if (![6, 8].includes(s.length) || /[^0-9a-f]/i.test(s)) throw new Error(`Cor inválida: ${h}`)
  const n = (i) => parseInt(s.slice(i, i + 2), 16)
  return { r: n(0), g: n(2), b: n(4), a: s.length === 8 ? n(6) / 255 : 1 }
}
const over = (c, base) => ({ r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) })
const lum = ({ r, g, b }) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}
const args = process.argv.slice(2)
if (args.length < 3) { console.error('Uso: contraste.mjs <texto> <fundo> <rótulo> [min] ...'); process.exit(2) }
let fail = 0
for (let i = 0; i < args.length; ) {
  const [fg, bg, label] = args.slice(i, i + 3); i += 3
  let min = 4.5
  if (args[i] && /^\d+(\.\d+)?$/.test(args[i])) min = Number(args[i++])
  const base = over(parse(bg), parse(OVER))
  const text = over(parse(fg), base)
  const [a, b] = [lum(text), lum(base)]
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  const ok = ratio >= min
  if (!ok) fail = 1
  console.log(`${ok ? 'OK   ' : 'FALHA'} ${ratio.toFixed(2)}:1 (mín ${min})  ${label}  [${fg} em ${bg}]`)
}
process.exit(fail)
