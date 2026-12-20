/* Brownie do Caio: brownie em 3D com uma foto só (recorte nítido, nada de quadros).
   Inclina sozinho em órbita lenta, segue o mouse, gira com o arrasto (mola e inércia) e com a rolagem.
   Toque sem arrastar não faz nada. Brilho e sombra acompanham o ângulo. 60 fps, inclusive sem vídeo. */
(function(){
  var g=document.getElementById('gira'),palco=document.getElementById('palco'),br=document.getElementById('brilho'),sb=document.getElementById('sombra');if(!g)return;
  var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ry=0,rx=0,vy=0,drag=0,x0=0,y0=0,lx=0,hx=0,hy=0,thx=0,thy=0,ultimo=-1e9,lastT=0,vis=true,sc=0;
  g.addEventListener('pointerdown',function(e){drag=1;x0=lx=e.clientX;y0=e.clientY});
  addEventListener('pointermove',function(e){
    if(e.pointerType==='mouse'&&!drag){var r=palco.getBoundingClientRect();thx=Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width-.5)*2));thy=Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height-.5)*2))}
    if(!drag)return;
    if(drag===1){var dx=e.clientX-x0,dy=e.clientY-y0;if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=0;return}if(Math.abs(dx)<8)return;
      drag=2;lx=e.clientX;palco.classList.add('mexeu');g.setPointerCapture&&g.setPointerCapture(e.pointerId)}
    var d=(e.clientX-lx)/palco.clientWidth*70;lx=e.clientX;ry+=d*(1-Math.min(.85,Math.abs(ry)/40));vy=d;ultimo=performance.now()});
  function solta(){drag=0}
  addEventListener('pointerup',solta);addEventListener('pointercancel',solta);
  palco.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')thx=thy=0});
  new IntersectionObserver(function(es){vis=es[0].isIntersecting}).observe(palco);
  function tick(t){requestAnimationFrame(tick);var dt=Math.min((t-(lastT||t))/1000,.05);lastT=t;if(!vis)return;
    var s=t/1000,auto=RM?0:1;
    // alvo: órbita lenta + mouse; o arrasto solta com inércia e volta com mola
    var ay=auto*(Math.sin(s*.55)*13)+hx*14,ax=auto*(Math.sin(s*.4+1)*4)-hy*8;
    hx+=(thx-hx)*Math.min(1,dt*3);hy+=(thy-hy)*Math.min(1,dt*3);
    if(drag!==2){ry+=vy*dt*40;vy*=Math.pow(.02,dt);ry+=(ay-ry)*Math.min(1,dt*(t-ultimo<700?.6:1.8))}
    var r=palco.getBoundingClientRect();sc=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight));
    rx+=(ax+sc*10-rx)*Math.min(1,dt*4);
    var fy=RM?0:Math.sin(s*1.1)*1.4;
    g.style.transform='perspective(1000px) translateY('+fy.toFixed(2)+'%) rotateX('+(8+rx).toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg)';
    br.style.setProperty('--bx',(50-ry*2.2).toFixed(1)+'%');
    sb.style.transform='translateX('+(-ry*.6).toFixed(1)+'%) scale('+(1-fy*.04).toFixed(3)+','+(1-fy*.06).toFixed(3)+')';
    sb.style.opacity=(.85-fy*.05).toFixed(2)}
  requestAnimationFrame(tick);
})();
