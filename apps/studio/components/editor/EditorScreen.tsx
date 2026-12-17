import type { AdminPost } from '@/lib/types';
import { Shell } from '../Shell';
import { EditorProvider } from './EditorProvider';
import { EditorTopBar } from './EditorTopBar';
import { EditorWorkspace } from './EditorWorkspace';

/** Màn hình Editor (node Figma 10:147). `post = null` là bài mới: chỉ được tạo ở lần autosave đầu tiên. */
export function EditorScreen({ post }: { post: AdminPost | null }) {
  return (
    <EditorProvider post={post}>
      <Shell topBar={<EditorTopBar />} activeStatus="draft" editingId={post?.id}>
        <EditorWorkspace />
      </Shell>
    </EditorProvider>
  );
}
