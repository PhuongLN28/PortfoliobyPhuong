import { duplicatePost } from '@/lib/api';
import { guarded, type IdCtx } from '@/lib/route';

export const POST = guarded<IdCtx>(async (_req, { params }) =>
  Response.json(await duplicatePost((await params).id), { status: 201 }),
);
