/* Brownie do Caio: giro com quadros fotorrealistas (045 a 093, um sentido só, ~45°).
   Roda sozinho em vaivém suave, arrasto com inércia, toque sem arrastar não faz nada.
   Inclinação em perspectiva e flutuação leve reforçam o 3D. Canvas 2D: funciona no modo economia do iPhone. */
(function(){
  var cv=document.getElementById('b3d'),palco=document.getElementById('palco'),gira=document.getElementById('gira');if(!cv)return;
  var I0=45,N=49,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ctx=cv.getContext('2d',{alpha:false}),F=new Array(N),prontos=0,M=(N-1)/2;
  var pos=M,vel=0,fase=0,amp=M*.97,ultimo=-1e9,drag=0,x0=0,y0=0,lx=0,over=0,overV=0,lastT=0,sy=scrollY,hx=0,hy=0,thx=0,thy=0,vis=true,desenhado=-1;

  function url(i){return 'giro/0'+(I0+i)+'.avif'}
  function carrega(i){if(F[i]!==undefined)return;F[i]=null;var im=new Image();im.decoding='async';
    im.onload=function(){var ok=function(b){F[i]=b;if(++prontos===1){tam();palco.classList.add('tocando')}};
      if(window.createImageBitmap)createImageBitmap(im).then(ok,function(){ok(im)});else ok(im)};
    im.src=url(i)}
  // centro primeiro, depois as pontas, depois refina: o giro inteiro fica disponível cedo
  var ordem=[Math.round(M),0,N-1];[12,6,3,1].forEach(function(p){for(var i=0;i<N;i+=p)if(ordem.indexOf(i)<0)ordem.push(i)});
  var k=0;(function lote(){for(var b=0;b<6&&k<ordem.length;b++,k++)carrega(ordem[k]);if(k<ordem.length)setTimeout(lote,30)})();

  function tam(){var r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.round(r.width*d);if(w&&cv.width!==w){cv.width=cv.height=w;desenhado=-1}}
  new ResizeObserver(tam).observe(cv);
  // ângulo real de cada quadro (medido): velocidade constante, sem os pulos do vídeo original
  var U=[0,.0222,.0409,.0640,.0846,.1060,.1266,.1492,.1708,.1940,.2166,.2395,.2708,.2911,.3121,.3346,.3546,.3763,.3960,.4148,.4348,.4549,.4746,.4940,.5223,.5423,.5622,.5835,.6037,.6233,.6429,.6629,.6831,.7011,.7203,.7386,.7680,.7911,.8091,.8262,.8451,.8682,.8865,.9048,.9231,.9395,.9574,.9756,1];
  function quadroDe(p){var u=p/(N-1),i=0;while(i<N-2&&U[i+1]<u)i++;return i+Math.max(0,Math.min(1,(u-U[i])/(U[i+1]-U[i])))}
  function q(i){if(F[i])return F[i];for(var s=1;s<N;s++){if(F[i-s])return F[i-s];if(F[i+s])return F[i+s]}return null}
  function desenha(){var p=quadroDe(Math.max(0,Math.min(N-1,pos)));if(Math.abs(p-desenhado)<.004)return;
    var a=Math.floor(p),t=p-a,A=q(a),B=F[Math.min(N-1,a+1)],w=cv.width;if(!A||!w)return;desenhado=p;
    ctx.imageSmoothingQuality='high';ctx.globalAlpha=1;ctx.drawImage(A,0,0,w,w);
    if(B&&B!==A&&t>.01){ctx.globalAlpha=t;ctx.drawImage(B,0,0,w,w);ctx.globalAlpha=1}} // mistura de quadros: 60 fps sem degrau

  // arrasto: só vira giro depois de 8 px na horizontal; tocar sem mexer não faz nada; vertical rola a página
  cv.addEventListener('pointerdown',function(e){drag=1;x0=lx=e.clientX;y0=e.clientY});
  cv.addEventListener('pointermove',function(e){
    if(e.pointerType==='mouse'&&!drag){var r=cv.getBoundingClientRect();thx=(e.clientX-r.left)/r.width-.5;thy=(e.clientY-r.top)/r.height-.5}
    if(!drag)return;
    if(drag===1){var dx0=e.clientX-x0,dy0=e.clientY-y0;if(Math.abs(dy0)>10&&Math.abs(dy0)>Math.abs(dx0)){drag=0;return}
      if(Math.abs(dx0)<8)return;drag=2;lx=e.clientX;vel=0;palco.classList.add('mexeu');cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)}
    var d=(e.clientX-lx)/cv.clientWidth*(N-1)*1.6;lx=e.clientX;
    var np=pos+d;if(np<0||np>N-1){over+=d*.45;np=Math.max(0,Math.min(N-1,np))}
    pos=np;vel=vel*.5+d*.5;ultimo=performance.now()});
  function solta(){if(drag===2)ultimo=performance.now();drag=0}
  addEventListener('pointerup',solta);addEventListener('pointercancel',solta);
  cv.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){thx=thy=0}});
  addEventListener('scroll',function(){var d=scrollY-sy;sy=scrollY;if(!drag&&Math.abs(d)<200){vel+=d*.006;ultimo=performance.now()-1200}},{passive:true});
  new IntersectionObserver(function(es){vis=es[0].isIntersecting}).observe(palco);

  function tick(t){requestAnimationFrame(tick);var dt=Math.min((t-(lastT||t))/1000,.05);lastT=t;if(!vis||!prontos)return;
    var parado=t-ultimo;
    if(drag!==2){
      pos+=vel*dt*60;vel*=Math.pow(.04,dt);
      if(pos<0){over+=vel*.35;pos=0;vel=0}else if(pos>N-1){over+=vel*.35;pos=N-1;vel=0}
      if(!RM&&parado>1800&&Math.abs(vel)<.04){ // retoma o vaivém sozinho, sem tranco
        fase+=dt*.85;var alvo=M+amp*Math.sin(fase),mix=Math.min(1,(parado-1800)/1600);pos+=(alvo-pos)*mix*Math.min(1,dt*3)}
      else fase=Math.asin(Math.max(-1,Math.min(1,(pos-M)/amp)));
    }
    // mola da inclinação quando o arrasto passa do limite: o giro "continua" em perspectiva e volta
    overV+=(-over*110-overV*13)*dt;over+=overV*dt;over=Math.max(-N*.3,Math.min(N*.3,over));
    hx+=(thx-hx)*Math.min(1,dt*4);hy+=(thy-hy)*Math.min(1,dt*4);
    var ry=over/(N-1)*36+hx*7,rx=-hy*5,fy=RM?0:Math.sin(t/1600)*.8;
    gira.style.transform='perspective(1100px) translateY('+fy.toFixed(2)+'%) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg)';
    desenha()}
  requestAnimationFrame(tick);
})();
