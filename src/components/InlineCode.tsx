/** Hiển thị phần nằm trong dấu backtick thành code. */
export function InlineCode({ text }: { text: string }) {
  return text.split('`').map((part, index) =>
    index % 2 ? (
      <code key={index} className="rounded bg-sunken px-1 py-0.5 font-mono text-[0.88em]">
        {part}
      </code>
    ) : (
      part
    ),
  );
}
