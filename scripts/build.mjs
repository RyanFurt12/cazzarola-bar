import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';
import { parseRecipes } from './recipes.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const recipesFile = join(root, 'content/DRINKS.md');
const recipes = parseRecipes(readFileSync(recipesFile, 'utf8'));
if (recipes.filter(r => r.number).length !== 16) throw new Error('O cardápio deve conter os 16 drinks.');
const dist = join(root, 'dist');
mkdirSync(join(dist, 'assets'), {recursive:true});
cpSync(join(root, 'src'), dist, {recursive:true});
for (const asset of ['logo.png', 'pincel.svg', 'cores.json']) {
  cpSync(join(root, 'content/brand', asset), join(dist, 'assets', asset));
}
cpSync(recipesFile, join(dist, 'receitas.md'));
const esc = value => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fallback = recipes.map(r => `<details><summary>${esc(r.name)}${r.ready ? '' : ' (receita pendente)'}</summary>${r.ready ? `<h3>Ingredientes</h3><ul>${r.ingredients.map(i => `<li>${esc(i)}</li>`).join('')}</ul><h3>Modo de preparo</h3><ol>${r.steps.map((s,i) => `<li>${esc(s)}${r.notes.filter(note=>note.step===i+1).map(note => `<p><strong>${esc(note.title)}:</strong> ${esc(note.text)}</p>`).join('')}</li>`).join('')}</ol>` : '<p>As medidas e o preparo ainda não foram informados.</p>'}</details>`).join('');
let html = readFileSync(join(dist,'index.html'),'utf8');
html = html.replace('<!-- RECIPES_DATA -->', `<script id="recipes-data" type="application/json">${JSON.stringify(recipes).replace(/</g,'\u003c')}</script>`).replace('<!-- FALLBACK -->', fallback);
writeFileSync(join(dist,'index.html'),html);
console.log(`Site gerado: ${recipes.length - 1} drinks e 1 preparo base. ${recipes.filter(r => r.number && r.ready).length} receitas disponíveis.`);
