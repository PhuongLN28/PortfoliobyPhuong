import type { Metadata } from 'next';
import { EditorScreen } from '@/components/editor/EditorScreen';

export const metadata: Metadata = { title: 'New post' };
export const dynamic = 'force-dynamic';

export default function NewPostPage() {
  return <EditorScreen post={null} />;
}
