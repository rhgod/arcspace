// Bütün kontrolleri sırayla çalıştırır, sonunda özet yazar; biri bile kalırsa 1 ile çıkar.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const run = (command) => {
  const { status, stdout, stderr } = spawnSync(command, { shell: true, encoding: 'utf8' });
  return { ok: status === 0, output: `${stdout}${stderr}`.trim() };
};

/** Repoya girmemesi gereken kelimeler; listenin kendisi git'e girmez. */
const PRIVATE_WORDS = '.claude/private-words.txt';
function privateWords() {
  if (!existsSync(PRIVATE_WORDS)) return { ok: false, output: `${PRIVATE_WORDS} yok; satır başına bir kelime yaz.` };
  const words = readFileSync(PRIVATE_WORDS, 'utf8').split(/\r?\n/).filter(Boolean);
  const files = run('git ls-files --cached --others --exclude-standard').output.split('\n');
  const found = files.filter(existsSync).flatMap((file) => {
    const text = readFileSync(file, 'utf8').toLowerCase();
    return words.filter((word) => text.includes(word.toLowerCase())).map((word) => `${file}: ${word}`);
  });
  return { ok: found.length === 0, output: found.join('\n') };
}

const prettier = 'npx --yes prettier@3 --single-quote --print-width 110 --check';
const checks = {
  Biçim: () => run(`${prettier} "src/**/*.{ts,css}" "tests/*.ts" index.html`),
  Testler: () => run('npx vitest run'),
  'Ölü kod': () => run('npx --yes knip@5 --include files,dependencies,exports,types,duplicates'),
  'Tip ve derleme': () => run('npm run build'),
  Gizlilik: privateWords,
};

const results = Object.entries(checks).map(([name, check]) => ({ name, ...check() }));
for (const { name, ok, output } of results) if (!ok) console.log(`\n--- ${name}\n${output}`);
console.log(`\n${results.map(({ name, ok }) => `${ok ? 'geçti ' : 'KALDI '} ${name}`).join('\n')}`);
process.exitCode = results.every(({ ok }) => ok) ? 0 : 1;
