import { colors } from './tokens';

export type PostStatus = keyof typeof colors.status;

const labels: Record<PostStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  scheduled: 'Scheduled',
};

/** Pill trạng thái bài. `dot` = có chấm tròn (như cột Status ở bảng), tắt để dùng pill gọn ở Post settings. */
export function StatusPill({ status, dot = true }: { status: PostStatus; dot?: boolean }) {
  const c = colors.status[status];
  return (
    <span
      className="inline-flex items-center gap-[6px] rounded-chip px-[10px] py-1 font-sans text-[12px] font-semibold leading-[15px]"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="size-[6px] rounded-full"
          style={{ backgroundColor: c.fg }}
        />
      )}
      {labels[status]}
    </span>
  );
}
