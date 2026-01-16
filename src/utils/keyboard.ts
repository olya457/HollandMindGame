const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function makeKeyboardLetters(answer: string, count: number): string[] {
  const needed = Array.from(new Set(answer.toUpperCase().replace(/[^A-Z]/g, '').split('')));

  const res: string[] = [];
  for (const ch of needed) res.push(ch);

  while (res.length < count) {
    const ch = ABC[Math.floor(Math.random() * ABC.length)];
    if (!res.includes(ch)) res.push(ch);
  }

  for (let i = res.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [res[i], res[j]] = [res[j], res[i]];
  }

  return res.slice(0, count);
}
