import { DIAGRAM_VARIANTS } from './diagram-variants';
import { type Diagram, DIAGRAMS, type NodeKind } from './diagrams';
import { DEFAULT_LANGUAGE, type Language, LANGUAGE_IDS, LANGUAGES } from './languages';

export type Stereotypes = Record<NodeKind, string>;

/** Chữ nhỏ phía trên tên class, theo cách gọi của từng ngôn ngữ. */
function stereotypesOf(language: Language): Stereotypes {
  const { interfaceName, recordName } = LANGUAGES[language];
  return { interface: `«${interfaceName}»`, abstract: '«abstract»', record: `«${recordName}»`, class: '' };
}

export interface LocalizedDiagram {
  diagram: Diagram;
  stereotypes: Stereotypes;
  /** Các ngôn ngữ dùng chung sơ đồ này. */
  languages: Language[];
}

/** Đổi `placeOrder()` thành `place_order()`. Tên class viết hoa chữ đầu nên không bị đổi. */
function snakeCaseMethods(text: string): string {
  return text.replace(/\b[a-z]+(?:[A-Z][a-z0-9]*)+(?=\()/g, (name) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`));
}

function toPython(diagram: Diagram): Diagram {
  return {
    ...diagram,
    nodes: diagram.nodes.map((node) => (node.member ? { ...node, member: snakeCaseMethods(node.member) } : node)),
    edges: diagram.edges.map((edge) => (edge.label ? { ...edge, label: snakeCaseMethods(edge.label) } : edge)),
    caption: snakeCaseMethods(diagram.caption),
  };
}

/** Các bản sơ đồ của một bài. Ngôn ngữ cho ra sơ đồ giống hệt nhau thì gộp làm một. */
export function localizeDiagram(slug: string, languages: Language[]): LocalizedDiagram[] {
  const base = DIAGRAMS[slug];
  if (!base) return [];

  const result = new Map<string, LocalizedDiagram>();
  // Bài thiếu một ngôn ngữ thì người chọn ngôn ngữ đó vẫn thấy sơ đồ mặc định
  for (const language of LANGUAGE_IDS) {
    const shown = languages.includes(language) ? language : DEFAULT_LANGUAGE;
    const own = DIAGRAM_VARIANTS[slug]?.[shown];
    const diagram = own ?? (shown === 'python' ? toPython(base) : base);
    const kinds = new Set(diagram.nodes.map(({ kind }) => kind));
    const stereotypes = stereotypesOf(shown);
    const key = JSON.stringify([diagram, [...kinds].map((kind) => stereotypes[kind])]);
    const same = result.get(key);
    if (same) same.languages.push(language);
    else result.set(key, { diagram, stereotypes, languages: [language] });
  }
  return [...result.values()];
}
