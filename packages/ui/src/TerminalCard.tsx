import { cn } from './cn';

export type TerminalToken = {
  kind: 'plain' | 'comment' | 'key' | 'string' | 'cursor';
  text: string;
};
export type TerminalLine = readonly TerminalToken[];

const tokenClass: Record<TerminalToken['kind'], string> = {
  plain: 'text-code-text',
  comment: 'text-terminal-comment',
  key: 'text-terminal-key',
  string: 'text-accent-bright',
  cursor: 'text-accent-bright',
};

type TerminalCardProps = {
  filename: string;
  lines: readonly TerminalLine[];
  className?: string;
};

/** Card terminal ở Hero: text có tô màu cú pháp, con trỏ nhấp nháy bằng CSS (.cursor-blink). */
export function TerminalCard({ filename, lines, className }: TerminalCardProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-card border border-terminal-border bg-code-bg shadow-terminal',
        className,
      )}
    >
      <div className="flex items-center gap-2 bg-terminal-bar px-5 py-4" aria-hidden="true">
        <span className="size-3 rounded-full bg-terminal-red" />
        <span className="size-3 rounded-full bg-terminal-yellow" />
        <span className="size-3 rounded-full bg-terminal-green" />
        <span className="ml-2 whitespace-pre font-mono text-mono-sm text-terminal-comment">{`  ${filename}`}</span>
      </div>
      <pre className="overflow-x-auto p-7 font-mono text-[15px] leading-[175%]">
        <code>
          {lines.map((line, i) => (
            <div key={i} className="whitespace-pre">
              {line.length === 0 ? '\u00A0' : null}
              {line.map((t, j) => (
                <span
                  key={j}
                  className={cn(tokenClass[t.kind], t.kind === 'cursor' && 'cursor-blink')}
                >
                  {t.text}
                </span>
              ))}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
