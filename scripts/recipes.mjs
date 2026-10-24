export const slug = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plain = text => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').trim();

function readRecipe(section) {
  const ingredients = section.match(/### Ingredientes\s*\n([\s\S]*?)(?=\n###|$)/)?.[1] ?? '';
  const preparation = section.match(/### Modo de preparo\s*\n([\s\S]*?)(?=\n###|\nObservação:|$)/)?.[1] ?? '';
  const warnings = section.match(/### Avisos\s*\n([\s\S]*?)(?=\n###|$)/)?.[1] ?? '';
  const steps = [...preparation.matchAll(/^\d+\. (.+)$/gm)].map(m => plain(m[1]));
  const notes = [...warnings.matchAll(/^- \[Etapa (\d+)\] ([^:]+): (.+)$/gm)].map(m => ({step:Number(m[1]),title:plain(m[2]),text:plain(m[3])}));
  if (notes.length !== [...warnings.matchAll(/^- /gm)].length || notes.some(note=>note.step<1 || note.step>steps.length)) {
    throw new Error('Cada aviso deve indicar uma etapa existente: [Etapa N].');
  }
  return {
    ingredients: [...ingredients.matchAll(/^- (.+)$/gm)].map(m => plain(m[1])),
    steps,
    notes
  };
}

export function parseRecipes(md) {
  const sections = new Map([...md.matchAll(/^## ([^\n]+)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)].map(m => [slug(m[1]), m[2]]));
  const base = sections.get('receitas-base') ?? '';
  const variantSpirits = new Map([...base.matchAll(/^\| ([^|]+) \| ([^|]+) \|$/gm)].map(m => [slug(m[1].trim()), m[2].trim()]));
  const variants = [...base.matchAll(/^  - ([^:]+): (.+)$/gm)].map(m => ({name:m[1],text:plain(m[2]).replace(/\.$/, '')}));
  const baseRecipe = readRecipe((base.split('### Caipirinhas e variantes')[1]?.split('### Xarope')[0] ?? '').replace(/#### /g, '### '));
  const baseSteps = baseRecipe.steps;
  const spiritAmount = base.match(/^- 1 dose da bebida correspondente \(([^)]+)\)/m)?.[1];
  const syrupAmount = base.match(/^- ([\d]+ ml) de \[xarope de açúcar\]/m)?.[1];
  const drinks = [...md.matchAll(/^\| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)].map(m => {
    const [, number, rawName, rawMenu, rawPrice] = m;
    const name = rawName.trim(), id = slug(name), spirit = variantSpirits.get(id);
    const recipe = readRecipe(sections.get(id) ?? '');
    let fruitOptions;
    if (spirit) {
      if (!spiritAmount || !syrupAmount || !baseSteps.length) throw new Error('Receita base incompleta.');
      const maracuja = id === 'maracujack';
      fruitOptions = variants.filter(v => maracuja ? v.name === 'Maracujack' : ['Só limão', 'Morango com limão'].includes(v.name)).sort((a,b) => (a.name === 'Só limão' ? -1 : b.name === 'Só limão' ? 1 : 0));
      fruitOptions = fruitOptions.map(option => ({...option, steps:baseSteps.map(step => step
        .replace('as frutas da versão escolhida', option.text)
        .replace('a dose da bebida correspondente', `${spiritAmount} de ${spirit}`)
        .replace('o xarope de açúcar', `${syrupAmount} de xarope de açúcar`))}));
      recipe.ingredients = [`${spiritAmount} de ${spirit}`, fruitOptions[0]?.text ?? 'Fruta: quantidade a informar', `${syrupAmount} de xarope de açúcar`, 'Gelo para encher a coqueteleira'];
      recipe.steps = fruitOptions[0]?.steps ?? baseSteps;
      recipe.notes = baseRecipe.notes.filter(note=>!maracuja || note.title!=='Troca de fruta');
    }
    const baseName = spirit ?? ({frozen:'Vodka','daiquiri-de-morango':'Rum','sex-on-the-beach':'Vodka','gin-tonica':'Gin','gin-tropical':'Gin',mojito:'Rum',negroni:'Gin','moscow-mule':'Vodka',margarita:'Tequila','cuba-libre':'Rum'})[id];
    const technique = id === 'frozen' ? 'Liquidificador' : ['gin-tonica','gin-tropical','negroni','moscow-mule'].includes(id) ? 'Direto no copo' : 'Coqueteleira';
    return { id, number:Number(number), name, menu:rawMenu.trim(), price:rawPrice.trim(), base:baseName, category:spirit && !['maracujack'].includes(id) ? 'Caipirinhas' : baseName === 'Gin' ? 'Gin' : baseName === 'Rum' ? 'Rum' : baseName === 'Vodka' ? 'Vodka' : 'Outros', technique, ...recipe, fruitOptions, ready:recipe.ingredients.length > 0 && recipe.steps.length > 0 };
  });
  const syrupSection = base.split('### Xarope de açúcar')[1];
  if (!syrupSection) throw new Error('Xarope de açúcar não encontrado.');
  const syrup = {id:'xarope-de-acucar',name:'Xarope de açúcar',base:'Preparo base',category:'Bases',technique:'Panela',ready:true,...readRecipe(syrupSection.replace(/#### /g, '### '))};
  return [...drinks, syrup];
}
