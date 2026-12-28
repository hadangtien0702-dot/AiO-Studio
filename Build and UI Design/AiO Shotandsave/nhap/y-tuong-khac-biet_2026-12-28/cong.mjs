// Cong thu: cho app AI nhin vao MOT thu muc khay (chi doc). MCP qua stdio, khong thu vien ngoai.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
const KHAY = process.argv[2], NK = path.join(path.dirname(KHAY), 'nhat-ky.txt')
const ghi = (o) => process.stdout.write(JSON.stringify(o) + '\n')
const ds = () => fs.readdirSync(KHAY).filter((f) => /\.jpe?g$/i.test(f)).map((f) => ({ ten: f, luc: fs.statSync(path.join(KHAY, f)).mtime })).sort((a, b) => b.luc - a.luc)
const CONG_CU = [
  { name: 'khay_danh_sach', description: 'Danh sach anh dang co trong khay Shot & Save, moi nhat truoc.', inputSchema: { type: 'object', properties: {} } },
  { name: 'khay_xem', description: 'Xem hinh cua mot hoac nhieu anh trong khay theo ten (toi da 9).', inputSchema: { type: 'object', properties: { ten: { type: 'array', items: { type: 'string' } } }, required: ['ten'] } },
]
readline.createInterface({ input: process.stdin }).on('line', (l) => {
  let m; try { m = JSON.parse(l) } catch { return }
  if (m.id === undefined) return
  const tra = (result) => ghi({ jsonrpc: '2.0', id: m.id, result })
  if (m.method === 'initialize') return tra({ protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'shot-and-save', version: '0.0.1' } })
  if (m.method === 'tools/list') return tra({ tools: CONG_CU })
  if (m.method === 'tools/call') {
    fs.appendFileSync(NK, m.params.name + ' ' + JSON.stringify(m.params.arguments || {}) + '\n')
    if (m.params.name === 'khay_danh_sach') return tra({ content: [{ type: 'text', text: ds().map((x) => x.ten).join('\n') }] })
    const co = new Set(ds().map((x) => x.ten)), xin = (m.params.arguments.ten || []).filter((t) => co.has(t)).slice(0, 9) // chi ten co trong khay, khong duong dan
    return tra({ content: xin.flatMap((t) => [{ type: 'text', text: t }, { type: 'image', data: fs.readFileSync(path.join(KHAY, t)).toString('base64'), mimeType: 'image/jpeg' }]) })
  }
  ghi({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'khong co ' + m.method } })
})
