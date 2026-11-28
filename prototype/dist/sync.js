const verbumSync = (()=>{
  const guestKey='verbum-v1';
  const mapFields=['done','annualRead','devCompleted','highlights','verseDrafts'];
  const scalarFields=['displayName','passage','size','draft'];
  let client, user, defaults, onChange, timer, syncing=false, sessionVersion=0;
  let snapshot, baseline;
  let status='';

  function load(key){
    try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  function save(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));}catch{}
  }
  const cacheKey=id=>'verbum-account:'+id;
  function cache(){save(cacheKey(user.id),{snapshot,baseline});}

  function same(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
    if(Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&same(a[key],b[key]));
  }
  function payload(value){
    const source=value??{};
    const data={
      displayName:typeof source.displayName==='string'?source.displayName.slice(0,30):defaults.displayName,
      passage:typeof source.passage==='string'&&getPassage(source.passage)?source.passage:defaults.passage,
      size:Number.isInteger(source.size)&&source.size>=18&&source.size<=32?source.size:defaults.size,
      draft:typeof source.draft==='string'?source.draft.slice(0,2500):'',
      saved:Array.isArray(source.saved)?source.saved.filter(id=>typeof id==='string'&&getPassage(id)):[],
      notes:Array.isArray(source.notes)?source.notes.filter(note=>Number.isSafeInteger(note?.id)&&note.id>0&&typeof note.text==='string'&&typeof note.date==='string'):[],
    };
    for(const field of [...mapFields,'guestImports']){
      data[field]=Object.fromEntries(Object.entries(source[field]??{}).filter(([key,value])=>
        key!=='__proto__'&&key!=='constructor'&&(field==='verseDrafts'?typeof value==='string':value===true)));
    }
    return structuredClone(data);
  }
  function mergeMap(local,base,remote){
    const keys=new Set([...Object.keys(local),...Object.keys(base),...Object.keys(remote)]);
    return Object.fromEntries([...keys].flatMap(key=>{
      const value=same(local[key],base[key])?remote[key]:local[key];
      return value===undefined?[]:[[key,value]];
    }));
  }
  const memberMap=list=>Object.fromEntries(list.map(key=>[key,true]));
  const noteMap=list=>Object.fromEntries(list.map(note=>[note.id,note]));
  function merge(local,base,remote){
    const scalars=Object.fromEntries(scalarFields.map(key=>[key,same(local[key],base[key])?remote[key]:local[key]]));
    const maps=Object.fromEntries([...mapFields,'guestImports'].map(key=>[key,mergeMap(local[key],base[key],remote[key])]));
    const saved=Object.keys(mergeMap(memberMap(local.saved),memberMap(base.saved),memberMap(remote.saved)));
    const notes=Object.values(mergeMap(noteMap(local.notes),noteMap(base.notes),noteMap(remote.notes))).sort((a,b)=>b.id-a.id);
    return {...scalars,...maps,saved,notes};
  }
  function noteId(notes){
    let id;
    do{id=Date.now()*1024+crypto.getRandomValues(new Uint32Array(1))[0]%1024;}
    while(notes.some(note=>note.id===id));
    return id;
  }
  function setStatus(value){
    status=value;
    const element=document.querySelector('[data-sync-status]');
    if(element)element.textContent=value;
  }
  function schedule(delay=450){
    clearTimeout(timer);
    if(user)timer=setTimeout(sync,delay);
  }
  function persist(state){
    if(!user){save(guestKey,state);return;}
    snapshot=payload(state);
    cache();
    setStatus('Alterações salvas neste navegador. Sincronização pendente.');
    schedule();
  }
  async function sync(){
    if(!user||syncing)return;
    const id=user.id;
    const version=sessionVersion;
    syncing=true;
    try{
      for(let attempt=0;attempt<4;attempt++){
        const {data:row,error}=await client.from('verbum_sync').select('revision,payload').eq('user_id',id).maybeSingle();
        if(version!==sessionVersion)return;
        if(error)throw error;
        const remote=payload(row?.payload);
        const before=snapshot;
        const combined=merge(before,baseline,remote);
        if(!same(combined,remote)){
          const result=row
            ?await client.from('verbum_sync').update({revision:row.revision+1,payload:combined})
              .eq('user_id',id).eq('revision',row.revision).select('revision').maybeSingle()
            :await client.from('verbum_sync').insert({user_id:id,payload:combined}).select('revision').single();
          if(version!==sessionVersion)return;
          if(result.error?.code==='23505'||(!result.data&&!result.error))continue;
          if(result.error)throw result.error;
        }
        snapshot=merge(snapshot,before,combined);
        baseline=combined;
        cache();
        if(!same(snapshot,before))onChange(snapshot);
        const pending=!same(snapshot,baseline);
        setStatus(pending?'Alterações salvas neste navegador. Sincronização pendente.':'Progresso e anotações sincronizados.');
        if(pending)schedule();
        return;
      }
      schedule(2000);
    }catch{
      if(version===sessionVersion)setStatus('Sincronização indisponível. Seus dados continuam salvos neste navegador.');
    }finally{
      syncing=false;
      if(version!==sessionVersion)schedule();
    }
  }
  function switchAccount(session){
    const next=session?.user;
    if(next?.id===user?.id)return;
    sessionVersion++;
    user=next;
    if(!user){
      setStatus('');
      onChange(load(guestKey)??{},true);
      return;
    }
    const stored=load(cacheKey(user.id));
    baseline=payload(stored?.baseline);
    snapshot=payload(stored?.snapshot);
    setStatus('Sincronizando…');
    onChange(snapshot,true);
    schedule(0);
  }
  function initialize(initial,onState){
    defaults={...initial,guestImports:{}};
    onChange=onState;
    const config=window.verbumSyncConfig;
    if(!config?.url||!/^sb_publishable_/.test(config.publishableKey))return;
    try{
      const url=new URL(config.url);
      if(url.protocol!=='https:')return;
      client=window.supabase.createClient(url.origin,config.publishableKey,{auth:{flowType:'pkce'}});
      client.auth.onAuthStateChange((_,session)=>switchAccount(session));
      window.addEventListener('online',()=>schedule(0));
      window.addEventListener('focus',()=>schedule(0));
      setInterval(()=>{if(!document.hidden)schedule(0);},30000);
    }catch{setStatus('Não foi possível iniciar a sincronização.');}
  }
  async function signIn(){
    if(!client)return 'O acesso com Google aguarda a configuração do VERBUM.';
    try{
      const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
      return error?'Não foi possível entrar com Google. Tente novamente.':'';
    }catch{return 'Não foi possível entrar com Google. Tente novamente.';}
  }
  async function signOut(){
    try{
      const {error}=await client.auth.signOut({scope:'local'});
      return !error;
    }catch{return false;}
  }
  function guestToImport(){
    if(!user)return null;
    const guest=load(guestKey);
    if(!guest)return null;
    const device=load('verbum-guest-device');
    if(device&&snapshot?.guestImports[device])return null;
    if(Array.isArray(guest.notes))guest.notes=guest.notes.map((note,index)=>({...note,id:note.id??guest.notes.length-index}));
    const data=payload(guest);
    if(same(data,payload(null)))return null;
    return data;
  }
  function importGuest(){
    const guest=guestToImport();
    if(!user||!guest)return;
    const device=load('verbum-guest-device')??crypto.randomUUID();
    save('verbum-guest-device',device);
    const combined={...snapshot};
    for(const key of scalarFields){
      if(same(combined[key],defaults[key]))combined[key]=guest[key];
    }
    for(const key of mapFields)combined[key]={...guest[key],...snapshot[key]};
    combined.saved=[...new Set([...snapshot.saved,...guest.saved])];
    combined.notes=[...combined.notes];
    const conflictingDrafts=Object.entries(guest.verseDrafts).filter(([key,text])=>snapshot.verseDrafts[key]&&snapshot.verseDrafts[key]!==text).map(([,text])=>text);
    if(snapshot.draft&&guest.draft&&snapshot.draft!==guest.draft)conflictingDrafts.push(guest.draft);
    const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'medium'}).format(new Date());
    for(const text of conflictingDrafts)if(text.trim())combined.notes.unshift({id:noteId(combined.notes),text,date});
    for(const note of guest.notes)combined.notes.unshift({...note,id:noteId(combined.notes)});
    combined.guestImports={...snapshot.guestImports,[device]:true};
    persist(combined);
    onChange(combined);
  }
  return {initialize,persist,signIn,signOut,importGuest,guestToImport,noteId,
    get user(){return user;},get status(){return status;}};
})();
