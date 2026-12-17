import 'server-only';
import { auth } from '@/auth';
import { ApiError } from './api';
import { isSameOrigin } from './origin';

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/**
 * Bọc route handler của Studio: bắt buộc đã đăng nhập, request ghi phải cùng origin,
 * và đổi lỗi từ FastAPI thành JSON có status tương ứng.
 */
export function guarded<C>(handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    const session = await auth();
    if (!session?.user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (req.method !== 'GET' && !isSameOrigin(req)) {
      return Response.json({ error: 'Bad origin' }, { status: 403 });
    }
    try {
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: 'Internal error' }, { status: 500 });
    }
  };
}

export type IdCtx = { params: Promise<{ id: string }> };
