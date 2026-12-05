/* natif.js · Thêta · fonctions propres à l'appli Android (Capacitor)
   Rôle : bouton Retour d'Android ; rappels natifs (notifications programmées qui sonnent appli fermée).
   Sur le web (github.io), ce fichier ne fait RIEN : il s'arrête dès la première ligne utile.
   Fonctions principales : planifier() (recalcule les 30 prochains jours), natifRegHtml() (section Réglages).
   Données lues : S.reminders, S.settings.rapOn / rapLead / rapNoTime (propres à l'appareil), view, sub.
   Actions de la notification : « fait » coche le rappel, « p10 »/« p60 » reportent (notification unique, ids >= 1e9), toucher ouvre Jour.
   Google : natifGoogleToken() remplace la fenêtre Google du web (plugin SocialLogin) ; rapWho = qui sonne (synchronisé).
   Étape 5 : SpeechRecognition natif (même interface que le web), partage entrant (shareSheet), raccourcis d'icône.
   Widget « Thêta · Aujourd'hui » (v3.50) : widgetData() → plugin ThetaWidget.setData ; un toucher sur une ligne
   ouvre fr.xaviergougaud.theta://widget/open?k=…&id=…&day=… (événement appUrlOpen) → Jour, ligne entourée.
   Données écrites : S.settings.rap* seulement, via le gestionnaire de réglages de Thêta. */
