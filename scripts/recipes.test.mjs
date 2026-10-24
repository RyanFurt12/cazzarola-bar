import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRecipes } from './recipes.mjs';
const md = readFileSync(new URL('../content/DRINKS.md', import.meta.url),'utf8');
const recipes = parseRecipes(md);
const find = id => recipes.find(r=>r.id===id);

test('preserva os 16 drinks com as receitas enviadas',()=>{
  assert.equal(recipes.filter(r=>r.number).length,16);
  assert.deepEqual(recipes.filter(r=>!r.ready).map(r=>r.id),[]);
  assert.equal(new Set(recipes.map(r=>r.id)).size,17);
});
test('aplica a base às variantes sem inventar as quantidades de fruta',()=>{
  const maracuja=find('maracujack');
  assert.deepEqual(maracuja.ingredients,['60 ml de Jack Daniel’s','3 colheres de sopa de maracujá','20 ml de xarope de açúcar','Gelo para encher a coqueteleira']);
  for(const id of ['caipirinha','saquerinha','caipiroska-smirnoff','caipiroska-absolut','caipiroska-busca-vida']) {
    const r=find(id);
    assert.equal(r.steps.length,5);
    assert.equal(r.fruitOptions[0].text,'1 limão inteiro cortado em 4, sem outra fruta');
    assert.equal(r.fruitOptions[1].text,'3 morangos e 2/4 de limão (meio limão)');
  }
});
test('conserva as instruções específicas e separa a receita do xarope',()=>{
  assert.equal(find('frozen').ingredients[0],'1 dose de vodka (60 ml)');
  assert.equal(find('frozen').steps[0],'Bater todos os ingredientes no liquidificador.');
  assert.ok(find('sex-on-the-beach').ingredients.includes('20 ml de suco de pêssego'));
  assert.equal(find('mojito').steps.length,8);
  assert.match(find('mojito').steps[0],/sem girar/);
  assert.match(find('moscow-mule').steps[3],/1 a 2 dedos/);
  assert.deepEqual(find('xarope-de-acucar').ingredients,['1 kg de açúcar','750 ml de água']);
  assert.equal(find('xarope-de-acucar').steps.length,2);
  assert.ok(find('margarita').ingredients.includes('20 ml de licor de laranja'));
  assert.deepEqual(find('margarita').steps.slice(-3),['Molhar a borda do copo com limão.','Passar sal na borda do copo.','Adicionar o drink no copo.']);
  assert.deepEqual(find('cuba-libre').steps.slice(-2),['Completar com Coca-Cola.','Misturar devagar.']);
});
test('alterar uma medida no MD se reflete no site sem editar a interface',()=>{
  const updated=parseRecipes(md.replace('70 ml de gin','75 ml de gin'));
  assert.equal(updated.find(r=>r.id==='gin-tonica').ingredients[0],'75 ml de gin');
});
