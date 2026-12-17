import { publishPost } from '@/lib/api';
import { guarded, type IdCtx } from '@/lib/route';

export const POST = guarded<IdCtx>(async (req, { params }) => {
  const body = (await req.json().catch(() => ({}))) as { scheduled_at?: string | null };
  return Response.json(await publishPost((await params).id, body.scheduled_at));
});
