import { createServer } from 'node:http'
/** Giả lập Messages API (SSE) để kiểm thử luồng AI Coach mà không gọi Internet. */
export const fakeAnthropic = (port) => {
  const seen = []
  const srv = createServer((req, res) => {
    let b = ''
    req.on('data', (c) => (b += c)).on('end', () => {
      seen.push(JSON.parse(b))
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      const ev = (type, d) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`)
      ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } })
      ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
      for (const t of ['## Giả định yếu nhất\n', '- Bạn **chưa có bằng chứng** về nhu cầu.\n', '## Hành động tiếp theo\n', '1. Hỏi 5 khách trong 7 ngày.']) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } })
      ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 9 } }); ev('message_stop', {}); res.end()
    })
  }).listen(port, '127.0.0.1')
  return { seen, close: () => srv.close() }
}
