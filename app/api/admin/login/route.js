import { json, sameOrigin, setupProblem, signIn } from '@/lib/auth';

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'Request blocked.' }, 403);
  const problem = setupProblem();
  if (problem) return json({ error: problem }, 503);
  try {
    const { password, trust } = await req.json();
    const { status, error } = await signIn(password, trust);
    return json(error ? { error } : { ok: true }, status);
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not reach the database. Try again in a moment.' }, 500);
  }
}
