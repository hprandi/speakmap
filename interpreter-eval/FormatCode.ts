export type Code = { readonly code: string } & Readonly<Record<string, unknown>>;

export function formatCode({ code, ...data }: Code): string {
  const values = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  return Object.keys(values).length === 0 ? code : `${code} ${JSON.stringify(values)}`;
}
