import { createPost } from '@/lib/api';
import { guarded } from '@/lib/route';

export const POST = guarded(async (req) => {
  const body = await req.json();
  return Response.json(await createPost(body), { status: 201 });
});
