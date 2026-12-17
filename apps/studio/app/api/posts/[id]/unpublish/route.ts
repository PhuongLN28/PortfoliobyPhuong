import { unpublishPost } from '@/lib/api';
import { guarded, type IdCtx } from '@/lib/route';

export const POST = guarded<IdCtx>(async (_req, { params }) =>
  Response.json(await unpublishPost((await params).id)),
);
