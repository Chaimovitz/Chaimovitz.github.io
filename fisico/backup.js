(function(){
function msg(t){document.querySelectorAll('#pf-bkmsg').forEach(function(e){e.textContent=t;e.hidden=!t;});}
document.querySelectorAll('#pf-export').forEach(function(b){b.addEventListener('click',async function(){
 var s=window.__pfStore.get();var name='fisico8m-backup-'+window.PF.hoje()+'.json';
 var blob=new Blob([JSON.stringify(s,null,1)],{type:'application/json'});
 try{var file=new File([blob],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Backup Físico 8M'});msg('Backup gerado.');return;}}catch(e){if(e&&e.name==='AbortError')return;}
 var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1000);msg('Backup baixado.');
});});
document.querySelectorAll('#pf-import').forEach(function(inp){inp.addEventListener('change',function(){
 var f=inp.files&&inp.files[0];if(!f)return;var r=new FileReader();
 r.onload=function(){try{var d=JSON.parse(r.result);if(!d||typeof d!=='object'||!d.dias)throw new Error('x');
  var cur=window.__pfStore.get();var out={dias:Object.assign({},cur.dias,d.dias),testes:Object.assign({},cur.testes,d.testes||{}),meus:Object.assign({},cur.meus,d.meus||{}),treinos:Object.assign({},cur.treinos,d.treinos||{})};
  window.__pfStore.replace(out);window.PF.loaded=null;window.PF.loadDay(window.PF.day);msg('Importado: '+Object.keys(d.dias).length+' dias.');}catch(e){msg('Arquivo inválido.');}
  inp.value='';};
 r.readAsText(f);});});
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}
})();
