import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'

/** Phần tối thiểu của Supabase Auth và PostgREST mà ứng dụng dùng. Mọi truy vấn chạy với role authenticated nên RLS là thật. */
const psql = (sql, vars = {}) => new Promise((ok, no) => {
  const p = execFile(process.env.PSQL, ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', ...Object.entries(vars).flatMap(([k, v]) => ['-v', `${k}=${v}`])], { maxBuffer: 5e7 }, (e, out, err) => (e ? no(new Error(err)) : ok(out.trim())))
  p.stdin.end(sql)
})
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const name = (s) => { if (!/^[a-z_]+$/.test(s)) throw new Error('tên không hợp lệ'); return s }

export function fakeSupabase(port) {
  const tokens = new Map(), refresh = new Map(), state = { offline: false }
  const session = (u) => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    const access_token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp, role: 'authenticated', n: randomUUID() })}.${b64('x')}`, refresh_token = randomUUID()
    tokens.set(access_token, u); refresh.set(refresh_token, u)
    return { access_token, refresh_token, token_type: 'bearer', expires_in: 3600, expires_at: exp, user: u }
  }
  const user = (r) => ({ id: r.id, aud: 'authenticated', role: 'authenticated', email: r.email, user_metadata: r.raw_user_meta_data, app_metadata: {}, created_at: new Date().toISOString() })
  const find = async (email) => JSON.parse((await psql(`select row_to_json(u) from auth.users u where email = :'e'`, { e: email })) || 'null')
  const srv = createServer((req, res) => {
    const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, prefer, x-client-info, x-supabase-api-version, content-profile, accept-profile, x-retry-count', 'access-control-allow-methods': '*' }); res.end(body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)) }
    let raw = ''
    req.on('data', (c) => (raw += c)).on('end', async () => {
      if (req.method === 'OPTIONS') return send(200)
      const u = new URL(req.url, 'http://x'), me = tokens.get((req.headers.authorization ?? '').slice(7))
      try {
        if (u.pathname.startsWith('/auth/v1/')) {
          const b = raw ? JSON.parse(raw) : {}, path = u.pathname.slice(9)
          if (path === 'signup') {
            if (await find(b.email)) return send(422, { code: 'user_already_exists', message: 'User already registered' })
            await psql(`insert into auth.users (email, password, raw_user_meta_data) values (:'e', :'p', :'m')`, { e: b.email, p: b.password, m: JSON.stringify(b.data ?? {}) })
            return send(200, session(user(await find(b.email))))
          }
          if (path === 'token' && u.searchParams.get('grant_type') === 'password') { const r = await find(b.email); return r && r.password === b.password ? send(200, session(user(r))) : send(400, { code: 'invalid_credentials', message: 'Invalid login credentials' }) }
          if (path === 'token') { const r = refresh.get(b.refresh_token); return r ? send(200, session(r)) : send(400, { code: 'refresh_token_not_found', message: 'x' }) }
          if (path === 'user') return me ? send(200, me) : send(401, { message: 'no' })
          if (path === 'logout') return send(204)
        }
        if (u.pathname.startsWith('/rest/v1/')) {
          if (state.offline) return send(503, { message: 'offline' })
          const t = name(u.pathname.slice(9)), q = u.searchParams, as = `set role ${me ? 'authenticated' : 'anon'}; set request.jwt.claim.sub = '${me?.id ?? ''}';\n`
          if (req.method === 'GET') return send(200, await psql(`${as}select coalesce(json_agg(x), '[]') from (select * from public.${t} order by id offset ${Number(q.get('offset') ?? 0)} limit ${Number(q.get('limit') ?? 1000)}) x`))
          if (req.method === 'POST') {
            const rows = [].concat(JSON.parse(raw)), cols = Object.keys(rows[0]).map(name)
            await psql(`${as}insert into public.${t} (${cols}) select ${cols} from jsonb_populate_recordset(null::public.${t}, :'r'::jsonb) on conflict (id) do update set ${cols.map((c) => `${c} = excluded.${c}`)}`, { r: JSON.stringify(rows) })
            return send(201)
          }
          if (req.method === 'DELETE') { const ids = q.get('id').slice(4, -1).split(',').map((s) => s.replace(/"/g, '')); await psql(`${as}delete from public.${t} where id = any(string_to_array(:'i', ',')::uuid[])`, { i: ids.join(',') }); return send(204) }
        }
        send(404, { message: `chưa giả lập ${req.method} ${u.pathname}` })
      } catch (e) { console.log('  [REST]', req.method, u.pathname, String(e.message).split('\n')[0]); send(400, { message: String(e.message) }) }
    })
  }).listen(port, '127.0.0.1')
  return { state, psql, close: () => srv.close() }
}
