import type { Diagram } from '../diagrams';
import type { Language } from '../languages';
import builder from './builder';
import facade from './facade';
import interpreter from './interpreter';
import iterator from './iterator';
import memento from './memento';
import prototype from './prototype';
import singleton from './singleton';
import state from './state';
import templateMethod from './template-method';

/** Sơ đồ riêng cho ngôn ngữ có cấu trúc khác bản mặc định trong diagrams.ts. */
export const DIAGRAM_VARIANTS: Record<string, Partial<Record<Language, Diagram>>> = {
  builder,
  facade,
  interpreter,
  iterator,
  memento,
  prototype,
  singleton,
  state,
  'template-method': templateMethod,
};
