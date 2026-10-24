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
    assert.equal(r.fruitOptions[0].text,'1 limão inteiro cortado em 4');
    assert.equal(r.fruitOptions[1].text,'3 morangos e 2/4 de limão (meio limão)');
  }
});
test('limão é o padrão da família de caipirinhas e o aviso de troca não se aplica ao Maracujack',()=>{
  for (const id of ['caipirinha','saquerinha','caipiroska-smirnoff','caipiroska-absolut','caipiroska-busca-vida']) {
    const recipe=find(id);
    assert.equal(recipe.ingredients[1],'1 limão inteiro cortado em 4');
    assert.equal(recipe.steps[0],'Macerar 1 limão inteiro cortado em 4.');
    assert.ok(recipe.notes.some(note=>note.step===1 && note.title==='Troca de fruta'));
  }
  assert.ok(!find('maracujack').notes.some(note=>note.title==='Troca de fruta'));
  assert.equal(find('maracujack').ingredients[1],'3 colheres de sopa de maracujá');
});
test('conserva as instruções específicas e separa a receita do xarope',()=>{
  assert.equal(find('frozen').ingredients[0],'1 dose de vodka (60 ml)');
  assert.match(find('frozen').steps[0],/60 ml de vodka.*350 g de morango.*500 ml de água.*Bater tudo/);
  assert.ok(find('sex-on-the-beach').ingredients.includes('20 ml de suco de pêssego'));
  assert.equal(find('mojito').steps.length,8);
  assert.ok(find('mojito').notes.some(note=>note.step===1 && /sem girar/.test(note.text)));
  assert.ok(find('moscow-mule').notes.some(note=>note.step===4 && /1 a 2 dedos/.test(note.text)));
  assert.deepEqual(find('xarope-de-acucar').ingredients,['1 kg de açúcar','750 ml de água']);
  assert.equal(find('xarope-de-acucar').steps.length,2);
  assert.ok(find('margarita').ingredients.includes('20 ml de licor de laranja'));
  assert.deepEqual(find('margarita').steps.slice(-3),['Molhar a borda do copo com limão.','Passar sal na borda do copo.','Adicionar o drink no copo com o gelo da coqueteleira.']);
  assert.deepEqual(find('cuba-libre').steps.slice(-2),['Completar com Coca-Cola.','Misturar devagar.']);
});
test('alterar uma medida no MD se reflete no site sem editar a interface',()=>{
  const updated=parseRecipes(md.replace('70 ml de gin','75 ml de gin'));
  assert.equal(updated.find(r=>r.id==='gin-tonica').ingredients[0],'75 ml de gin');
});

test('avisos vêm do Markdown, incluem guarnição e não contaminam os ingredientes ou etapas',()=>{
  for (const r of recipes.filter(r=>r.number)) {
    assert.ok(r.notes.some(note=>note.title.startsWith('Guarnição')), r.name);
    assert.ok(!r.steps.some(step=>step.includes('Guarnição')), r.name);
  }
  assert.deepEqual(find('xarope-de-acucar').notes, []);
  assert.ok(!find('sex-on-the-beach').notes.some(note=>note.text.includes('suco de pêssego')));
  const updated=parseRecipes(md.replace('Adicione o grenadine bem devagar, pela borda do copo.','Adicionar lentamente pela borda.'));
  assert.equal(updated.find(r=>r.id==='sex-on-the-beach').notes[0].text,'Adicionar lentamente pela borda.');
});

test('avisos apontam para a etapa correta e os cuidados não se repetem no texto da etapa',()=>{
  for (const r of recipes) {
    for (const note of r.notes) {
      assert.ok(note.step>=1 && note.step<=r.steps.length,r.name);
      if (note.title.startsWith('Guarnição')) assert.equal(note.step,r.steps.length,r.name);
    }
  }
  const mojito=find('mojito');
  assert.deepEqual(mojito.notes.map(note=>note.step),[1,4,8]);
  assert.doesNotMatch(mojito.steps[0],/sem girar/);
  assert.doesNotMatch(mojito.steps[3],/inteiras/);
  assert.doesNotMatch(find('sex-on-the-beach').steps[4],/bem devagar/);
  assert.equal(find('sex-on-the-beach').notes[0].step,5);
  assert.equal(find('cuba-libre').notes[0].step,3);
  assert.throws(()=>parseRecipes(md.replace('[Etapa 1] Cuidado com o limão','[Etapa 99] Cuidado com o limão')),/etapa existente/);
});

test('as variantes mostram fruta e medidas corretas nas etapas e preservam o gelo',()=>{
  const smirnoff=find('caipiroska-smirnoff');
  assert.match(smirnoff.fruitOptions[0].steps[0],/1 limão inteiro cortado em 4/);
  assert.match(smirnoff.fruitOptions[1].steps[0],/3 morangos e 2\/4 de limão/);
  assert.equal(smirnoff.steps[2],'Adicionar 60 ml de Vodka Smirnoff e 20 ml de xarope de açúcar.');
  assert.match(find('maracujack').steps[0],/3 colheres de sopa de maracujá/);
  for (const r of recipes.filter(r=>r.technique==='Coqueteleira')) {
    assert.ok(r.steps.some(step=>step.includes('gelo da coqueteleira')),r.name);
  }
  const updated=parseRecipes(md.replace('1 dose da bebida correspondente (60 ml)','1 dose da bebida correspondente (65 ml)'));
  assert.match(updated.find(r=>r.id==='caipiroska-smirnoff').fruitOptions[1].steps[2],/65 ml de Vodka Smirnoff/);
});
