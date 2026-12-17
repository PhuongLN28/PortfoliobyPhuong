import { presignUpload } from '@/lib/api';
import { guarded } from '@/lib/route';

export const POST = guarded(async (req) => Response.json(await presignUpload(await req.json())));
