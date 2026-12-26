import type { DiagramEdge, EdgeKind } from '@/lib/diagrams';
import type { Language } from '@/lib/languages';
import { type LocalizedDiagram, localizeDiagram } from '@/lib/localize-diagram';
import { DiagramView } from './DiagramView';
import { layoutDiagram } from './layout';

const RELATION: Record<EdgeKind, string> = {
  implements: 'hiện thực',
  extends: 'kế thừa',
  uses: 'sử dụng',
  creates: 'tạo ra',
};

function describe(edge: DiagramEdge): string {
  const target = edge.from === edge.to ? 'chính nó' : edge.to;
  return `${edge.from} ${RELATION[edge.kind]} ${target}${edge.label ? ` (${edge.label})` : ''}`;
}

/** Sơ đồ của một bài, mỗi bản hiện với những ngôn ngữ dùng nó. */
export function PatternDiagram({ slug, title, languages }: { slug: string; title: string; languages: Language[] }) {
  return localizeDiagram(slug, languages).map((version, _, all) => (
    <Figure key={version.languages.join()} title={title} version={version} shownFor={all.length > 1 ? version.languages : undefined} />
  ));
}

function Figure({ title, version, shownFor }: { title: string; version: LocalizedDiagram; shownFor?: Language[] }) {
  const { diagram, stereotypes } = version;
  const kinds = new Set(diagram.edges.map((e) => e.kind));
  const inherits = [kinds.has('extends') && 'kế thừa', kinds.has('implements') && 'hiện thực'].filter(Boolean);

  return (
    <figure className="diagram" data-show={shownFor?.join(' ')}>
      <DiagramView layout={layoutDiagram(diagram)} label={`Sơ đồ class của ${title}`} stereotypes={stereotypes} />
      <ul className="diagram-sr">
        {diagram.edges.map((e, i) => (
          <li key={i}>{describe(e)}</li>
        ))}
      </ul>
      <figcaption className="diagram-foot">
        <p className="diagram-caption">{diagram.caption}</p>
        <ul className="diagram-legend" aria-hidden="true">
          {inherits.length > 0 && (
            <li>
              <LegendLine kind="implements" />
              {inherits.join(' / ')}
            </li>
          )}
          {kinds.has('uses') && (
            <li>
              <LegendLine kind="uses" />
              sử dụng
            </li>
          )}
          {kinds.has('creates') && (
            <li>
              <LegendLine kind="creates" />
              tạo ra
            </li>
          )}
        </ul>
      </figcaption>
    </figure>
  );
}

function LegendLine({ kind }: { kind: EdgeKind }) {
  const hollow = kind === 'implements';
  return (
    <svg width="34" height="12" viewBox="0 0 34 12">
      <path className="diagram-line" data-kind={kind} d={`M1 6H${hollow ? 22 : 32}`} />
      <path
        className={hollow ? 'diagram-tip-hollow' : 'diagram-tip-open'}
        d={hollow ? 'M33 6L22 1V11Z' : 'M25 1.5L33 6L25 10.5'}
      />
    </svg>
  );
}
