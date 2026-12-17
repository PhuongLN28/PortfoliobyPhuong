import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditorScreen } from '@/components/editor/EditorScreen';
import { ApiError, getPost } from '@/lib/api';

export const metadata: Metadata = { title: 'Edit post' };
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  try {
    return <EditorScreen post={await getPost(id)} />;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}
