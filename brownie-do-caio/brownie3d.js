/* Brownie do Caio: modelo 3D real (Hyper3D Rodin, textura de foto) girando 360°.
   Gira sozinho, arrasto horizontal com inércia (tocar sem arrastar não faz nada), rolagem dá impulso.
   A foto recortada fica visível até o modelo carregar. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const palco=document.getElementById('palco'),cv=document.getElementById('b3d');
cv.style.opacity=0;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
// plano B: se o 3D não rodar, o brownie aparece em foto com a mesma entrada (só em caso de falha)
let ok=false;
function planoB(){if(ok||palco.querySelector('.bw'))return;const im=new Image();im.className='bw';im.alt='';im.src='brownie.webp';
  im.style.cssText='position:absolute;left:6%;top:14%;width:88%;opacity:0;transform:translateY(4%) scale(.9);transition:opacity 1.2s,transform 1.6s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 30px 40px rgba(0,0,0,.55));pointer-events:none';
  im.onload=()=>requestAnimationFrame(()=>{im.style.opacity=1;im.style.transform='none';palco.classList.add('tocando')});cv.parentNode.appendChild(im)}
setTimeout(planoB,10000);
let r;try{r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){planoB();throw e}
r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.NoToneMapping;
const cena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.01,100);
const pivo=new THREE.Group();cena.add(pivo);

function tam(){const b=cv.getBoundingClientRect(),w=Math.max(1,Math.round(b.width));r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.setSize(w,w,false);cam.aspect=1;cam.updateProjectionMatrix()}
new ResizeObserver(tam).observe(cv);tam();

const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);L.load('brownie.glb?v=3',g=>{
  const m=g.scene;
  // textura "Shaded" já traz a luz da foto: material sem iluminação preserva o realismo
  m.traverse(o=>{if(o.isMesh){const t=o.material.map||o.material.emissiveMap;if(t){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=r.capabilities.getMaxAnisotropy()}
    o.material=new THREE.MeshBasicMaterial({map:t||null,color:t?0xffffff:0x5a3420})}});
  const box=new THREE.Box3().setFromObject(m),c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
  m.position.sub(c);K=1/Math.max(s.x,s.y,s.z);pivo.scale.setScalar(K*.82);pivo.add(m);
  cam.position.set(0,1.02,3.3);cam.lookAt(0,-.03,0);
  // sobe a textura e compila antes de mostrar: a entrada não engasga
  m.traverse(o=>{if(o.isMesh&&o.material.map)r.initTexture(o.material.map)});r.compile(cena,cam);
  ok=true;requestAnimationFrame(()=>{t0=performance.now();palco.classList.add('tocando')});
},undefined,e=>{console.warn('modelo 3D indisponível',e);planoB()});

let K=1,t0=0,ang=-.6,vel=0,drag=0,x0=0,y0=0,lx=0,ult=-1e9,last=0,vis=true,sy=scrollY;
const AUTO=.35; // rad/s
cv.addEventListener('pointerdown',e=>{drag=1;x0=lx=e.clientX;y0=e.clientY});
addEventListener('pointermove',e=>{if(!drag)return;
  if(drag===1){const dx=e.clientX-x0,dy=e.clientY-y0;if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=0;return}if(Math.abs(dx)<8)return;
    drag=2;lx=e.clientX;palco.classList.add('mexeu');cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)}
  const d=(e.clientX-lx)/cv.clientWidth*Math.PI*1.6;lx=e.clientX;ang+=d;vel=vel*.4+d*.6*60;ult=performance.now()});
const solta=()=>{drag=0};addEventListener('pointerup',solta);addEventListener('pointercancel',solta);
addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(!drag&&Math.abs(d)<200)vel+=d*.02},{passive:true});
new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(palco);

function tick(t){requestAnimationFrame(tick);const dt=Math.min((t-(last||t))/1000,.05);last=t;if(!vis||!pivo.children.length)return;
  if(drag!==2){const alvo=RM?0:AUTO;vel+=(alvo-vel)*Math.min(1,dt*(t-ult<1200?.8:2.2));ang+=vel*dt}
  // entrada: surge girando, crescendo e subindo (1,6 s, desacelerando)
  const e=t0?Math.min(1,(t-t0)/1600):0,ez=1-Math.pow(1-e,3);cv.style.opacity=ez.toFixed(3);
  pivo.scale.setScalar(K*(.82+.18*ez));
  pivo.rotation.y=ang-(1-ez)*1.6;pivo.position.y=(RM?0:Math.sin(t/1700)*.012)-(1-ez)*.06;
  r.render(cena,cam)}
requestAnimationFrame(tick);
