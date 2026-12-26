import { type Diagram, edge, node } from '../diagrams';
import type { Language } from '../languages';

interface Names {
  aggregate: string;
  iterate: string;
  advance: string;
  fetchPage: string;
  loop: string;
}

function diagram({ aggregate, iterate, advance, fetchPage, loop }: Names): Diagram {
  return {
    cols: 3,
    nodes: [
      node('interface', aggregate, 'Aggregate', 0, 0, { member: iterate }),
      node('interface', 'Iterator', 'Iterator', 1, 0, { member: advance }),
      node('class', 'PagedUsers', 'Concrete Aggregate', 0, 1, { member: iterate }),
      node('class', 'PageIterator', 'Concrete Iterator', 1, 1, { member: advance }),
      node('class', 'UserApi', 'Nguồn dữ liệu', 2, 1, { member: fetchPage }),
    ],
    edges: [
      edge('implements', 'PagedUsers', aggregate),
      edge('implements', 'PageIterator', 'Iterator'),
      edge('creates', 'PagedUsers', 'PageIterator', { label: 'mỗi lần duyệt' }),
      edge('uses', 'PageIterator', 'UserApi', { label: 'tải khi cần' }),
    ],
    caption: `Chuyện số trang và trang cuối nằm trong PageIterator, nơi duyệt chỉ dùng vòng ${loop} bình thường.`,
  };
}

const variants: Partial<Record<Language, Diagram>> = {
  typescript: diagram({
    aggregate: 'Iterable',
    iterate: '[Symbol.iterator]()',
    advance: 'next()',
    fetchPage: 'fetchPage()',
    loop: 'for...of',
  }),
  python: diagram({
    aggregate: 'Iterable',
    iterate: '__iter__()',
    advance: '__next__()',
    fetchPage: 'fetch_page()',
    loop: 'for',
  }),
  php: diagram({
    aggregate: 'IteratorAggregate',
    iterate: 'getIterator()',
    advance: 'valid(), next()',
    fetchPage: 'fetchPage()',
    loop: 'foreach',
  }),
};

export default variants;
