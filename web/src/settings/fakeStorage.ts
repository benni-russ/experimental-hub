// Ein Speicher wie localStorage, für Tests. `blocked` wirft wie ein gesperrter
// Speicher im privaten Fenster schon beim Zugriff.
export function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const store = {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  };
  return { data, storage: () => store as Storage };
}

export const blocked = (): Storage => {
  throw new DOMException('Der Zugriff ist verweigert.', 'SecurityError');
};
