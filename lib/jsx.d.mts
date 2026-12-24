export class Code {
  constructor(text: string);
  text: string;
}
export function literal(value: unknown, pad?: number, taken?: number): string;
export function attribute(name: string, value: unknown, pad?: number): string;
export function openTag(name: string, parts: ((pad: number) => string)[], pad: number, kids: boolean): string[];
