(function(){
var KEY='fisico8m:v1';
var store=null;
try{store=JSON.parse(localStorage.getItem(KEY));}catch(e){}
if(!store||typeof store!=='object')store={};
['dias','testes','meus','treinos'].forEach(function(k){if(!store[k]||typeof store[k]!=='object')store[k]={};});
try{var sd=window.__pfSeed;if(sd&&!localStorage.getItem('fisico8m:seeded')){['dias','testes','meus'].forEach(function(k){Object.keys(sd[k]||{}).forEach(function(id){if(!store[k][id])store[k][id]=sd[k][id];});});localStorage.setItem(KEY,JSON.stringify(store));localStorage.setItem('fisico8m:seeded','1');}}catch(e){}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}}
window.__pfStore={get:function(){return store;},replace:function(s){store={dias:s.dias||{},testes:s.testes||{},meus:s.meus||{},treinos:s.treinos||{}};persist();api._all();}};
var draws={},calcs={},onData=[],cache={};
function raw(id){return Object.keys(store[id]||{}).map(function(k){return Object.assign({id:k},store[id][k]);});}
function get(id){if(cache[id])return cache[id];var r;if(calcs[id]){var c=calcs[id];r={status:'ok',data:c.fn.apply(null,c.inputs.map(function(i){return get(i).data;}))};}else r={status:'ok',data:raw(id)};cache[id]=r;return r;}
function vis(el){return !el.closest('[hidden]');}
function run(name){var d=draws[name];if(!d)return;document.querySelectorAll('[data-draw="'+name+'"]').forEach(function(el){if(!vis(el))return;try{if(typeof d.fn==='function')d.fn(el);else{if(!d.made.has(el))d.made.set(el,d.fn.mount(el));d.fn.update(el,d.made.get(el));}}catch(e){console.error(name,e);}});}
var pending=null;
var api={colors:['#C6FF3D','#3DD9FF'],
 data:function(id){return get(id);},
 onData:function(fn){onData.push(fn);fn();},
 calc:function(id,o){calcs[id]=o;},
 loader:function(){},params:function(){return {};},setParams:function(){},resetParams:function(){},
 setLink:function(n){try{history.replaceState(null,'','#'+n);}catch(e){}},
 draw:function(name,fn){if(fn){draws[name]={fn:fn,made:new Map()};return;}run(name);},
 _all:function(){cache={};onData.forEach(function(f){f();});Object.keys(draws).forEach(run);}};
window.dash=api;
function changed(col){cache={};persist();if(col==='treinos')return;clearTimeout(pending);pending=setTimeout(function(){api._all();},30);}
window.claude={use:function(n){return Promise.resolve(n==='user'?{id:function(){return Promise.resolve('local');}}:{
 doc:function(p){return {set:function(row){var parts=p.split('/');var col=parts[parts.length-2],id=parts[parts.length-1];if(!store[col])store[col]={};store[col][id]=JSON.parse(JSON.stringify(row));changed(col);return Promise.resolve();}};},
 collection:function(p){return {add:function(row){var col=p.split('/').pop();col=col==='alimentos'?'meus':col;if(!store[col])store[col]={};var id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);store[col][id]=JSON.parse(JSON.stringify(row));changed();return Promise.resolve({id:id});}};}});}};
new MutationObserver(function(ms){if(ms.some(function(m){return m.target.hidden===false;}))setTimeout(function(){Object.keys(draws).forEach(run);},0);}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden']});
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){Object.keys(draws).forEach(run);},150);});
document.addEventListener('DOMContentLoaded',function(){api._all();});
})();
