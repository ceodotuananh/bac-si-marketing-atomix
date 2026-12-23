import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'

/** Chạy cùng một handler AI Coach như trên production khi `npm run dev`, để key không bao giờ xuống trình duyệt. */
function aiCoachDev(env: Record<string, string>): Plugin {
  return {
    name: 'apex-ai-coach-dev',
    configureServer(server) {
      server.middlewares.use('/api/ai-coach', async (req, res) => {
        try {
          const { handleCoach } = await server.ssrLoadModule('/server/coach.ts')
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const request = new Request('http://localhost/api/ai-coach', {
            method: req.method, headers,
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
          })
          const response: Response = await handleCoach(request, { ...env, ...process.env, APEX_DEV: '1' })
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          if (response.body) Readable.fromWeb(response.body as unknown as NodeReadableStream).pipe(res)
          else res.end()
        } catch (e) {
          server.config.logger.error(String(e))
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: 'Lỗi máy chủ AI Coach.' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), aiCoachDev(loadEnv(mode, process.cwd(), ''))],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('/src/content/')) return 'content'
          if (id.includes('node_modules')) {
            if (/recharts|d3-|victory|redux|immer/.test(id)) return 'charts'
            if (/supabase/.test(id)) return 'supabase'
            if (/react|scheduler/.test(id) && !/lucide/.test(id)) return 'react'
          }
        },
      },
    },
  },
}))
