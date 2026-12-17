import { deletePost, getPost, updatePost } from '@/lib/api';
import { guarded, type IdCtx } from '@/lib/route';

export const GET = guarded<IdCtx>(async (_req, { params }) =>
  Response.json(await getPost((await params).id)),
);

export const PATCH = guarded<IdCtx>(async (req, { params }) =>
  Response.json(await updatePost((await params).id, await req.json())),
);

export const DELETE = guarded<IdCtx>(async (_req, { params }) => {
  await deletePost((await params).id);
  return new Response(null, { status: 204 });
});
