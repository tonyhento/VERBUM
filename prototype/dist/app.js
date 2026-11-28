const paths = {
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
  biblia:'<path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15"/>',
  devocional:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  explorar:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  diario:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18m3-13h4m-4 4h4"/>',
  save:'<path d="M6 4h12v17l-6-4-6 4z"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
const tabs = {home:'Início',biblia:'Bíblia',devocional:'Devocional',explorar:'Explorar',diario:'Diário'};
const legacyPassages = {'PSA-23':'salmo23','JOH-1':'joao1','MAT-6':'mateus6'};
const booksByCode = Object.fromEntries(bibleBooks.map(book=>[book.code,book]));
const chapterId = (code,number) => {
  const key=code+'-'+number;
  return legacyPassages[key]??key;
};
function getPassage(id){
  const key=Object.keys(legacyPassages).find(key=>legacyPassages[key]===id)??id;
  const match=/^([A-Z0-9]{3})-([1-9]\d*)$/.exec(key);
  if(!match)return null;
  const [,code,chapter]=match;
  const verses=bibleText[code]?.[chapter];
  if(!verses)return null;
  return {code,chapter:Number(chapter),verses,title:(code==='PSA'?'Salmo':booksByCode[code].name)+' '+chapter};
}
const bibleCredit = 'Bíblia Livre (BLIVRE), fevereiro de 2018. © Diego Santos, Mario Sérgio e Marco Teles. Com correções de ortografia, gramática e pontuação feitas pelo VERBUM. <a href="https://ebible.org/find/details.php?id=porbr2018">Fonte: eBible.org</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.';
const bibleFormatting = 'A exibição dos versículos omite os colchetes editoriais da edição de origem.';
const devotionalCredit = 'C. H. Spurgeon · adaptação resumida do VERBUM a partir de <a href="https://www.ccel.org/s/spurgeon/morn_eve/ME01AM.html">Manhã e Noite</a>, original inglês em domínio público.';
function sourceCredits(){
  return `<details class="source-credits">
    <summary>Fontes e créditos</summary>
    <p>${bibleCredit}</p>
    <p>${bibleFormatting}</p>
    <p>${devotionalCredit}</p>
  </details>`;
}
const plainVerse = line => line.replace(/\[([^\[\]\r\n]+)\]/g,'$1');
const formatVerse = line => esc(plainVerse(line));
const verseLines = passage => Object.entries(passage.verses).map(([number,line])=>`<p><sup>${number}</sup> ${formatVerse(line)}</p>`).join('');
function getVerse(chapter,number){
  const passage=getPassage(chapter);
  if(!passage||!Object.hasOwn(passage.verses,number))return null;
  const id=chapterId(passage.code,passage.chapter);
  return {key:`${id}/${number}`,reference:`${passage.title}:${number}`,text:plainVerse(passage.verses[number])};
}
function readerVerses(passage){
  const id=chapterId(passage.code,passage.chapter);
  return Object.entries(passage.verses).map(([number,line])=>{
    const marked=state.highlights[`${id}/${number}`]===true;
    return `<p><button class="reader-verse${marked?' highlighted':''}" data-verse="${id}/${number}" aria-haspopup="dialog"><sup>${number}</sup><span class="sr-only">${marked?' Versículo grifado. ': ' '}</span> ${formatVerse(line)}</button></p>`;
  }).join('');
}
const plans = [
  {title:'Primeiros passos na fé',category:'Jornadas',description:'Três leituras para começar a conhecer Jesus e construir um ritmo de leitura.',lessons:['A luz que chegou ao mundo','Aprender a confiar','Um dia de cada vez'],refs:['joao1','salmo23','mateus6']},
  {title:'Descanso para a alma',category:'Jornadas',description:'Dois momentos para entregar a ansiedade e voltar ao presente.',lessons:['Caminhar acompanhado','Cuidar do dia de hoje'],refs:['salmo23','mateus6']},
  {title:'A luz em João',category:'Estudos',description:'Uma leitura guiada sobre a imagem da luz na abertura do Evangelho de João.',lessons:['A Palavra e a luz'],refs:['joao1']},
  {title:'Conhecendo Jesus',category:'Jornadas',description:'Sete leituras no Evangelho de Marcos para acompanhar Jesus, da Galileia à ressurreição.',lessons:['O chamado dos discípulos','Jesus acolhe quem precisa','Paz em meio à tempestade','Quem é Jesus?','O sentido de servir','Jesus diante da cruz','A notícia da ressurreição'],refs:['MAR-1','MAR-2','MAR-4','MAR-8','MAR-10','MAR-15','MAR-16'],ranges:[[14,20],[13,17],[35,41],[27,38],[35,45],[33,39],[1,8]]},
  {title:'Como ler a Bíblia',category:'Estudos',description:'Três estudos sobre como entender o contexto, interpretar uma passagem e colocá-la em prática.',lessons:['Entender o contexto','Interpretar o que se lê','Transformar leitura em prática'],refs:['LUK-10','NEH-8','JAM-1'],ranges:[[25,37],[1,8],[19,25]],guidance:['Repare na pergunta que dá início à conversa e em como o tema muda na resposta de Jesus. Ler o que vem antes e depois ajuda a entender por que a parábola foi contada.','O povo ouve a leitura e recebe ajuda para compreendê-la. Ao estudar uma passagem, comece identificando quem fala, a quem se dirige e qual é a ideia central. Volte ao texto para conferir se sua interpretação combina com o que está escrito.','Tiago compara o ouvinte a alguém diante de um espelho. Depois de entender a passagem, pense numa ação concreta que expresse o que você leu.']}
];
const annualTitle = 'Bíblia em um ano';
const annualRoute = 'biblia-em-um-ano';
const annualDayCount = 365;
const annualChapters = bibleBooks.flatMap(book=>Array.from({length:book.count},(_,index)=>chapterId(book.code,index+1)));
const annualDays = Array.from({length:annualDayCount},(_,index)=>annualChapters.slice(
  Math.floor(index*annualChapters.length/annualDayCount),
  Math.floor((index+1)*annualChapters.length/annualDayCount)
));
function annualProgress(){
  const complete=annualDays.map(day=>day.every(id=>state.annualRead[id]===true));
  const firstPending=complete.indexOf(false);
  return {daysRead:complete.filter(Boolean).length,nextDay:firstPending<0?null:firstPending+1};
}
function canViewAnnualDay(day,nextDay){
  return Number.isInteger(day)&&day>=1&&day<=Math.min(annualDayCount,(nextDay??annualDayCount)+1);
}
const displayNameLimit = 30;
const initial = {displayName:'',passage:'salmo23',size:22,saved:[],notes:[],done:{},annualRead:{},devCompleted:{},draft:'',highlights:{},verseDrafts:{}};
let state;
try { state={...initial,...JSON.parse(localStorage.getItem('verbum-v1')||'{}')}; } catch {state={...initial};}
const persist = () => verbumSync.persist(state);
function restoreLegacyNoteIds(){state.notes.forEach((note,i)=>{note.id??=state.notes.length-i;});}
restoreLegacyNoteIds();
const app=document.querySelector('#app');
const nav=document.querySelector('#nav');
let filter='Tudo';
let toastTimer;
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const intro=(label,title,desc='')=>`<div class="intro"><div class="eyebrow">${label}</div><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>`;
const btn=(label,attrs,style='')=>`<button class="button ${style}" ${attrs}>${label}</button>`;
const saveBtn=id=>`<button class="iconbtn" data-save="${id}" aria-label="${state.saved.includes(id)?'Remover dos salvos':'Salvar trecho'}" aria-pressed="${state.saved.includes(id)}">${icon('save')}</button>`;
const doneCount=i=>plans[i].lessons.filter((_,j)=>state.done[i+'-'+j]).length;
const planComplete=i=>doneCount(i)===plans[i].lessons.length;
function message(s){const el=document.querySelector('.toast');el.textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',2500);}
function route(){return location.hash.slice(1)||'boas-vindas';}
function go(s){if(route()===s)return;location.hash=s;}
function read(id){const p=getPassage(id);if(!p)return;id=chapterId(p.code,p.chapter);state.passage=id;persist();go('biblia/'+id);}
const devotionalCalendar = new Intl.DateTimeFormat('en-CA',{
  year:'numeric',month:'numeric',day:'numeric',timeZone:'America/Cuiaba'
});
const firstDevotionalDay = Date.UTC(2026,10,26);
const devotionalCovers = [
  {file:'devocional-livro.webp',alt:'Livro de linho verde sobre pedra clara'},
  {file:'vale.webp',alt:'Vale entre montanhas iluminado pelo amanhecer'},
  {file:'devocional-arco.webp',alt:'Arco de pedra clara iluminado de lado'},
  {file:'devocional-paginas.webp',alt:'Detalhe das páginas abertas de um livro'}
];
function dailyDevotional(now=new Date()){
  const parts=Object.fromEntries(devotionalCalendar.formatToParts(now).map(({type,value})=>[type,value]));
  const offset=(Date.UTC(+parts.year,+parts.month-1,+parts.day)-firstDevotionalDay)/86400000;
  const index=((offset%dailyReadings.length)+dailyReadings.length)%dailyReadings.length;
  const cover=devotionalCovers[((offset%devotionalCovers.length)+devotionalCovers.length)%devotionalCovers.length];
  const [book,chapter,verse,title,reflection]=dailyReadings[index];
  const id=chapterId(book,chapter);
  const passage=getPassage(id);
  const occurrence=[parts.year,parts.month.padStart(2,'0'),parts.day.padStart(2,'0')].join('-');
  return {id,verse,title,reflection,occurrence,cover,reference:passage.title+':'+verse,text:passage.verses[verse]};
}
function home(){
  const date=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Cuiaba'}).format(new Date());
  const daily=dailyDevotional();
  const progress=doneCount(0);
  const annual=annualProgress();
  return intro(date,state.displayName?'Olá, '+esc(state.displayName)+'.':'Olá!')+
  `<section class="hero" aria-labelledby="daily-heading">
    <div class="hero-copy"><span class="hero-category">Devocional do dia</span><h2 id="daily-heading">${esc(daily.title)}</h2><p>${daily.reference}</p>${btn(state.devCompleted[daily.occurrence]?'Rever devocional':'Ler devocional','data-go="devocional"')}</div>
    <div class="hero-image"><img src="${daily.cover.file}" alt="${daily.cover.alt}"></div>
  </section>
  <div class="home-grid">
    <section class="section"><h2>Sua caminhada</h2><div class="group">
      <button class="list-item" data-read="${state.passage}"><span class="tile">${icon('biblia')}</span><span class="list-copy"><strong>Continuar leitura</strong><small>${getPassage(state.passage)?.title??'Salmo 23'}</small></span><span class="chevron" aria-hidden="true"></span></button>
      <button class="list-item" data-go="plano/0"><span class="tile tile-warm">${icon('explorar')}</span><span class="list-copy"><strong>Primeiros passos na fé</strong><small>${progress?progress+' de 3 leituras concluídas':'Jornada · 3 leituras'}</small></span><span class="chevron" aria-hidden="true"></span></button>
      <button class="list-item" data-go="${annualRoute}"><span class="tile">${icon('calendar')}</span><span class="list-copy"><strong>${annualTitle}</strong><small>${annual.daysRead===annualDayCount?'Plano concluído':`Dia ${annual.nextDay} · ${annualDays[annual.nextDay-1].length} capítulos · ${annual.daysRead} de ${annualDayCount} dias concluídos`}</small></span><span class="chevron" aria-hidden="true"></span></button>
    </div></section>
    <section class="section"><h2>Palavra do dia</h2><div class="card verse home-verse"><q>${formatVerse(daily.text)}</q><div class="row home-verse-actions"><button class="textbtn" data-read="${daily.id}">${daily.reference}</button>${saveBtn(daily.id)}</div></div></section>
  </div>`;

}
function passageResults(query=''){
  const normalized=query.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim();
  const reference=normalized.match(/^(.+?[a-z])\s*(\d+)(?:\s+\d+)?$/);
  const name=(reference?.[1]??normalized).replace(/\s+/g,'');
  const chapter=reference?Number(reference[2]):null;
  const groups=[['Antigo Testamento',bibleBooks.slice(0,39)],['Novo Testamento',bibleBooks.slice(39)]];
  return groups.map(([title,books])=>{
    const matches=books.filter(book=>{
      const label=book.name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,'');
      return (label.startsWith(name)||book.alias.startsWith(name)) && (chapter===null || chapter>=1 && chapter<=book.count);
    });
    if(!matches.length)return '';
    return `<section class="section"><h2>${title}</h2><div class="group passage-group">
      ${matches.map(book=>`<button class="list-item" type="button" ${chapter===null?`data-go="biblia/livro/${book.code}"`:`data-read="${chapterId(book.code,chapter)}"`}>
        <span class="tile">${icon('biblia')}</span><span class="list-copy"><strong>${chapter===null?book.name:getPassage(chapterId(book.code,chapter)).title}</strong>${chapter===null?`<small>${book.count} ${book.count===1?'capítulo':'capítulos'}</small>`:''}</span><span class="chevron" aria-hidden="true"></span>
      </button>`).join('')}
    </div></section>`;
  }).join('')||'<p class="label search-empty">Nenhum livro ou capítulo encontrado.</p>';
}
function bookChapters(book){
  return `<div class="reading">
    <button class="textbtn back" data-go="biblia">Voltar aos livros</button>
    <div class="intro"><h1>${book.name}</h1><p>Escolha um capítulo</p></div>
    <div class="chapter-grid">${Array.from({length:book.count},(_,i)=>{
      const id=chapterId(book.code,i+1);
      return `<button class="iconbtn" data-read="${id}" aria-label="Capítulo ${i+1}" ${id===state.passage?'aria-current="true"':''}>${i+1}</button>`;
    }).join('')}</div>
  </div>`;
}
function passagePicker(){
  return `<div class="reading">
    <div class="bible-search-header">
      <div class="intro"><h1>Bíblia</h1></div>
      <form id="passage-search">
        <label for="passage-query">Livro ou capítulo</label>
        <input type="search" id="passage-query" placeholder="Ex.: João 1 ou Sl 23" autocomplete="off">
      </form>
    </div>
    <div id="passage-results" aria-live="polite">${passageResults()}</div>
  </div>`;
}
function reader(){
  const [,id,code,dayParam]=route().split('/');
  if(id==='livro'&&Object.hasOwn(booksByCode,code))return bookChapters(booksByCode[code]);
  const p=getPassage(id);
  if(!p)return passagePicker();
  const book=booksByCode[p.code];
  const day=code===annualRoute?Number(dayParam):0;
  const dayChapters=annualDays[day-1];
  const index=dayChapters?.indexOf(id)??-1;
  const inAnnualPlan=index>=0;
  const canMarkChapter=inAnnualPlan&&day===annualProgress().nextDay;
  const previous=inAnnualPlan?dayChapters[index-1]:p.chapter>1&&chapterId(p.code,p.chapter-1);
  const next=inAnnualPlan?dayChapters[index+1]:p.chapter<book.count&&chapterId(p.code,p.chapter+1);
  const chapterAction=target=>inAnnualPlan?annualReaderLink(target,day):`data-read="${target}"`;
  return `<div class="reading">
    <button class="textbtn back" data-go="${inAnnualPlan?annualRoute+'/'+day:'biblia/livro/'+p.code}">${inAnnualPlan?'Voltar ao dia '+day:'Voltar aos capítulos'}</button>
    <div class="reader-toolbar">
      ${inAnnualPlan?`<span class="eyebrow reader-context">Bíblia em um ano · Dia ${day}</span>`:`<button class="reader-select" data-go="biblia/livro/${p.code}" aria-label="Escolher capítulo deste livro. Leitura atual: ${p.title}"><span>${p.title}</span><span class="chevron" aria-hidden="true"></span></button>`}
      <div class="reader-type" role="group" aria-label="Tamanho do texto">
        <button class="iconbtn" data-size="-2" aria-label="Diminuir texto" ${state.size<=18?'disabled':''}>A−</button>
        <button class="iconbtn" data-size="2" aria-label="Aumentar texto" ${state.size>=32?'disabled':''}>A+</button>
      </div>
      ${saveBtn(id)}
    </div>
    <article class="card reader-page" aria-labelledby="passage-title" style="--reader-size:${state.size}px">
      <h2 id="passage-title">${p.title}</h2>
      ${readerVerses(p)}
    </article>
    <dialog class="verse-dialog" id="verse-dialog" aria-labelledby="verse-title"></dialog>
    ${canMarkChapter?`<div class="annual-reader-action">${btn(state.annualRead[id]?'Desmarcar capítulo':'Marcar capítulo como lido',`data-annual-chapter="${id}"`,state.annualRead[id]?'soft':'')}</div>`:''}
    ${previous||next?`<div class="reader-pagination">
      ${previous?btn('Capítulo anterior',chapterAction(previous),'soft'):''}
      ${next?btn('Próximo capítulo',chapterAction(next),'soft'):''}
    </div>`:''}
  </div>`;
}
function annualReaderLink(id,day){return `data-go="biblia/${id}/${annualRoute}/${day}"`;}
function annualPlan(requestedDay){
  const {daysRead,nextDay}=annualProgress();
  const day=requestedDay??nextDay??annualDayCount;
  const chapters=annualDays[day-1];
  const isCurrent=day===nextDay;
  const isPreview=nextDay!==null&&day>nextDay;
  return `<div class="content annual-plan">
    <button class="textbtn back" data-go="explorar">Voltar a Explorar</button>
    ${intro('Plano anual',annualTitle,'66 livros em 365 dias, no seu ritmo.')}
    <div class="card annual-summary">
      <h2 tabindex="-1">${nextDay?'Seu progresso':'Plano concluído'}</h2>
      <p>${daysRead} de ${annualDayCount} dias concluídos</p>
      <progress aria-label="Dias concluídos no plano anual" value="${daysRead}" max="${annualDayCount}"></progress>
      ${nextDay&&!isCurrent?`<div class="plan-actions">${btn('Retomar dia '+nextDay,`data-go="${annualRoute}"`,'soft')}</div>`:''}
    </div>
    <section class="section" aria-labelledby="annual-day-heading">
      <div class="annual-day-header">
        <h2 id="annual-day-heading" tabindex="-1">Dia ${day}</h2>
        <p class="label">${isPreview?'Para marcar estes capítulos, conclua primeiro o dia '+nextDay+'.':`${chapters.filter(id=>state.annualRead[id]).length} de ${chapters.length} capítulos lidos`}</p>
      </div>
      <div class="reader-pagination annual-day-navigation" role="group" aria-label="Navegação entre dias">
        ${btn('Dia anterior',day>1?`data-go="${annualRoute}/${day-1}"`:'disabled','soft')}
        ${btn('Ver próximo dia',canViewAnnualDay(day+1,nextDay)?`data-go="${annualRoute}/${day+1}"`:'disabled','soft')}
      </div>
      <div class="group annual-chapters">${chapters.map(id=>{
        const read=state.annualRead[id]===true;
        const title=getPassage(id).title;
        return `<div class="annual-chapter">
          <button class="list-item" ${annualReaderLink(id,day)}><span class="list-copy"><strong>${title}</strong><small>${read?'Concluído':'Ler capítulo'}</small></span><span class="chevron" aria-hidden="true"></span></button>
          ${isCurrent?`<button class="iconbtn annual-check" data-annual-chapter="${id}" aria-label="Marcar ${title} como lido" aria-pressed="${read}">${icon('check')}</button>`:''}
        </div>`;
      }).join('')}</div>
    </section>
  </div>`;
}
function devotional(){
  const daily=dailyDevotional();
  const completed=state.devCompleted[daily.occurrence];
  return `<div class="content">
    ${intro('Devocional do dia',esc(daily.title))}
    <div class="stack">
      <article class="card verse"><span class="eyebrow">Para ler</span><h2>${daily.reference}</h2><p>${formatVerse(daily.text)}</p><button class="textbtn" data-read="${daily.id}">Abrir capítulo</button></article>
      <article class="card"><h2>Para refletir</h2><p>${esc(daily.reflection)}</p></article>
      <div class="devotional-actions">
        ${btn(completed?'Leitura concluída':'Concluir devocional',`data-dev="${daily.occurrence}" ${completed?'disabled':''}`)}
        ${btn('Escrever no diário','data-go="diario"','soft')}
      </div>
    </div>
  </div>`;
}
function allGuidedPlansComplete(){return plans.every((_,i)=>planComplete(i));}
function explore(){
  const annual=annualProgress();
  const showAnnual=filter!=='Estudos';
  return `${intro('Explore a Palavra','Explorar','Encontre uma leitura guiada para o seu momento.')}
    <div class="filter">${['Tudo','Jornadas','Estudos'].map(f=>btn(f,`data-filter="${f}" aria-pressed="${filter===f}"`,'soft')).join('')}</div>
    <div class="stack">
      ${allGuidedPlansComplete()?completionCard():''}
      ${showAnnual?`<article class="card row explore-card">
        <div><span class="eyebrow">Plano anual · ${annual.daysRead}/${annualDayCount} dias</span><h2>${annualTitle}</h2><p>${annual.daysRead===annualDayCount?'Plano concluído.':'66 livros em 365 dias, com 3 ou 4 capítulos por dia.'}</p></div>
        ${btn('Abrir',`data-go="${annualRoute}" aria-label="Abrir plano Bíblia em um ano"`,'soft')}
      </article>`:''}
      ${plans.map((p,i)=>filter!=='Tudo'&&p.category!==filter?'':`<article class="card row explore-card">
        <div><span class="eyebrow">${p.category} · ${planComplete(i)?'Concluído':doneCount(i)+'/'+p.lessons.length+' leituras'}</span><h2>${p.title}</h2><p>${p.description}</p></div>
        ${btn(planComplete(i)?'Rever':'Abrir',`data-go="plano/${i}" aria-label="${planComplete(i)?'Rever':'Abrir'} ${p.title}"`,'soft')}
      </article>`).join('')}
    </div>`;
}
function completionCard(){
  return `<section class="card verse">
    <h2>Você concluiu as jornadas e os estudos disponíveis</h2>
    <p>Reveja uma leitura, retome suas reflexões ou continue na Bíblia.</p>
    <div class="plan-actions">${btn('Abrir a Bíblia','data-go="biblia"')}${btn('Abrir o Diário','data-go="diario"','soft')}</div>
  </section>`;
}
function nextPlanCard(index){
  if(!planComplete(index))return '';
  const suggested=({0:3,3:4})[index];
  const next=[suggested,...plans.keys()].find(i=>i!==undefined&&!planComplete(i));
  if(next===undefined)return completionCard();
  return `<section class="card verse">
    <span class="eyebrow">Próximo passo</span>
    <h2>${plans[next].title}</h2><p>${plans[next].description}</p>
    <div class="plan-actions">${btn('Abrir '+(plans[next].category==='Jornadas'?'jornada':'estudo'),`data-go="plano/${next}"`)}</div>
  </section>`;
}
function plan(i){
  const p=plans[i];
  return `<div class="content">
    <button class="textbtn back" data-go="explorar">Voltar a Explorar</button>
    ${intro(p.category,p.title,p.description)}
    <span class="label">${doneCount(i)} de ${p.lessons.length} leituras concluídas</span>
    <progress aria-label="Progresso" value="${doneCount(i)}" max="${p.lessons.length}"></progress>
    <div class="stack">
      ${nextPlanCard(i)}
      ${p.lessons.map((title,j)=>`<button class="card lesson row" data-go="plano/${i}/${j}">
        <div><span class="eyebrow">Leitura ${j+1}</span><h3>${title}</h3></div>${state.done[i+'-'+j]?'<span class="chip">Concluída</span>':''}
      </button>`).join('')}
    </div>
  </div>`;
}
const reflections=[
  ['Onde você percebe necessidade de direção hoje?','Que passo você consegue dar hoje com mais confiança?','Qual preocupação você pode entregar a Deus em oração agora?'],
  ['Em que situação você precisa lembrar que Deus caminha com você?','Qual parte do amanhã tem tomado espaço demais no seu dia de hoje?'],
  ['O que muda na leitura quando você percebe que João apresenta a luz como algo que a escuridão não consegue apagar?'],
  ['Que resposta os primeiros discípulos deram ao chamado de Jesus?','O que a mesa com Levi mostra sobre quem Jesus convida a segui-lo?','O que a reação dos discípulos revela sobre a confiança deles em Jesus?','Que diferença existe entre a confissão de Pedro e o que Jesus ensina sobre segui-lo?','Em que situação concreta você pode servir alguém nesta semana?','O que o centurião reconhece ao presenciar a morte de Jesus?','O que o anúncio no túmulo muda para as mulheres que foram até lá?'],
  ['Como a pergunta do intérprete da Lei ajuda a entender a parábola do bom samaritano?','Que diferença faz entender o sentido do que lemos antes de tirar uma conclusão?','Que atitude você pode tomar hoje a partir deste trecho?']
];
function lesson(i,j){
  const p=plans[i], passage=getPassage(p.refs[j]), range=p.ranges?.[j];
  const reference=range?`${passage.title}:${range.join('–')}`:passage.title;
  const verses=range?Object.fromEntries(Object.entries(passage.verses).filter(([n])=>n>=range[0]&&n<=range[1])):passage.verses;
  const done=state.done[i+'-'+j];
  return `<div class="content">
    <button class="textbtn back" data-go="plano/${i}">Voltar a ${p.title}</button>
    ${intro('Leitura '+(j+1),p.lessons[j])}
    <div class="stack">
      <article class="card verse"><span class="eyebrow">Passagem</span><h2>${reference}</h2><div class="lesson-passage">${verseLines({verses})}</div></article>
      <article class="card"><h2>Para refletir</h2>${p.guidance?`<p>${p.guidance[j]}</p>`:''}<p>${reflections[i][j]}</p></article>
      <div class="controls">
        ${btn(done?'Leitura concluída':'Concluir leitura',`data-done="${i}-${j}" ${done?'disabled':''}`)}
        ${j+1<p.lessons.length?btn('Próxima leitura',`data-go="plano/${i}/${j+1}"`,'soft'):btn('Ver progresso',`data-go="plano/${i}"`,'soft')}
      </div>
      ${nextPlanCard(i)}
    </div>
  </div>`;
}
function journal(){
  const writeRoute=route().match(/^diario\/escrever(?:\/([^/]+)\/([^/]+))?$/);
  if(writeRoute){
    const verse=writeRoute[1]?getVerse(writeRoute[1],writeRoute[2]):null;
    if(writeRoute[1]&&!verse)return `<div class="content journal"><button class="textbtn back" data-go="diario">Voltar ao Diário</button><p>Versículo indisponível.</p></div>`;
    const draft=verse?(state.verseDrafts[verse.key]??`${verse.reference}\n“${verse.text}”\n\n`):state.draft;
    return `<div class="content journal"><button class="textbtn back" data-go="diario">Voltar ao Diário</button>
    <div class="intro"><h1>Nova reflexão</h1></div>
    <form class="card" id="note" ${verse?`data-verse-draft="${verse.key}"`:''}><label for="entry">Sua reflexão</label>
      <textarea class="reflection-input" id="entry" name="entry" required maxlength="2500" placeholder="O que ficou com você hoje?">\n${esc(draft)}</textarea>
      ${btn('Salvar reflexão','type="submit"')}
    </form></div>`;
  }
  const noteRoute=route().match(/^diario\/reflexao\/([1-9]\d*)(\/editar)?$/);
  if(noteRoute){
    const note=state.notes.find(n=>n.id===Number(noteRoute[1]));
    if(note && noteRoute[2]){
      return `<div class="content journal">
        <button class="textbtn back" data-go="diario/reflexao/${note.id}">Cancelar edição</button>
        <div class="intro"><h1>Editar reflexão</h1></div>
        <form class="card" id="edit-note" data-id="${note.id}">
          <label for="edit-entry">Sua reflexão</label>
          <textarea class="reflection-input" id="edit-entry" name="entry" required maxlength="2500">
${esc(note.text)}</textarea>
          ${btn('Salvar alterações','type="submit"')}
        </form>
      </div>`;
    }
    return `<div class="content journal">
      <button class="textbtn back" data-go="diario">Voltar ao Diário</button>
      <div class="intro"><h1>Reflexão</h1></div>
      ${note?`<article class="card journal-reflection"><span class="eyebrow">${esc(note.date)}</span><p class="entry">${esc(note.text)}</p></article>
      <div class="journal-actions">
        ${btn('Editar',`data-go="diario/reflexao/${note.id}/editar"`,'soft')}
        ${btn('Excluir','data-open-delete','danger')}
      </div>
      <dialog class="delete-dialog" id="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description">
        <h2 id="delete-title">Excluir reflexão?</h2>
        <p id="delete-description">A exclusão é permanente.</p>
        <form method="dialog" class="journal-actions">
          ${btn('Cancelar','type="submit" autofocus','soft')}
          ${btn('Excluir',`type="button" data-delete-note="${note.id}"`,'danger')}
        </form>
      </dialog>`:'<p class="label">Esta reflexão não está disponível neste navegador.</p>'}
    </div>`;
  }
  const reflections=state.notes.length?
    `<section class="section"><h2>Minhas reflexões</h2><div class="stack">${state.notes.map(n=>`<button class="card row journal-note" data-go="diario/reflexao/${n.id}"><span class="journal-note-copy"><span class="eyebrow">${esc(n.date)}</span><span class="entry journal-note-preview">${esc(n.text)}</span></span><span class="chevron" aria-hidden="true"></span></button>`).join('')}</div></section>`:
    `<section class="journal-empty" aria-labelledby="journal-empty-title">
      <div class="journal-mascot"><img src="ovelha.webp" width="420" height="420" alt=""></div>
      <h2 id="journal-empty-title">Seu diário está em branco</h2>
      <p>Um lugar para guardar suas orações e o que ficou com você depois da leitura.</p>
      <p class="journal-hint">Toque em + para ${state.draft.trim()?'retomar seu rascunho':'escrever sua primeira reflexão'}.</p>
    </section>`;
  const saved=state.saved.length?
    `<section class="section"><h2>Passagens salvas</h2><div class="stack">${state.saved.map(id=>`<div class="card row"><button class="textbtn" data-read="${id}">${getPassage(id).title}</button>${saveBtn(id)}</div>`).join('')}</div></section>`:'';
  const verseDrafts=Object.keys(state.verseDrafts).map(key=>getVerse(...key.split('/'))).filter(Boolean);
  return `<div class="content journal"><div class="intro"><h1>Diário</h1></div>
    ${reflections}${verseDrafts.length?`<section class="section"><h2>Rascunhos de versículos</h2><div class="group">${verseDrafts.map(verse=>`<button class="list-item" data-go="diario/escrever/${verse.key}"><span class="list-copy">${esc(verse.reference)}</span><span class="chevron" aria-hidden="true"></span></button>`).join('')}</div></section>`:''}${saved}
    <button class="journal-add" data-go="diario/escrever" aria-label="${state.draft.trim()?'Retomar rascunho':'Escrever nova reflexão'}">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
    </button>
  </div>`;
}
function fitReflectionInput(input=app.querySelector('.reflection-input')){
  if(!input || CSS.supports('field-sizing','content'))return;
  input.style.height='auto';
  const border=input.offsetHeight-input.clientHeight;
  input.style.height=(input.scrollHeight+border)+'px';
}
function welcome(page){
  const enteringName=page==='seu-nome';
  const logo=`<div class="welcome-brand"><span class="welcome-mark" aria-hidden="true">V</span><span>VERBUM</span></div>`;
  if(enteringName)return `<section class="welcome-screen welcome-name">
    <button class="welcome-back" data-go="boas-vindas" aria-label="Voltar"><span aria-hidden="true">‹</span></button>
    ${logo}
    <form id="guest-name" class="welcome-form">
      <div class="welcome-copy">
        <h1>Como podemos<br> chamar você?</h1>
        <p>Vamos usar seu nome para cumprimentar você no app.</p>
        <label class="welcome-field">Seu nome
          <input name="displayName" autocomplete="nickname" maxlength="${displayNameLimit}" aria-describedby="guest-name-limit" required placeholder="Ex.: Hentony">
        </label>
        <small class="welcome-field-hint" id="guest-name-limit">Até ${displayNameLimit} caracteres.</small>
      </div>
      <button class="welcome-button welcome-primary" type="submit">Continuar</button>
    </form>
  </section>`;
  return `<section class="welcome-screen">
    ${logo}
    <h1 class="welcome-title">Um momento<br> com Deus</h1>
    <div class="welcome-actions">
      <button class="welcome-button welcome-google" data-google><span class="google-mark" aria-hidden="true">G</span>Continuar com Google</button>
      <button class="welcome-button welcome-guest" data-go="${state.displayName?'home':'seu-nome'}">Usar sem conta</button>
      <p id="google-status" role="status" hidden></p>
    </div>
  </section>`;
}
function profile(){
  const name=state.displayName;
  const account=verbumSync.user;
  return `<div class="content profile">
    <div class="intro"><h1>Perfil</h1></div>
    <div class="stack">
      <section class="card">
        <div class="profile-identity">
          <span class="profile-avatar" aria-hidden="true">${esc(profileInitial())}</span>
          <div><h2>${esc(name|| (account?'Conta Google':'Visitante'))}</h2><p>${account?esc(account.email??'Conta Google'):'Usando sem conta'}</p></div>
        </div>
        <form id="profile-name">
          <label for="profile-display-name">Nome de exibição</label>
          <input id="profile-display-name" name="displayName" autocomplete="nickname" required maxlength="${displayNameLimit}" aria-describedby="profile-name-limit" value="${esc(name)}">
          <small class="label" id="profile-name-limit">Até ${displayNameLimit} caracteres.</small>
          ${btn('Salvar nome','type="submit"')}
        </form>
      </section>
      <section class="card">
        <h2>Sincronização</h2>
        <p data-sync-status role="status">${account?esc(verbumSync.status):'Seu progresso e suas anotações ficam salvos neste navegador.'}</p>
        ${account?`<div class="plan-actions">${verbumSync.guestToImport()?btn('Importar dados de visitante','data-import-guest','soft'):''}${btn('Sair da conta','data-sign-out','soft')}</div>`:'<button class="textbtn" data-google>Conectar conta Google</button>'}
      </section>
      ${sourceCredits()}
    </div>
  </div>`;
}
function profileInitial(){return Array.from(state.displayName)[0]?.toLocaleUpperCase('pt-BR')??'V';}
function normalizeAnnualRoute(page){
  const [section,id,context,day]=page.split('/');
  if(section===annualRoute&&id!==undefined){
    if(canViewAnnualDay(Number(id),annualProgress().nextDay))return page;
  }else if(section==='biblia'&&context===annualRoute){
    if(canViewAnnualDay(Number(day),annualProgress().nextDay)&&annualDays[Number(day)-1].includes(id))return page;
  }else return page;
  history.replaceState(null,'','#'+annualRoute);
  return annualRoute;
}
function render(){
  const page=normalizeAnnualRoute(route());
  const match=page.match(/^plano\/(0|[1-9]\d*)(?:\/(0|[1-9]\d*))?$/);
  const [section,requestedDay]=page.split('/');
  const isAnnual=section===annualRoute;
  const onboarding=page==='boas-vindas'||page==='seu-nome';
  app.classList.toggle('onboarding',onboarding);
  if(onboarding){
    app.innerHTML=welcome(page);
    nav.innerHTML='';
    document.title=(page==='seu-nome'?'Seu nome':'Boas-vindas')+' · VERBUM';
    return;
  }
  document.querySelector('.avatar').textContent=profileInitial();
  const pages={home,biblia:reader,devocional:devotional,explorar:explore,diario:journal,perfil:profile};
  const current=match||isAnnual?'explorar':page.startsWith('diario/')?'diario':page.startsWith('biblia/')?'biblia':Object.hasOwn(pages,page)?page:'home';
  const i=Number(match?.[1]),j=Number(match?.[2]);
  if(isAnnual)app.innerHTML=annualPlan(requestedDay===undefined?undefined:Number(requestedDay));
  else if(plans[i])app.innerHTML=plans[i].lessons[j]?lesson(i,j):plan(i);
  else app.innerHTML=pages[current]();
  nav.innerHTML=Object.entries(tabs).map(([k,t])=>`<button data-go="${k}" ${current===k?'aria-current="page"':''}>${icon(k)}<span>${t}</span></button>`).join('');
  document.title=(isAnnual?annualTitle:current==='perfil'?'Perfil':tabs[current])+' · VERBUM';
  fitReflectionInput();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.go)go(d.go);
  if(d.google!==undefined){
    b.disabled=true;
    verbumSync.signIn().then(error=>{
      if(!error)return;
      b.disabled=false;
      const status=document.querySelector('#google-status');
      if(status){status.textContent=error;status.hidden=false;}
      else message(error);
    });
  }
  if(d.importGuest!==undefined)verbumSync.importGuest();
  if(d.signOut!==undefined){
    b.disabled=true;
    verbumSync.signOut().then(signedOut=>{
      if(!signedOut){b.disabled=false;message('Não foi possível sair da conta.');}
    });
  }
  if(d.read)read(d.read);
  if(d.openDelete!==undefined)document.querySelector('#delete-dialog')?.showModal();
  if(d.deleteNote){
    const index=state.notes.findIndex(note=>note.id===Number(d.deleteNote));
    if(index<0)return;
    document.querySelector('#delete-dialog')?.close();
    state.notes.splice(index,1);
    persist();
    go('diario');
    message('Reflexão excluída');
  }
  if(d.save){const saved=state.saved.includes(d.save);state.saved=saved?state.saved.filter(s=>s!==d.save):[...state.saved,d.save];persist();render();document.querySelector('[data-save="'+d.save+'"]')?.focus({preventScroll:true});message(saved?'Passagem removida':'Passagem salva no diário');}
  if(d.verse){
    const verse=getVerse(...d.verse.split('/'));
    const dialog=app.querySelector('#verse-dialog');
    if(!verse||!dialog)return;
    dialog.innerHTML=`<h2 id="verse-title">${esc(verse.reference)}</h2><p class="verse-quotation">${esc(verse.text)}</p>
      <form method="dialog" class="verse-actions">
        ${btn(state.highlights[verse.key]?'Remover grifo':'Grifar versículo',`type="button" data-highlight="${verse.key}"`,'soft')}
        ${btn('Adicionar ao Diário',`type="button" data-go="diario/escrever/${verse.key}"`)}
        ${btn('Fechar','type="submit" autofocus','soft')}
      </form>`;
    dialog.showModal();
  }
  if(d.highlight){
    const key=d.highlight;
    const marked=state.highlights[key]===true;
    if(marked)delete state.highlights[key];
    else state.highlights[key]=true;
    persist();
    app.querySelector('#verse-dialog').close();
    render();
    app.querySelector(`[data-verse="${key}"]`)?.focus({preventScroll:true});
  }
  if(d.size){state.size=Math.max(18,Math.min(32,state.size+Number(d.size)));persist();render();const next=document.querySelector('[data-size="'+d.size+'"]');(next.disabled?document.querySelector('[data-size]:not(:disabled)'):next)?.focus({preventScroll:true});}
  if(d.filter){filter=d.filter;render();document.querySelector('[aria-pressed="true"][data-filter]')?.focus({preventScroll:true});}
  if(d.dev!==undefined){state.devCompleted[d.dev]=true;persist();render();message('Devocional concluído');}
  if(d.done){state.done[d.done]=true;persist();render();message('Leitura concluída');}
  if(d.annualChapter){
    const id=d.annualChapter;
    const day=annualProgress().nextDay;
    if(!annualDays[day-1]?.includes(id))return;
    if(state.annualRead[id])delete state.annualRead[id];
    else state.annualRead[id]=true;
    persist();
    const {nextDay}=annualProgress();
    if(nextDay===day){
      render();
      app.querySelector(`[data-annual-chapter="${id}"]`)?.focus({preventScroll:true});
      message(state.annualRead[id]?'Capítulo marcado como lido':'Capítulo desmarcado');
    }else{
      history.replaceState(null,'','#'+annualRoute);
      render();
      app.querySelector(nextDay?'#annual-day-heading':'.annual-summary h2')?.focus();
      message(nextDay?`Dia ${day} concluído`:'Plano concluído');
    }
  }
});
document.addEventListener('input',e=>{
  if(e.target.name==='displayName')e.target.setCustomValidity('');
  if(e.target.matches('.reflection-input'))fitReflectionInput(e.target);
  if(e.target.id==='entry'){
    const key=e.target.form.dataset.verseDraft;
    if(key)state.verseDrafts[key]=e.target.value;
    else state.draft=e.target.value;
    persist();
  }
  if(e.target.id==='passage-query'){
    document.querySelector('#passage-results').innerHTML=passageResults(e.target.value);
  }
});
document.addEventListener('submit',e=>{
  const form=e.target;
  if(form.id==='guest-name'||form.id==='profile-name'){
    e.preventDefault();
    const input=form.elements.displayName;
    const name=input.value.trim();
    if(!name){
      input.setCustomValidity('Digite seu nome.');
      input.reportValidity();
      return;
    }
    if(name.length>displayNameLimit){
      input.setCustomValidity(`Use até ${displayNameLimit} caracteres.`);
      input.reportValidity();
      return;
    }
    state.displayName=name;
    persist();
    if(form.id==='profile-name'){
      render();
      app.querySelector('#profile-display-name').focus({preventScroll:true});
      message('Nome salvo');
    }else go('home');
    return;
  }
  if(form.id==='passage-search'){
    e.preventDefault();
    const matches=document.querySelectorAll('#passage-results button');
    if(matches.length===1)matches[0].click();
    return;
  }
  if(form.id!=='note' && form.id!=='edit-note')return;
  e.preventDefault();
  const input=form.elements.entry;
  const value=input.value.trim();
  if(!value){
    message('Escreva sua reflexão antes de salvar');
    input.focus();
    return;
  }
  if(form.id==='edit-note'){
    const note=state.notes.find(n=>n.id===Number(form.dataset.id));
    if(!note)return;
    note.text=value;
    persist();
    go('diario/reflexao/'+note.id);
    message('Alterações salvas');
    return;
  }
  state.notes.unshift({id:verbumSync.noteId(state.notes),text:value,date:new Intl.DateTimeFormat('pt-BR',{dateStyle:'medium'}).format(new Date())});
  if(form.dataset.verseDraft)delete state.verseDrafts[form.dataset.verseDraft];
  else state.draft='';
  persist();
  go('diario');
  message('Reflexão salva');
});
window.addEventListener('resize',()=>fitReflectionInput());
window.addEventListener('hashchange',()=>{render();rememberPassage();window.scrollTo(0,0);app.focus({preventScroll:true});});
function rememberPassage(){
  const [page,id,context]=route().split('/');
  if(context===annualRoute)return;
  if(page==='biblia' && getPassage(id) && state.passage!==id){
    state.passage=id;
    persist();
  }
}
if(route()==='home'||route()==='perfil')history.replaceState(null,'','#boas-vindas');
render();
rememberPassage();
verbumSync.initialize(initial,(snapshot,accountChanged)=>{
  state={...initial,...structuredClone(snapshot)};
  restoreLegacyNoteIds();
  if(verbumSync.user&&!state.displayName){
    const name=verbumSync.user.user_metadata?.full_name;
    if(typeof name==='string')state.displayName=name.slice(0,displayNameLimit);
  }
  if(accountChanged){
    history.replaceState(null,'',location.pathname+'#'+(verbumSync.user?'home':'boas-vindas'));
  }
  const editing=app.querySelector('dialog[open], #edit-note, input:focus, textarea:focus');
  if(accountChanged||!editing)render();
});

let visibleDevotionalDay=dailyDevotional().occurrence;
function refreshDailyDevotional(){
  const today=dailyDevotional().occurrence;
  if(today===visibleDevotionalDay)return;
  visibleDevotionalDay=today;
  if(route()==='home'||route()==='devocional')render();
}
document.addEventListener('visibilitychange',refreshDailyDevotional);
setInterval(refreshDailyDevotional,60000);
