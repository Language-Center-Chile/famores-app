import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../src/pages/comprar.astro');
const guide = read('../marketing/talleres.md');

test('Cada enlace de la guía corresponde a un producto con el precio publicado', () => {
  const links = new Set();
  for (const row of guide.split('\n').filter(line => line.includes('https://famores.com/'))) {
    const [, , amount, link] = row.split('|').map(value => value.trim());
    assert.match(amount, /^\$\d{1,3}(?:\.\d{3})*$/);
    const url = new URL(link.match(/\(([^)]+)\)/)[1]);
    assert.equal(url.origin + url.pathname, 'https://famores.com/comprar');
    const slug = url.searchParams.get('add');
    assert.ok(slug && !links.has(slug), row);
    links.add(slug);
    const item = page.match(/\{[^{}]*\bslug\s*:[^{}]*\}/g)?.find(block =>
      block.match(/\bslug\s*:\s*["']([^"']+)["']/)?.[1] === slug);
    assert.ok(item, 'Producto ausente: ' + slug);
    assert.equal(Number(item.match(/\bprice\s*:\s*(\d+)\s*[,}]/)?.[1]),
      Number(amount.replace(/\D/g, '')), slug);
  }
  assert.equal(links.size, 4);
});

test('La página conserva el parámetro de preselección y el identificador de la tarjeta', () => {
  assert.match(page, /\.get\(\s*["']add["']\s*\)/);
  assert.match(page, /data-slug=\{product\.slug\}/);
});
