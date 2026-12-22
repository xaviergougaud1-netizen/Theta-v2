/* Banc d'essai : faux Google (Agenda + Drive en mémoire) partagé par plusieurs « appareils » Playwright.
   Usage : const g=fauxGoogle(); const A=await appareil(browser,g,'A'); const B=await appareil(browser,g,'B');
   Les appareils ont chacun leur propre stockage (contexte séparé) mais le même Drive. */
const path=require('path');
const INDEX='file://'+path.resolve(__dirname,'../../index.html');
function fauxGoogle(){
  const g={drive:JSON.stringify({app:'theta-sync',v:1,at:0,data:{},tomb:{},prefs:{},prefAt:0}),
    req:{driveGet:0,drivePut:0,cal:0}, events:[], n:0};
  g.handler=async route=>{
    const rq=route.request(), u=new URL(rq.url()), p=u.pathname, m=rq.method();
    if(g.down) return route.abort('internetdisconnected');   // réseau coupé alors que navigator.onLine reste vrai
    const json=(o,s=200)=>route.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
    if(g.calKO&&/\/calendars\/[^/]+\/events/.test(p)) return json({error:{message:'Not Found'}},404);   // agenda disparu
    if(g.driveKO&&/\/drive\/v3\//.test(p)) return json({error:{message:'accès refusé'}},403);
    if(p.endsWith('/users/me/calendarList')) return json({items:[{id:'moi@exemple.fr',primary:true,summary:'moi',accessRole:'owner',backgroundColor:'#4c6ef5'}]});
    if(/\/calendar\/v3\/calendars\/[^/]+\/events/.test(p)){
      g.req.cal++;
      if(m==='GET'){
        const f=u.searchParams.get('privateExtendedProperty'); g.req.find=(g.req.find||0)+(f?1:0);
        let L=g.events.filter(e=>!e.deleted);
        if(f){ const [k,v]=f.split('='); L=L.filter(e=>e.extendedProperties&&e.extendedProperties.private&&e.extendedProperties.private[k]===v) }
        return json({items:L});
      }
      const b=rq.postDataJSON()||{}, mt=p.match(/events\/([^/]+)$/), id=mt?decodeURIComponent(mt[1]):'g'+(++g.n);
      if(m==='DELETE'){ g.events=g.events.filter(e=>e.id!==id); return route.fulfill({status:204}) }
      let e=g.events.find(e=>e.id===id); if(!e){ e={id}; g.events.push(e) }
      Object.assign(e,b,{id,updated:new Date().toISOString()});
      return json(e);
    }
    if(p==='/drive/v3/files'&&m==='GET') return json({files:[{id:'F1',createdTime:'2026-01-01T00:00:00Z'}]});
    if(p==='/drive/v3/files/F1'&&m==='GET'){ g.req.driveGet++; return route.fulfill({status:200,contentType:'application/json',body:g.drive}) }
    if(p==='/upload/drive/v3/files/F1'&&m==='PATCH'){ g.req.drivePut++; g.drive=rq.postData(); return json({id:'F1'}) }
    return json({error:{message:'non géré : '+m+' '+p}},404);
  };
  return g;
}
async function appareil(browser,g,nom,opts={}){
  const ctx=await browser.newContext({viewport:{width:390,height:800}});
  await ctx.route(/^https?:/,r=>r.abort());
  await ctx.route('https://www.googleapis.com/**',g.handler);
  const page=await ctx.newPage(), erreurs=[];
  page.on('pageerror',e=>erreurs.push(String(e)));
  if(opts.capacitor) await ctx.addInitScript(opts.capacitor);
  if(opts.init) await ctx.addInitScript(opts.init);
  if(opts.clock) await page.clock.install({time:new Date()});
  await page.goto(opts.index||process.env.INDEX_TEST||INDEX); await page.waitForFunction(()=>typeof S!=='undefined'&&typeof sync==='function');
  await page.evaluate(()=>{
    S.settings.clientId='faux-client'; S.settings.autoSync=false; S.settings.driveSync=true; S.settings.driveBackup=false;
    S.settings.pushTasks=false; S.settings.pushReminders=false; S.settings.targetCal='primary';
    gTok={t:'x',exp:Date.now()+10*3600e3,scope:SCOPES}; localStorage.setItem('theta_v2_gtok',JSON.stringify(gTok));
    save();
  });
  return {nom,ctx,page,erreurs,
    ev:(f,...a)=>page.evaluate(f,...a),
    sync:()=>page.evaluate(()=>sync(false)),
    tache:id=>page.evaluate(id=>{const x=S.tasks.find(x=>x.id===id);return x?JSON.parse(JSON.stringify(x)):null},id),
    remp:()=>page.evaluate(()=>rempLire())};
}
/* Recharger la page sans perdre les données : sur file://, Chromium fait parfois démarrer la page rechargée
   avec un localStorage vide (course du harnais, pas un défaut de Thêta) → on remet l'état et on recommence. */
async function recharger(X,pret=()=>typeof S!=='undefined'){
  const avant=await X.ev(()=>localStorage.getItem('theta_v2_state'));
  for(let i=0;i<5;i++){
    await X.page.reload(); await X.page.waitForFunction(pret);
    if(await X.ev(v=>localStorage.getItem('theta_v2_state')===v||JSON.parse(localStorage.getItem('theta_v2_state')||'{}').settings?.clientId===JSON.parse(v).settings.clientId,avant)) return;
    await X.ev(v=>localStorage.setItem('theta_v2_state',v),avant); await new Promise(r=>setTimeout(r,300));
  }
}
module.exports={fauxGoogle,appareil,recharger,INDEX};