(function(){
  'use strict';
  var C=window.Capacitor;
  if(!(C&&C.isNativePlatform&&C.isNativePlatform())) return;
  window.THETA_NATIVE=true;
  document.documentElement.classList.add('native');
  var P=C.Plugins||{}, App=P.App, LN=P.LocalNotifications;

  /* ---------- Bouton Retour : écran précédent ; depuis Jour, quitte l'appli ---------- */
  if(App) App.addListener('backButton',function(ev){
    try{
      if(ev&&ev.canGoBack){history.back();return}
      var bb=document.getElementById('backBtn');
      if(bb&&!bb.classList.contains('hidden')){bb.click();return}
      if(typeof view!=='undefined'&&view!=='jour'&&typeof render==='function'){view='jour';sub=null;render();return}
    }catch(e){}
    App.exitApp();
  });

  /* ---------- Enregistrer / partager un fichier (export) : feuille de partage Android ---------- */
  var FS=P.Filesystem, SH=P.Share;
  window.natifSaveFile=function(name,blob,titre){
    if(!FS||!SH) return Promise.reject(new Error('partage indisponible'));
    return new Promise(function(ok,ko){
      var fr=new FileReader();
      fr.onerror=function(){ko(new Error('lecture du fichier impossible'))};
      fr.onload=function(){
        var b64=String(fr.result).split(',')[1]||'';
        FS.writeFile({path:name,data:b64,directory:'CACHE',recursive:true})
          .then(function(r){return SH.share({title:titre||name,url:r.uri,dialogTitle:titre||'Enregistrer ou envoyer'})})
          .then(ok,function(e){ if(e&&/cancel/i.test(e.message||'')) ok(); else ko(e) });
      };
      fr.readAsDataURL(blob);
    });
  };

  /* ---------- Premier lancement : récupérer ses données ---------- */
  function premierLancement(){
    try{ if(localStorage.getItem('theta_natif_vu')) return; }catch(e){ return }
    if(typeof openSheet!=='function') return;
    openSheet('Bienvenue dans Thêta 👋',
      '<p>Cette appli a sa <b>propre mémoire</b>, séparée de la version web de ton téléphone : elle démarre vide.</p>'+
      '<p>Pour retrouver tes données : dans la <b>version web</b>, va dans Réglages › Sauvegarde › <b>Exporter</b>, puis reviens ici et choisis ce fichier.</p>'+
      '<div class="list"><button type="button" class="btn primary block" data-a="natifImport">📂 Choisir ma sauvegarde (.json)</button>'+
      '<button type="button" class="btn ghost block" data-a="natifVide">Commencer à vide</button></div>'+
      '<p class="small muted">Pour l\'instant, l\'appli et la version web ne se synchronisent pas entre elles.</p>');
  }
  function vu(){ try{localStorage.setItem('theta_natif_vu','1')}catch(e){} }

  /* ---------- Mise à jour : vérification au plus toutes les 3 h (au lancement et au retour dans l'appli) ---------- */
  function vnum(v){var p=String(v).replace(/^[^0-9]*/,'').split('.');return (+p[0]||0)*1e6+(+p[1]||0)*1e3+(+p[2]||0)}
  /* force=true : demandé par le bouton des Réglages (ignore la limite de 3 h et le « Plus tard »), et dit le résultat.
     Seule une réponse correcte de GitHub compte comme « vérifié » : une erreur ne bloque plus les 3 h suivantes. */
  function verifierMaj(force){
    try{
      var j=Date.now(), av=+localStorage.getItem('theta_natif_maj')||0, say=function(t){ if(force&&typeof toast==='function') toast(t) };
      if(!force&&(document.getElementById('natifMaj')||j-av<3*3600e3)) return;
      fetch('https://api.github.com/repos/xaviergougaud1-netizen/Theta-v2/releases?per_page=10').then(function(r){ if(!r.ok) throw new Error('GitHub '+r.status); return r.json() }).then(function(rs){
        localStorage.setItem('theta_natif_maj',j); majEtatVersion();
        var best=null;
        rs.forEach(function(r){ if(/^android-v/.test(r.tag_name)&&(!best||vnum(r.tag_name)>vnum(best.tag_name))) best=r });
        if(!best||vnum(best.tag_name)<=vnum(VERSION)){ say('✓ Thêta est à jour (version '+VERSION+')'); return; }
        var a=(best.assets||[]).filter(function(x){return /\.apk$/.test(x.name)})[0];
        bandeau(best.tag_name.replace(/^android-v/,''),a?a.browser_download_url:best.html_url,force);
      }).catch(function(e){ say('⚠️ Recherche impossible ('+(e&&e.message||'réseau')+') : vérifie la connexion et réessaie') });
    }catch(e){}
  }
  function majEtatVersion(){
    var el=document.getElementById('natifMajEtat'); if(!el) return;
    var t=+localStorage.getItem('theta_natif_maj')||0, d=new Date(t);
    el.textContent='Version installée : '+VERSION+' · '+(t?'dernière recherche : '+d.toLocaleDateString('fr-FR')+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'pas encore de recherche');
  }
  function bandeau(v,url,force){
    if(!force){ try{ if(localStorage.getItem('theta_natif_maj_ignore')===v) return }catch(e){} }
    var old=document.getElementById('natifMaj'); if(old) old.remove();
    var d=document.createElement('div'); d.id='natifMaj';
    d.style.cssText='position:fixed;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));z-index:9999;background:#0f766e;color:#fff;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 4px 16px #0006;font-size:14px';
    d.innerHTML='<div style="flex:1">⬆️ Nouvelle version <b>'+v+'</b> de Thêta</div><button type="button" id="natifMajGo" style="background:#fff;color:#0f766e;border:0;border-radius:8px;padding:8px 12px;font-weight:700">Télécharger</button><button type="button" id="natifMajNo" aria-label="Plus tard" style="background:none;border:0;color:#fff;font-size:18px">✕</button>';
    document.body.appendChild(d);
    document.getElementById('natifMajGo').onclick=function(){ window.open(url,'_blank'); d.remove() };
    document.getElementById('natifMajNo').onclick=function(){ try{localStorage.setItem('theta_natif_maj_ignore',v)}catch(e){} d.remove() };
  }
  window.addEventListener('load',function(){ setTimeout(function(){
    if(typeof A!=='undefined'){
      A.natifImport=function(){ vu(); closeSheet(); setTimeout(function(){A.import()},300) };
      A.natifVide=function(){ vu(); closeSheet() };
      A.natifMaj=function(){ verifierMaj(true) };
    }
    premierLancement(); verifierMaj();
    if(App) App.addListener('appStateChange',function(st){ if(st&&st.isActive) verifierMaj() });
  },1500) });

  /* ---------- Google : connexion native (le navigateur intégré est refusé par Google) ---------- */
  var SL=P.SocialLogin, gInit='';
  function gScopes(){ return (typeof SCOPES==='string'?SCOPES:'').split(' ').filter(Boolean) }
  function gMsg(e){
    var m=String(e&&e.message||e||'');
    if(/cancel|annul|\b16\b/i.test(m)) return 'Connexion annulée';
    if(/28444|developer console|\b10\b|DEVELOPER_ERROR/i.test(m)) return 'Google refuse l\'appli : ajoute l\'identifiant « Android » (empreinte SHA-1) dans la console Google';
    if(/No credentials|NoCredential/i.test(m)) return 'Aucun compte Google sur ce téléphone';
    return 'Google : '+m;
  }
  window.natifGoogleToken=function(interactive){
    if(!SL) return Promise.reject(new Error('Connexion Google indisponible dans cette version'));
    if(!interactive) return Promise.reject(new Error('auth'));
    var cid=((typeof S!=='undefined'&&S.settings.clientId)||'').trim();
    if(!cid) return Promise.reject(new Error('Renseignez l\'identifiant client dans Plus › Google Agenda'));
    var deja=false; try{deja=localStorage.getItem('theta_natif_g')==='1'}catch(e){}
    return (gInit===cid?Promise.resolve():SL.initialize({google:{webClientId:cid,mode:'online'}}).then(function(){gInit=cid}))
      .then(function(){ return SL.login({provider:'google',options:{scopes:gScopes(),style:deja?'bottom':'standard',filterByAuthorizedAccounts:deja,autoSelectEnabled:deja}}) })
      .then(function(res){
        var r=(res&&res.result)||{}, t=r.accessToken&&r.accessToken.token;
        if(!t) throw new Error('pas de jeton reçu');
        try{localStorage.setItem('theta_natif_g','1')}catch(e){}
        if(r.profile&&r.profile.email&&!S.settings.gEmail) S.settings.gEmail=r.profile.email;
        return {t:t,exp:Date.now()+50*60000,scope:gScopes().join(' ')};
      },function(e){ throw new Error(gMsg(e)) })
      .catch(function(e){ throw (e&&/^(Google|Connexion|Aucun|Renseignez)/.test(e.message))?e:new Error(gMsg(e)) });
  };
  window.natifGoogleLogout=function(){ try{localStorage.removeItem('theta_natif_g')}catch(e){} if(SL) SL.logout({provider:'google'}).catch(function(){}) };
  /* Synchro automatique (v3.49) : le point d'entrée est autoSync() d'index.html (renouvelle la session Google si besoin).
     Ici : arrêter le minuteur en arrière-plan, le relancer et synchroniser au retour dans l'appli. */
  if(App) App.addListener('appStateChange',function(st){
    if(!st) return;
    if(st.isActive){
      if(typeof syncTickStart==='function') syncTickStart();
      setTimeout(function(){ if(typeof autoSync==='function') autoSync('retour') },800);
    }else if(typeof syncTickStop==='function') syncTickStop();
  });

  /* ---------- Étape 5 : dictée native (remplace la reconnaissance vocale du navigateur) ----------
     On imite l'objet SpeechRecognition du web : le code de dictée de Thêta reste identique.
     Une « session » = une phrase ; Thêta relance tant que l'on dicte (onend). */
  var SRN=P.SpeechRecognition;
  if(SRN){
    var NativeSR=function(){ this.lang='fr-FR'; this.interimResults=true; this.continuous=false; this.onresult=null; this.onerror=null; this.onend=null; };
    NativeSR.prototype.start=function(){
      var me=this, last='', fini=false, hs=[], wd=null;
      function evt(t,fin){ if(me.onresult) me.onresult({resultIndex:0,results:[{0:{transcript:t},isFinal:fin,length:1}]}) }
      function terminer(){
        if(fini) return; fini=true; clearInterval(wd);
        hs.forEach(function(h){ try{h.remove()}catch(e){} });
        if(last) evt(last,true);
        if(me.onend) me.onend();
      }
      me._stop=function(){ SRN.stop().catch(function(){}); setTimeout(terminer,700) };
      SRN.checkPermissions().then(function(p){ return p.speechRecognition==='granted'?p:SRN.requestPermissions() }).then(function(p){
        if(p.speechRecognition!=='granted'){ if(me.onerror) me.onerror({error:'not-allowed'}); terminer(); return; }
        return Promise.all([
          SRN.addListener('partialResults',function(d){ var t=d&&d.matches&&d.matches[0]; if(t){ last=t; evt(t,false) } }),
          SRN.addListener('listeningState',function(d){ if(d&&d.status==='stopped') setTimeout(terminer,700) })
        ]).then(function(h){
          hs=h;
          return SRN.start({language:me.lang||'fr-FR',maxResults:1,partialResults:true,popup:false});
        }).then(function(){
          /* filet : si Android s'arrête sans prévenir (silence, erreur), on clôt la phrase */
          var t0=Date.now();
          wd=setInterval(function(){ if(Date.now()-t0<2500) return; SRN.isListening().then(function(r){ if(!r.listening) setTimeout(terminer,500) }).catch(function(){}) },1500);
        });
      }).catch(function(e){ if(me.onerror) me.onerror({error:/permission/i.test(String(e&&e.message))?'not-allowed':'aborted'}); terminer(); });
    };
    NativeSR.prototype.stop=function(){ if(this._stop) this._stop() };
    NativeSR.prototype.abort=NativeSR.prototype.stop;
    window.SpeechRecognition=NativeSR; window.webkitSpeechRecognition=NativeSR;
  }

  /* ---------- Étape 5 : « Partager vers Thêta » depuis une autre appli ---------- */
  var STG=P.CapacitorShareTarget;
  function partageRecu(ev){
    var essai=0;
    (function go(){
      if(typeof shareSheet!=='function'||typeof S==='undefined'){ if(essai++<40) return setTimeout(go,250); return; }
      var txt=[ev.title].concat(ev.texts||[]).filter(function(x){return x&&String(x).trim()}).join('\n').trim();
      var fs=(ev.files||[]).filter(function(f){return /^image\//.test(f.mimeType||'')});
      Promise.all(fs.map(function(f){
        var u=String(f.uri||''); if(u.charAt(0)==='/') u='file://'+u;
        return fetch(Capacitor.convertFileSrc(u)).then(function(r){return r.blob()}).then(function(b){return new File([b],f.name||'partage.jpg',{type:f.mimeType||b.type||'image/jpeg'})}).catch(function(){return null});
      })).then(function(files){
        files=files.filter(Boolean);
        return files.length&&typeof storeImages==='function'?storeImages(files):[];
      }).then(function(ids){
        if(!txt&&!ids.length){ if(typeof toast==='function') toast('⚠️ Rien à ajouter dans ce partage'); return; }
        shareSheet(txt,ids);
      }).catch(function(e){ if(typeof toast==='function') toast('⚠️ Partage : '+(e&&e.message||e)) });
    })();
  }
  if(STG) STG.addListener('shareReceived',partageRecu);

  /* ---------- Étape 5 : raccourcis de l'icône (appui long) ---------- */
  var SC=P.AppShortcuts;
  function raccourci(e){
    var id=e&&e.shortcutId, essai=0;
    (function go(){
      if(typeof A==='undefined'||typeof render!=='function'){ if(essai++<40) return setTimeout(go,250); return; }
      try{
        if(typeof closeSheet==='function') closeSheet();
        view='jour'; sub=null; render();
        if(id==='dicter'){ if(!recOn) A.mic(null,{dataset:{}}); }
        else if(id==='tache') A.newTask();
        else if(id==='ajouter') A.quickAdd();
      }catch(er){}
    })();
  }
  if(SC){
    SC.addListener('click',raccourci);
    SC.set({shortcuts:[
      {id:'dicter',title:'Dicter',description:'Dicter une note',androidIcon:'ic_sc_dicter'},
      {id:'tache',title:'Nouvelle tâche',description:'Ajouter une tâche',androidIcon:'ic_sc_tache'},
      {id:'ajouter',title:'Ajouter…',description:'Tâche, événement, rappel, note',androidIcon:'ic_sc_ajouter'}
    ]}).catch(function(){});
  }

  /* ---------- Widget « Thêta · Aujourd'hui » (v3.50) ---------- */
  var WG=P.ThetaWidget, WMAX=40, wLast='', wAt=0, wT=null;
  function ligne(k,id,t,h,fin){ var o={k:k,id:id,t:String(t||'').slice(0,80),h:h||''}; if(fin) o.fin=fin; return o; }
  /* Données du widget pour aujourd'hui + 6 jours (fonction pure : testable). Mêmes calculs que l'écran Jour. */
  function widgetData(now){
    now=now||new Date();
    var t0=iso(now), tm=t0.slice(0,7), days={};
    for(var i=0;i<7;i++){
      var d=addDays(t0,i), j={retard:[],rappels:[],evts:[],taches:[]};
      if(i===0){
        S.tasks.filter(function(x){return !x.done&&((x.date&&x.date<d)||(x.month&&x.month<tm))})
          .sort(function(a,b){return (a.date||a.month).localeCompare(b.date||b.month)})
          .forEach(function(x){ j.retard.push(ligne('tache',x.id,x.title,x.date?x.date.slice(8)+'/'+x.date.slice(5,7):fmtMonth(x.month))) });
        S.reminders.filter(function(r){return r.recur==='none'&&!r.done&&r.date<d})
          .forEach(function(r){ j.retard.push(ligne('rappel',r.id,'🔔 '+r.title,r.date.slice(8)+'/'+r.date.slice(5,7))) });
      }
      remindersOn(d).filter(function(r){return !remDone(r,d)})
        .forEach(function(r){ j.rappels.push(ligne('rappel',r.id,r.title,r.time||'')) });
      eventsAll(d).filter(function(e){return !evIsHidden(e)})
        .forEach(function(e){ var h=e.start&&e.date===d?e.start:''; j.evts.push(ligne('evt',e.id,evTitle(e),h,h?e.end||'':'')) });
      S.tasks.filter(function(x){return !x.done&&(x.date===d||dueOn(x,d))}).sort(byScore)
        .forEach(function(x){ j.taches.push(ligne('tache',x.id,x.title,x.time||'')) });
      ['retard','rappels','evts','taches'].forEach(function(k){ if(j[k].length>WMAX) j[k]=j[k].slice(0,WMAX) });
      days[d]=j;
    }
    return {v:1, gen:now.toISOString(), day:t0, hm:hhmm(now), days:days};
  }
  /* Envoi au widget : seulement si le contenu a changé (ou, avec force, s'il date de plus de 15 min). */
  function envoyerWidget(force){
    if(!WG||typeof S==='undefined'||typeof remindersOn!=='function') return Promise.resolve(false);
    try{
      var dt=widgetData(), sig=JSON.stringify(dt.days);
      if(sig===wLast&&!(force&&Date.now()-wAt>15*60e3)) return Promise.resolve(false);
      wLast=sig; wAt=Date.now();
      return WG.setData({json:JSON.stringify(dt)}).then(function(){return true},function(){ wLast=''; return false });
    }catch(e){ return Promise.resolve(false) }
  }
  function widgetBientot(){ clearTimeout(wT); wT=setTimeout(function(){ envoyerWidget(false) },2000); }
  /* Toucher une ligne du widget : écran Jour sur le bon jour, ligne entourée. */
  function surligner(id,a){
    setTimeout(function(){
      try{ var b=document.querySelector('[data-a="'+(a||'editRem')+'"][data-id="'+id+'"]'), it=b&&(b.closest('.item,.tl-ev')||b);
        if(it){it.scrollIntoView({block:'center'});it.style.outline='3px solid var(--accent,#2dd4bf)';setTimeout(function(){it.style.outline=''},4000)} }catch(e){}
    },400);
  }
  function ouvrirWidget(url){
    var m=/^fr\.xaviergougaud\.theta:\/\/widget\/open\/?(\?.*)?$/.exec(String(url||'')); if(!m) return false;
    var q={}; String(m[1]||'').replace(/^\?/,'').split('&').forEach(function(kv){ if(!kv) return; var i=kv.indexOf('='); q[decodeURIComponent(kv.slice(0,i<0?kv.length:i))]=decodeURIComponent((i<0?'':kv.slice(i+1)).replace(/\+/g,' ')) });
    var essai=0;
    (function go(){
      if(typeof A==='undefined'||typeof render!=='function'){ if(essai++<40) return setTimeout(go,250); return; }
      try{
        if(typeof closeSheet==='function') closeSheet();
        var off=0; if(q.day&&/^\d{4}-\d\d-\d\d$/.test(q.day)) off=Math.max(0,Math.min(6,Math.round((parseD(q.day)-parseD(today()))/864e5)));
        jourOff=off; view='jour'; sub=null; render();
        var a={tache:'editTask',rappel:'editRem',evt:'editEvent'}[q.k];
        if(a&&q.id) surligner(q.id,a);
      }catch(er){}
    })();
    return true;
  }
  if(App){
    App.addListener('appUrlOpen',function(e){ ouvrirWidget(e&&e.url) });
    App.addListener('appStateChange',function(st){ if(st&&!st.isActive){ clearTimeout(wT); envoyerWidget(true); } });
  }
  if(WG) window.addEventListener('load',function(){
    setTimeout(function(){
      var orig=window.save;
      if(typeof orig==='function'&&!orig.__widget){
        var w=function(){var r=orig.apply(this,arguments);widgetBientot();return r}; w.__widget=1; if(orig.__natif) w.__natif=1; window.save=w;
      }
      envoyerWidget(true);
      setInterval(function(){ envoyerWidget(false) },10*60e3);   // nouveau jour, rappel passé
    },1500);
  });
  window.__natifWidget={widgetData:widgetData,envoyer:envoyerWidget,ouvrir:ouvrirWidget};

  /* ---------- Rappels natifs ---------- */
  if(!LN) return;
  var CH='rappels', MAXN=200, DAYS=30, SNOOZE_MIN=1e9;   // ids >= 1e9 : réservés (test, reports)
  var ST={perm:'?',exact:'?',n:0,err:''}, busy=false, again=false, lastSig='', tmr=null, chanOk=false;

  function cfg(){
    var s=(typeof S!=='undefined'&&S.settings)||{};
    return {on:s.rapOn!==false&&s.rapWho!=='google', who:s.rapWho||'', lead:Math.max(0,+s.rapLead||0), notime:s.rapNoTime===undefined?'08:00':(s.rapNoTime||'')};
  }
  function nid(key,used){
    var h=5381; for(var i=0;i<key.length;i++) h=((h<<5)+h+key.charCodeAt(i))|0;
    var n=(Math.abs(h)%900000000)+1; while(used[n]) n=n%900000000+1; used[n]=1; return n;
  }
  function atOf(day,hm,lead){
    var d=parseD(day), p=String(hm).split(':'); d.setHours(+p[0]||0,+p[1]||0,0,0);
    return new Date(d.getTime()-lead*60000);
  }
  /* La liste des notifications à programmer (fonction pure : testable) */
  function calculer(now){
    var c=cfg(), out=[], used={}, t0=today();
    if(!c.on) return out;
    for(var i=0;i<=DAYS;i++){
      var day=addDays(t0,i);
      for(var k=0;k<S.reminders.length;k++){
        var r=S.reminders[k], rc=r.recur||'none';
        if(!remOccurs(r,day)) continue;
        if(rc==='none'&&r.done) continue;
        if(day===t0&&remDone(r,day)) continue;
        var hm=r.time||c.notime; if(!hm) continue;
        var at=atOf(day,hm,r.time?c.lead:0);
        if(at.getTime()<now+10000) continue;
        out.push({at:at,r:r,day:day});
      }
    }
    out.sort(function(a,b){return a.at-b.at});
    return out.slice(0,MAXN).map(function(o){
      return {id:nid(o.r.id+'|'+o.day,used), title:'🔔 '+o.r.title,
        body:o.r.time?('Rappel de '+o.r.time):'Rappel du jour',
        schedule:{at:o.at.toISOString(),allowWhileIdle:true}, channelId:CH, smallIcon:'ic_stat_theta', actionTypeId:'RAPPEL',
        extra:{rid:o.r.id,day:o.day}};
    });
  }
  /* ---------- Actions sur la notification : ✓ Fait · ⏰ 10 min · ⏰ 1 h ---------- */
  function sid(key){ var h=5381; for(var i=0;i<key.length;i++) h=((h<<5)+h+key.charCodeAt(i))|0; return SNOOZE_MIN+1000+(Math.abs(h)%100000000); }
  function reporter(ex,title,min){
    return LN.schedule({notifications:[{id:sid(ex.rid+'|'+ex.day+'|'+Date.now()),title:title||'🔔 Rappel',body:'Rappel reporté',
      schedule:{at:new Date(Date.now()+min*60000).toISOString(),allowWhileIdle:true},channelId:CH,smallIcon:'ic_stat_theta',actionTypeId:'RAPPEL',extra:ex}]});
  }
  function action(ev){
    try{
      var aid=ev&&ev.actionId, n=(ev&&ev.notification)||{}, ex=n.extra||{};
      var r=(typeof S!=='undefined'&&S.reminders||[]).filter(function(x){return x.id===ex.rid})[0];
      if(aid==='fait'){
        if(r&&!remDone(r,ex.day)) A.toggleRem(r.id,{dataset:{v:ex.day}});
        if(typeof toast==='function') toast('✓ Fait : '+(r?r.title:''));
      }else if(aid==='p10'||aid==='p60'){
        if(ex.rid) reporter(ex,n.title,aid==='p10'?10:60).then(function(){ if(typeof toast==='function') toast('⏰ Rappel reporté de '+(aid==='p10'?'10 min':'1 h')) });
      }else{
        if(typeof view!=='undefined'&&typeof render==='function'){view='jour';sub=null;render()}
        if(ex.rid) surligner(ex.rid,'editRem');
      }
    }catch(e){ ST.err='action : '+(e&&e.message||e) }
  }
  window.__natifAction=action;
  function signature(){
    var c=cfg();
    return JSON.stringify([c,today(),S.reminders.map(function(r){return [r.id,r.title,r.date,r.time,r.recur,r.days,r.done,r.lastDone]})]);
  }
  async function canal(){
    if(chanOk) return;
    await LN.createChannel({id:CH,name:'Rappels',description:'Rappels de Thêta',importance:4,visibility:1,vibration:true,lights:true});
    chanOk=true;
  }
  async function etat(){
    try{ST.perm=(await LN.checkPermissions()).display}catch(e){ST.perm='?'}
    try{ST.exact=(await LN.checkExactNotificationSetting()).exact_alarm}catch(e){ST.exact='?'}
    try{var p=await LN.getPending(); ST.n=(p.notifications||[]).filter(function(n){return n.id<SNOOZE_MIN}).length}catch(e){}
    return ST;
  }
  async function planifier(force){
    if(typeof S==='undefined'||!S.reminders) return;
    var sig=signature(); if(!force&&sig===lastSig) return;
    if(busy){again=true;return}
    busy=true; ST.err='';
    try{
      var p=await LN.getPending();
      var old=(p.notifications||[]).filter(function(n){return n.id<SNOOZE_MIN}).map(function(n){return {id:n.id}});
      if(old.length) await LN.cancel({notifications:old});
      var perm=await LN.checkPermissions();
      if(perm.display==='prompt'||perm.display==='prompt-with-rationale') perm=await LN.requestPermissions();
      ST.perm=perm.display;
      if(cfg().on&&perm.display==='granted'){
        await canal();
        var list=calculer(Date.now());
        for(var i=0;i<list.length;i+=50) await LN.schedule({notifications:list.slice(i,i+50)});
      }
      lastSig=sig;
    }catch(e){ ST.err=String(e&&e.message||e) }
    busy=false;
    await etat();
    if(again){again=false;planifierBientot()}
    majEtat();
  }
  function planifierBientot(){ clearTimeout(tmr); tmr=setTimeout(function(){planifier(false)},1500); }

  /* ---------- Réglages › 🔔 Rappels de l'appli ---------- */
  var LEADS=[[0,'À l\'heure'],[5,'5 min avant'],[10,'10 min avant'],[15,'15 min avant'],[30,'30 min avant']];
  window.natifRegHtml=function(s){
    var c=cfg(), e=function(x){return String(x).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
    return '<div class="sec">🔔 Rappels de l\'appli</div><div class="card">'+
      '<div class="small muted">Thêta programme tes rappels dans Android : ils sonnent même appli fermée, sans Internet ni Google. Ces réglages sont propres à ce téléphone.</div>'+
      '<div class="srow"><div class="grow">Rappels sonores<div class="small muted">Désactive pour couper toutes les sonneries de l\'appli</div></div><input type="checkbox" class="sw" data-c="setting" data-f="rapOn" '+(c.on?'checked':'')+'></div>'+
      '<label class="fld"><span>Qui sonne pour les rappels ?</span><select data-c="setting" data-f="rapWho">'+[['','Les deux (Thêta et Google Agenda)'],['theta','Thêta seulement (conseillé)'],['google','Google Agenda seulement']].map(function(o){return '<option value="'+o[0]+'" '+(c.who===o[0]?'selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'+
      '<div class="small muted">Si tes rappels sont aussi envoyés à Google Agenda, le téléphone peut sonner deux fois. « Thêta seulement » les garde dans l\'agenda, mais sans alerte. Ce choix vaut pour tous tes appareils.</div>'+
      '<label class="fld"><span>Avance</span><select data-c="setting" data-f="rapLead">'+LEADS.map(function(l){return '<option value="'+l[0]+'" '+(c.lead===l[0]?'selected':'')+'>'+l[1]+'</option>'}).join('')+'</select></label>'+
      '<label class="fld"><span>Rappels sans heure</span><input type="time" data-c="setting" data-f="rapNoTime" value="'+e(c.notime)+'"></label>'+
      '<div class="small muted">Un rappel sans heure sonne à cette heure-là. Efface l\'heure pour qu\'il ne sonne pas.</div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn primary" data-a="natifTest">🔔 Tester dans 1 minute</button><button class="btn ghost" data-a="natifRecalc">↻ Recalculer</button></div>'+
      '<div id="natifState" class="small muted" style="margin-top:10px"></div>'+
      '<div class="small muted" style="margin-top:8px">Si une sonnerie manque : Paramètres Android › Applis › Thêta › Batterie › « Sans restriction ».</div></div>'+
      '<div class="sec">⬆️ Mise à jour de l\'appli</div><div class="card"><div class="small muted">Thêta cherche seule une nouvelle version au lancement et au retour dans l\'appli (au plus toutes les 3 heures).</div>'+
      '<div id="natifMajEtat" class="small muted" style="margin-top:8px"></div>'+
      '<div style="margin-top:10px"><button class="btn primary" data-a="natifMaj">⬆️ Chercher une mise à jour</button></div></div>';
  };
  function majEtat(){
    var el=document.getElementById('natifState'); if(!el) return;
    var perm=ST.perm==='granted'?'✅ Notifications autorisées':'⚠️ Notifications non autorisées ('+ST.perm+')';
    var ex=ST.exact==='granted'?'✅ Heure exacte autorisée':(ST.exact==='?'?'':'⚠️ Heure exacte refusée : les sonneries peuvent arriver en retard');
    el.innerHTML=perm+'<br>'+(ex?ex+'<br>':'')+'🗓️ '+ST.n+' rappel(s) programmé(s) sur '+DAYS+' jours'+(ST.err?'<br>❌ '+ST.err.replace(/[<>&]/g,''):'');
    if(ST.perm!=='granted'&&!document.getElementById('natifAsk')){
      var b=document.createElement('button'); b.id='natifAsk'; b.className='btn primary'; b.style.marginTop='8px'; b.textContent='Autoriser les notifications'; b.setAttribute('data-a','natifAsk'); el.appendChild(b);
    }
  }
  window.natifAfter=function(){ etat().then(majEtat); majEtat(); majEtatVersion(); };

  function brancher(){
    if(typeof A==='undefined'||typeof S==='undefined') return;
    A.natifTest=function(){
      LN.schedule({notifications:[{id:SNOOZE_MIN+7,title:'🔔 Test de Thêta',body:'Si tu entends cette sonnerie, les rappels marchent.',
        schedule:{at:new Date(Date.now()+60000).toISOString(),allowWhileIdle:true},channelId:CH,smallIcon:'ic_stat_theta'}]})
        .then(function(){toast('🔔 Test dans 1 minute : ferme Thêta et verrouille l\'écran')},function(e){toast('❌ '+(e&&e.message||e))});
    };
    A.natifRecalc=function(){ planifier(true).then(function(){toast('Rappels recalculés : '+ST.n)}) };
    A.natifAsk=function(){ LN.requestPermissions().then(function(){return planifier(true)}).then(function(){if(typeof render==='function')render()}) };
    var orig=window.save;
    if(typeof orig==='function'&&!orig.__natif){
      var w=function(){var r=orig.apply(this,arguments);planifierBientot();return r}; w.__natif=1; window.save=w;
    }
    if(App) App.addListener('appStateChange',function(st){ if(st&&st.isActive) planifierBientot() });
    try{
      LN.registerActionTypes({types:[{id:'RAPPEL',actions:[{id:'fait',title:'✓ Fait'},{id:'p10',title:'⏰ Dans 10 min'},{id:'p60',title:'⏰ Dans 1 h'}]}]}).catch(function(){});
      LN.addListener('localNotificationActionPerformed',action);
    }catch(e){}
    canal().catch(function(){}); planifier(true);
  }
  window.addEventListener('load',function(){ setTimeout(brancher,1200) });
  window.__natifTest={calculer:calculer,planifier:planifier,ST:ST};
})();
