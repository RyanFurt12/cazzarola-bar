(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({star:'<path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2L2 9.6l6.3-.9Z"/>',play:'<path d="m9 5 10 7-10 7V5Z"/>',chevron:'<path d="m9 5 7 7-7 7"/>',check:'<path d="m5 12 4 4L19 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',back:'<path d="m14 5-7 7 7 7"/>',cup:'<path d="M5 3h14l-3 10H8L5 3ZM12 13v8M7 21h10"/>'})[name]}</svg>`;
  let recipes;
  try { recipes = JSON.parse($('recipes-data').textContent); } catch { $('load-error').hidden=false; return; }
  const allowedCategories = ['Todos','Vodka','Gin','Rum','Caipirinhas','Outros'];
  let favorites;
  try { const stored=JSON.parse(localStorage.getItem('cazzarola-favorites') ?? '[]'); favorites=new Set(Array.isArray(stored) ? stored.filter(id => recipes.some(r => r.id===id)) : []); } catch { favorites=new Set(); }
  let state, checked = new Set(), guided = false, step = 0;
  const readURL = () => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view') === 'bases' ? 'bases' : 'drinks';
    const candidates=recipes.filter(r => view==='bases' ? r.category==='Bases' : r.number);
    const selected=candidates.find(r => r.id===params.get('drink')) ?? candidates.find(r => r.id==='gin-tonica') ?? candidates[0];
    const category=allowedCategories.includes(params.get('category')) ? params.get('category') : 'Todos';
    const fruit=Math.min(Math.max(Number.parseInt(params.get('fruit') ?? '0',10) || 0,0),(selected.fruitOptions?.length ?? 1)-1);
    return {view,id:selected.id,query:params.get('q') ?? '',category,favoritesOnly:params.get('favorites')==='1',fruit};
  };
  const syncURL = (push=false) => {
    const params=new URLSearchParams();
    params.set('view',state.view); params.set('drink',state.id);
    if(state.query) params.set('q',state.query);
    if(state.category!=='Todos') params.set('category',state.category);
    if(state.favoritesOnly) params.set('favorites','1');
    if(state.fruit) params.set('fruit',String(state.fruit));
    history[push?'pushState':'replaceState'](null,'',`?${params}`);
  };
  const selected = () => recipes.find(r => r.id===state.id);
  const announce = message => { $('announcement').textContent=message; };
  const resetProgress = () => { checked=new Set(); guided=false; step=0; };
  const ingredientsFor = recipe => {
    const result=[...recipe.ingredients];
    if(recipe.fruitOptions?.length) result[1]=recipe.fruitOptions[state.fruit].text;
    return result;
  };
  function listRecipes() {
    const query=normalize(state.query.trim());
    const list=recipes.filter(r => (state.view==='bases' ? r.category==='Bases' : Boolean(r.number)) && (state.category==='Todos' || r.category===state.category) && (!state.favoritesOnly || favorites.has(r.id)) && normalize([r.name,r.base,r.menu,...r.ingredients].join(' ')).includes(query));
    $('result-count').textContent=`${list.length} ${list.length===1?'receita encontrada':'receitas encontradas'}`;
    $('recipe-list').innerHTML=list.length ? list.map(r => `<a href="?view=${state.view}&drink=${r.id}" class="recipe-link${r.ready?'':' pending'}" data-recipe="${r.id}"${r.id===state.id?' aria-current="true"':''}><span class="number">${r.number ? String(r.number).padStart(2,'0') : icon('cup')}</span><span><span class="recipe-name">${esc(r.name)}</span><span class="recipe-base">${esc(r.base)}${r.ready?'':' (receita pendente)'}</span></span>${favorites.has(r.id)?icon('star'):r.ready?icon('chevron'):icon('clock')}</a>`).join('') : `<div class="empty-state"><h3>${state.favoritesOnly?'Nenhum favorito por aqui':'Nenhuma receita encontrada'}</h3><p>${state.favoritesOnly?'Use a estrela na receita para guardar seus drinks.':'Tente buscar pelo nome do drink ou por um ingrediente.'}</p><button type="button" class="text-button" id="clear-filters">Limpar filtros</button></div>`;
    $('favorites-filter').setAttribute('aria-pressed',String(state.favoritesOnly));
  }
  const notes = {
    'sex-on-the-beach':['Na finalização','O grenadine entra bem devagar, pela borda do copo. Esta receita leva suco de pêssego.'],
    mojito:['Atenção ao limão e à hortelã','Aperte o limão sem girar o macerador. As 4 folhas de hortelã entram inteiras.'],
    'moscow-mule':['Espaço para a espuma','Deixe de 1 a 2 dedos antes de completar com a espuma de gengibre.'],
    'gin-tropical':['A troca do Tropical','Red Bull Tropical no lugar da tônica. Suco e rodelas de laranja no lugar do limão.'],
    margarita:['Antes de servir','Molhe a borda do copo com limão e passe no sal antes de colocar o drink.'],
    'cuba-libre':['A Coca-Cola entra no copo','Bata apenas o rum e o limão com gelo. Depois complete o copo com Coca-Cola e misture devagar.']
  };
  function renderRecipe() {
    $('recipe').classList.toggle('is-guided',guided);
    const r=selected(), ingredients=ingredientsFor(r), isFavorite=favorites.has(r.id);
    const note=notes[r.id];
    $('recipe').innerHTML=`<div class="recipe-topline"><div class="recipe-meta"><span>${r.number ? 'Receita '+String(r.number).padStart(2,'0') : 'Preparo base'}</span><span>${r.ready?esc(r.technique):'Receita pendente'}</span></div><div class="recipe-tools"><button type="button" id="favorite" class="icon-button" aria-label="${isFavorite?'Remover dos favoritos':'Adicionar aos favoritos'}" aria-pressed="${isFavorite}" title="${isFavorite?'Remover dos favoritos':'Adicionar aos favoritos'}">${icon('star')}</button></div></div>
      <h2 tabindex="-1" id="recipe-title">${esc(r.name)}</h2>
      <p class="recipe-subtitle">${esc(r.ready ? r.category==='Bases'?'O preparo que entra nas receitas da casa.':r.base+' como base. Confira as medidas e siga o preparo.' : r.menu)}</p>
      ${!r.ready ? `<div class="pending-state"><h3>Esta receita ainda vai chegar.</h3><p>Os ingredientes estão no cardápio, mas as medidas e o modo de preparo ainda não foram informados.</p><button type="button" class="secondary-button" id="show-ready">Ver uma receita disponível</button></div>` : `
      ${r.fruitOptions?.length>1?`<div class="fruit-choice"><label for="fruit">Versão da receita</label><select id="fruit">${r.fruitOptions.map((option,i)=>`<option value="${i}"${i===state.fruit?' selected':''}>${esc(option.name)}</option>`).join('')}</select></div>`:''}
      <div class="recipe-controls"><button type="button" id="guide-toggle" class="primary-button">${icon('play')}<span>Começar preparo guiado</span></button><span class="recipe-meta">${r.steps.length} ${r.steps.length===1?'etapa':'etapas'} de preparo</span></div>
      <div class="recipe-columns"><section class="ingredient-ticket" aria-labelledby="ingredients-title"><h3 id="ingredients-title">Separe os ingredientes</h3><p class="ticket-intro">Marque o que já está na bancada.</p><ul class="ingredient-list">${ingredients.map((ingredient,i)=>`<li><label><input type="checkbox" data-ingredient="${i}"${checked.has(i)?' checked':''}><span>${esc(ingredient)}</span></label></li>`).join('')}</ul><p class="ingredient-progress" id="ingredient-progress" role="status">${checked.size} de ${ingredients.length} ingredientes separados</p>${ingredients.some(i=>i.includes('xarope de açúcar'))?'<a href="?view=bases&drink=xarope-de-acucar" class="syrup-reference" data-syrup>Como fazer o xarope de açúcar</a>':''}</section>
      <section class="preparation" aria-labelledby="preparation-title"><h3 id="preparation-title">Como preparar</h3><ol class="steps" id="all-steps">${r.steps.map(s=>`<li><span>${esc(s)}</span></li>`).join('')}</ol><div class="guided" id="guided" hidden></div>${note?`<aside class="care-note"><strong>${esc(note[0])}</strong><p>${esc(note[1])}</p></aside>`:''}</section></div>`}`;
    if (guided) renderGuide();
  }
  function renderGuide() {
    const r=selected();
    $('recipe').classList.toggle('is-guided',guided);
    $('all-steps').hidden=guided;
    $('guided').hidden=!guided;
    $('preparation-title').hidden=guided;
    $('guide-toggle').innerHTML=guided ? 'Ver todas as etapas' : `${icon('play')}<span>Começar preparo guiado</span>`;
    $('guide-toggle').setAttribute('aria-expanded',String(guided));
    $('guide-toggle').className=guided?'secondary-button':'primary-button';
    $('guide-toggle').setAttribute('aria-controls','guided');
    if (!guided) return;
    const done=step>=r.steps.length;
    $('guided').innerHTML=done?`<div class="finished">${icon('check')}<h3>${r.category==='Bases'?'Preparo concluído.':'Drink pronto para servir.'}</h3><p>Você concluiu as ${r.steps.length} ${r.steps.length===1?'etapa':'etapas'} da receita.</p><button type="button" class="secondary-button" id="restart">Preparar de novo</button></div>`:`<div class="guided-head"><h3>Preparo guiado</h3><span>Etapa ${step+1} de ${r.steps.length}</span></div><progress value="${step}" max="${r.steps.length}" aria-label="Progresso do preparo"></progress><p class="current-step" id="current-step" tabindex="-1">${esc(r.steps[step])}</p><div class="guided-actions"><button type="button" class="secondary-button" id="previous-step"${step===0?' disabled':''}>Voltar</button><button type="button" class="primary-button" id="next-step">${step===r.steps.length-1?'Concluir preparo':'Próxima etapa'}</button></div>`;
  }
  function renderShell() {
    $('search').value=state.query;
    $('category').value=state.category;
    $('category').hidden=state.view==='bases';
    $('catalog-title').textContent=state.view==='bases'?'Preparos base':'Escolha seu drink';
    $('total-count').textContent=state.view==='bases'?'1':'16';
    $('nav-drinks').toggleAttribute('aria-current',state.view==='drinks');
    $('nav-bases').toggleAttribute('aria-current',state.view==='bases');
    $('catalog-foot')?.classList.toggle('bases',state.view==='bases');
    listRecipes();renderRecipe();
  }
  function openRecipe(id, push=true) {
    const recipe=recipes.find(r=>r.id===id); if(!recipe)return;
    state.id=id;state.view=recipe.category==='Bases'?'bases':'drinks';state.fruit=0;
    if(state.view==='bases') {state.query='';state.category='Todos';state.favoritesOnly=false;}
    resetProgress();syncURL(push);renderShell();
    $('recipe-title').focus({preventScroll:true});
    if(matchMedia('(max-width: 640px)').matches) {toggleCatalog(false);$('recipe').scrollIntoView({block:'start'});}
  }
  function toggleCatalog(open) {
    $('catalog-body').classList.toggle('mobile-collapsed',!open);
    $('catalog-toggle').setAttribute('aria-expanded',String(open));
    $('catalog-toggle').textContent=open?'Ocultar lista':'Trocar drink';
  }
  document.addEventListener('click', event => {
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0) return;
    const recipeLink=event.target.closest('[data-recipe]');
    if(recipeLink) {event.preventDefault();openRecipe(recipeLink.dataset.recipe);return;}
    const syrup=event.target.closest('[data-syrup],#syrup-link');
    if(syrup) {event.preventDefault();openRecipe('xarope-de-acucar');return;}
    const nav=event.target.closest('#nav-drinks,#nav-bases');
    if(nav) {event.preventDefault();state={view:nav.id==='nav-bases'?'bases':'drinks',id:nav.id==='nav-bases'?'xarope-de-acucar':'gin-tonica',query:'',category:'Todos',favoritesOnly:false,fruit:0};resetProgress();syncURL(true);renderShell();return;}
    const button=event.target.closest('button'); if(!button)return;
    if(button.id==='catalog-toggle') toggleCatalog(button.getAttribute('aria-expanded')!=='true');
    if(button.id==='favorites-filter') {state.favoritesOnly=!state.favoritesOnly;syncURL();listRecipes();}
    if(button.id==='clear-filters') {state.query='';state.category='Todos';state.favoritesOnly=false;syncURL();renderShell();$('search').focus();}
    if(button.id==='favorite') {
      favorites.has(state.id)?favorites.delete(state.id):favorites.add(state.id);
      try {localStorage.setItem('cazzarola-favorites',JSON.stringify([...favorites]));}catch{/* Available for this visit if storage is blocked. */}
      listRecipes();renderRecipe();$('favorite').focus();announce(favorites.has(state.id)?'Receita adicionada aos favoritos.':'Receita removida dos favoritos.');
    }
    if(button.id==='show-ready') openRecipe('gin-tonica');
    if(button.id==='guide-toggle') {guided=!guided;if(step>=selected().steps.length)step=0;renderGuide();if(guided){$('current-step')?.focus({preventScroll:true});if(matchMedia('(max-width: 640px)').matches)$('guided').scrollIntoView({block:'start'});}}
    if(['next-step','previous-step','restart'].includes(button.id)) {
      if(button.id==='restart') {step=0;checked.clear();renderRecipe();}
      else {step+=button.id==='next-step'?1:-1;renderGuide();}
      if($('current-step')) {$('current-step').focus({preventScroll:true});}
      else {$('restart')?.focus({preventScroll:true});announce('Preparo concluído.');}
    }
  });
  $('search').addEventListener('input',event=>{state.query=event.target.value;syncURL();listRecipes();});
  $('category').addEventListener('change',event=>{state.category=event.target.value;syncURL();listRecipes();});
  $('recipe').addEventListener('change',event=>{
    if(event.target.matches('[data-ingredient]')) {const i=Number(event.target.dataset.ingredient);event.target.checked?checked.add(i):checked.delete(i);$('ingredient-progress').textContent=`${checked.size} de ${ingredientsFor(selected()).length} ingredientes separados`;}
    if(event.target.id==='fruit') {state.fruit=Number(event.target.value);resetProgress();syncURL();renderRecipe();$('fruit').focus();}
  });
  window.addEventListener('popstate',()=>{state=readURL();resetProgress();renderShell();});
  state=readURL();
  $('favorites-filter').innerHTML=icon('star');
  $('ready-count').textContent=recipes.filter(r=>r.number&&r.ready).length;
  const pendingCount=recipes.filter(r=>r.number&&!r.ready).length;
  $('pending-count').textContent=pendingCount?`${pendingCount} aguardando receita`:'Todos os drinks da casa';
  $('workbench').hidden=false;
  renderShell();
})();
