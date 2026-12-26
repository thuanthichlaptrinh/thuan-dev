import { textWidth } from './flow.ts';

export interface Participant {
  id: string;
  label: string;
  x: number;
}

export type SequenceStep =
  | { type: 'message'; from: number; to: number; label: string; reply: boolean; self: boolean; y: number }
  | { type: 'note'; tone: 'note' | 'warn'; left: number; width: number; height: number; lines: string[]; y: number };

export interface SequenceLayout {
  width: number;
  height: number;
  participants: Participant[];
  boxWidth: number;
  steps: SequenceStep[];
  caption: string;
  warnings: string[];
}

const WIDTH = 688;
const HEAD = 38;
const STEP = 42;
const MESSAGE = /^(\w+) (->|-->) (\w+): (.+)$/;
const NOTE = /^(note|warn) (\w+)(?:,\s*(\w+))?: (.+)$/;
const PARTICIPANT = /^(\w+): (.+)$/;

function wrap(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Đọc khối ```sequence trong Markdown. Cú pháp mô tả ở docs/viet-bai.md. */
export function layoutSequence(source: string): SequenceLayout {
  const lines = source.split('\n').map((line) => line.trim()).filter(Boolean);
  const warnings: string[] = [];
  const isPlain = (line: string) => !MESSAGE.test(line) && !NOTE.test(line) && !line.startsWith('caption: ');
  const people = lines.filter(isPlain).map((line) => {
    const match = line.match(PARTICIPANT);
    if (!match) throw new Error(`Sơ đồ sequence: không hiểu dòng "${line}"`);
    return { id: match[1]!, label: match[2]! };
  });
  if (people.length < 2 || people.length > 5) throw new Error(`Sơ đồ sequence: cần 2 đến 5 bên, đang có ${people.length}`);

  const column = WIDTH / people.length;
  const boxWidth = Math.min(150, column - 14);
  const participants = people.map((person, i): Participant => ({ ...person, x: column * (i + 0.5) }));
  const xOf = (id: string) => {
    const found = participants.find((person) => person.id === id);
    if (!found) throw new Error(`Sơ đồ sequence: chưa khai báo bên "${id}"`);
    return found.x;
  };
  for (const { label } of people) if (textWidth(label, 13) > boxWidth - 10) warnings.push(`tên quá dài: "${label}"`);

  const steps: SequenceStep[] = [];
  let caption = '';
  let y = HEAD + 14;
  for (const line of lines) {
    const message = line.match(MESSAGE);
    const note = line.match(NOTE);
    if (line.startsWith('caption: ')) caption = line.slice('caption: '.length);
    else if (message) {
      const [, fromId = '', arrow, toId = '', label = ''] = message;
      const [from, to] = [xOf(fromId), xOf(toId)];
      const self = from === to;
      y += self ? STEP + 8 : STEP;
      steps.push({ type: 'message', from, to, label, reply: arrow === '-->', self, y });
      const room = self ? WIDTH - from - 48 : Math.abs(to - from) - 14;
      if (textWidth(label, 12.5) > room) warnings.push(`chữ dài hơn mũi tên: "${label}"`);
    } else if (note) {
      const [, tone, a = '', b = a, text = ''] = note;
      const [first, last] = [Math.min(xOf(a), xOf(b)), Math.max(xOf(a), xOf(b))];
      const width = Math.min(WIDTH - 4, last - first + Math.max(150, column - 10));
      const left = Math.min(Math.max(2, (first + last) / 2 - width / 2), WIDTH - width - 2);
      const wrapped = wrap(text, width - 24, 12.5);
      const height = wrapped.length * 18 + 14;
      y += 16;
      steps.push({ type: 'note', tone: tone as 'note' | 'warn', left, width, height, lines: wrapped, y });
      y += height - 8;
    }
  }
  if (!caption) throw new Error('Sơ đồ sequence: thiếu dòng "caption: ..."');
  return { width: WIDTH, height: y + 26, participants, boxWidth, steps, caption, warnings };
}
