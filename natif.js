/* natif.js · Thêta · fonctions propres à l'appli Android (Capacitor)
   Rôle : bouton Retour d'Android, et (étapes suivantes) rappels natifs, partage, dictée.
   Sur le web (github.io), ce fichier ne fait RIEN : il s'arrête dès la première ligne.
   Données lues et écrites : view, sub (navigation de Thêta, aucune donnée enregistrée). */
(function(){
  'use strict';
  var C=window.Capacitor;
  if(!(C&&C.isNativePlatform&&C.isNativePlatform())) return;
  window.THETA_NATIVE=true;
  document.documentElement.classList.add('native');
  var App=C.Plugins&&C.Plugins.App;
  if(!App) return;
  /* Bouton Retour : revient à l'écran précédent ; depuis Jour, quitte l'appli. */
  App.addListener('backButton',function(ev){
    try{
      if(ev&&ev.canGoBack){history.back();return}
      var bb=document.getElementById('backBtn');
      if(bb&&!bb.classList.contains('hidden')){bb.click();return}
      if(typeof view!=='undefined'&&view!=='jour'&&typeof render==='function'){view='jour';sub=null;render();return}
    }catch(e){}
    App.exitApp();
  });
})();
