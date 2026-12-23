import { handleCoach } from '../server/coach.js'

export const GET = (req: Request) => handleCoach(req, process.env)
export const POST = (req: Request) => handleCoach(req, process.env)
