import { handleCoach } from '../../server/coach.js'

export default (req: Request) => handleCoach(req, process.env)
export const config = { path: '/api/ai-coach' }
