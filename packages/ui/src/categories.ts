import { colors } from './tokens';

export type CategoryKey = keyof typeof colors.cat;

export const categoryMeta: Record<CategoryKey, { label: string; short: string }> = {
  llm: { label: 'LLM', short: 'LLM' },
  cv: { label: 'Computer Vision', short: 'CV' },
  edge: { label: 'Edge AI', short: 'EDGE' },
  backend: { label: 'Backend', short: 'API' },
  career: { label: 'Career', short: 'CAREER' },
};

export const categoryKeys = Object.keys(categoryMeta) as CategoryKey[];

export function isCategoryKey(v: string | undefined | null): v is CategoryKey {
  return !!v && v in categoryMeta;
}
