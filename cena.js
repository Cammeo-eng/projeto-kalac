// Cena 3D: livro, projetor, painéis, fios e máscara de partículas.
(async()=>{
const raiz=document.documentElement,tela=document.getElementById('cena'),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R;try{R=new THREE.WebGLRenderer({canvas:tela,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){raiz.classList.add('sem3d');return}
tela.addEventListener('webglcontextlost',()=>raiz.classList.add('sem3d'));
const T=THREE,C=0x74eef0,S=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,60);cam.position.z=8;
const ALT=2*8*Math.tan(Math.PI/12);R.localClippingEnabled=true;
const carga=new T.TextureLoader(),tx=(u,cor=true)=>carga.loadAsync(TEXTURAS[u]).then(t=>{if(cor)t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return t});
let frente,verso,lombada,corte,metal;
try{[frente,verso,lombada,corte,metal]=await Promise.all([tx('t-frente.jpg'),tx('t-verso.jpg'),tx('t-lombada.jpg'),tx('t-corte.jpg'),tx('t-metal.jpg',false)])}catch(e){raiz.classList.add('sem3d');return}
try{await Promise.race([document.fonts.load('40px Cluster','610'),new Promise(r=>setTimeout(r,2500))])}catch(e){}

// reflexos: um estúdio com faixas de luz
{const e=new T.Scene(),p=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
e.background=new T.Color(0x0a1626);p(0xffffff,7,1.2,8,5,2,5);p(0x74eef0,6,2,8,-6,1,2);p(0xff3344,4,3,3,4,-3,-5);p(0xffffff,4,7,1.2,0,6,3);p(0x3a6cff,4,6,6,-3,2,-7);
const g=new T.PMREMGenerator(R);S.environment=g.fromScene(e,.03).texture}
const luz=new T.DirectionalLight(0xffffff,1.7);luz.position.set(1.5,2,6);S.add(luz);S.add(new T.AmbientLight(0x9cc8ff,.9));

// ---------- livro ----------
const livro=new T.Group(),gira=new T.Group(),A=1.44,E=.24;S.add(livro);livro.add(gira);
const plano=new T.Plane(new T.Vector3(0,-1,0),9),cl=[plano];
const mat=o=>new T.MeshStandardMaterial({roughness:.5,metalness:.05,envMapIntensity:.55,clippingPlanes:cl,...o});
const preto=mat({color:0x0b1020}),dentro=mat({color:0x10345a,roughness:.7});
const mF=mat({map:frente,metalnessMap:metal,roughnessMap:metal,metalness:1,roughness:1,emissive:0xffffff,emissiveMap:frente,emissiveIntensity:.5});
const mV=mat({map:verso,emissive:0xffffff,emissiveMap:verso,emissiveIntensity:.5}),mL=mat({map:lombada,emissive:0xffffff,emissiveMap:lombada,emissiveIntensity:.5});
const brilho=t=>mat({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.75,roughness:.35});
const corteH=corte.clone();corteH.center.set(.5,.5);corteH.rotation=Math.PI/2;corteH.repeat.set(1,.7);corteH.needsUpdate=true;
const cx=(w,h,d,m,x,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,0,z);gira.add(b);return b};
const capa=cx(1,A,.022,[preto,preto,preto,preto,mF,dentro],0,E/2),contra=cx(1,A,.022,[preto,preto,preto,preto,dentro,mV],0,-E/2);
const lomb=cx(.022,A,E+.022,[dentro,mL,preto,preto,preto,preto],-.5,0),miolo=cx(.955,A-.05,E-.024,[brilho(corte),preto,brilho(corteH),brilho(corteH),dentro,dentro],-.005,0);
const arame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.01,A+.01,E+.03)),new T.LineBasicMaterial({color:C,transparent:true}));gira.add(arame);

// ---------- projetor ----------
const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:2};
const proj=new T.Group();S.add(proj);const aneis=[];
const anel=(r,w,o,seg=96,a0=0,a=Math.PI*2)=>{const m=new T.Mesh(new T.RingGeometry(r,r+w,seg,1,a0,a),new T.MeshBasicMaterial({color:C,opacity:o,...add}));m.rotation.x=-Math.PI/2;proj.add(m);return m};
anel(.5,.012,.9);anel(.95,.006,.5);aneis.push([anel(.66,.05,.5,40,0,2),.5],[anel(.66,.05,.5,40,3.1,1.3),.5],[anel(.82,.02,.8,40,1,2.6),-.35],[anel(1.12,.035,.35,50,0,1.1),.22],[anel(1.12,.035,.35,50,2.4,2),.22]);
{const p=[];for(let i=0;i<90;i++){const a=i/90*Math.PI*2,r=i%5?1.02:1.07;p.push(Math.cos(a)*.99,0,Math.sin(a)*.99,Math.cos(a)*r,0,Math.sin(a)*r)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));proj.add(new T.LineSegments(g,new T.LineBasicMaterial({color:C,opacity:.6,...add})))}
const tempo={value:0};
const cone=new T.Mesh(new T.CylinderGeometry(1.05,.5,1.9,64,1,true),new T.ShaderMaterial({...add,side:T.BackSide,uniforms:{t:tempo},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t;void main(){float l=.65+.35*sin(u.y*150.-t*5.);float r=.75+.25*sin(u.x*90.+t*.6);float s=smoothstep(.06,0.,abs(fract(t*.16)-u.y));gl_FragColor=vec4(.32,.9,.95,(pow(1.-u.y,1.7)*.2*l*r+s*.1));}'}));cone.position.y=.95;proj.add(cone);

// ---------- painéis holográficos ----------
const dias=Math.max(0,Math.floor((FIM-Date.now())/864e5));
const painel=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#0b3a5a88';x.strokeStyle='#74eef0';x.lineWidth=4;
x.beginPath();x.moveTo(34,6);x.lineTo(w-6,6);x.lineTo(w-6,h-34);x.lineTo(w-34,h-6);x.lineTo(6,h-6);x.lineTo(6,34);x.closePath();x.fill();x.stroke();x.fillStyle='#fff';f(x);
const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w/560,h/560),new T.MeshBasicMaterial({map:t,opacity:.9,...add}));return m};
const F=(x,s,t,a,b,c='#fff',al='left')=>{x.font=s;x.fillStyle=c;x.textAlign=al;x.fillText(t,a,b)};
const hud=new T.Group();S.add(hud);
const p1=painel(420,250,x=>{F(x,'76px Cluster','610',34,108);F(x,'600 26px Syne,sans-serif','páginas',270,104,'#9ff');for(let i=0;i<34;i++){const h=10+80*Math.abs(Math.sin(i*1.7)*Math.cos(i*.45));x.fillStyle='#74eef0';x.fillRect(34+i*10.5,226-h,6,h)}});
const p2=painel(460,290,x=>{F(x,'30px Cluster','179,90',28,62,'#ff8a92');F(x,'46px Cluster','124,90',432,262,'#fff','right');x.strokeStyle='#2f86ad';x.lineWidth=1;for(let i=0;i<6;i++){x.beginPath();x.moveTo(28,90+i*26);x.lineTo(432,90+i*26);x.stroke()}x.strokeStyle='#ff3440';x.lineWidth=7;x.beginPath();x.moveTo(28,90);x.lineTo(210,90);x.lineTo(270,188);x.lineTo(432,188);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(432-8,188,11,0,7);x.fill()});
const p3=painel(300,320,x=>{x.lineWidth=20;x.strokeStyle='#1d5f80';x.beginPath();x.arc(150,140,94,0,7);x.stroke();x.strokeStyle='#74eef0';x.beginPath();x.arc(150,140,94,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,dias/46));x.stroke();F(x,'58px Cluster',String(dias),152,160,'#fff','center');F(x,'600 26px Syne,sans-serif','dias restantes',150,290,'#9ff','center')});
[[p1,-1.28,.62,-.55,.45],[p2,1.3,-.2,-.5,-.45],[p3,1.22,.78,-.8,-.4]].forEach(([p,x,y,z,r],i)=>{p.position.set(x,y,z);p.rotation.y=r;p.userData={y,i};hud.add(p)});
const globo=new T.Group(),gm=new T.LineBasicMaterial({color:C,opacity:.35,...add});
for(let i=0;i<8;i++){const c=new T.EllipseCurve(0,0,.34,.34).getPoints(48),g=new T.BufferGeometry().setFromPoints(c),l=new T.LineLoop(g,gm);l.rotation.y=i*Math.PI/8;globo.add(l);if(i<7){const a=(i+1)*Math.PI/8,k=new T.LineLoop(g,gm);k.rotation.x=Math.PI/2;k.scale.setScalar(Math.sin(a));k.position.y=.34*Math.cos(a);globo.add(k)}}
globo.position.set(-1.2,-.42,-.5);hud.add(globo);

// ---------- fios vermelhos ----------
const fios=new T.Group();S.add(fios);const mf=new T.MeshBasicMaterial({color:0xff2a38});
[[[2.6,2,-2.2],[1.3,1.15,-1],[.2,.95,-.75],[-.85,.5,-.35],[-.8,-.1,.5],[-.1,-.6,.85],[.75,-.5,.5],[1,.1,-.4],[1.7,.2,-1],[4,1,-1.6]],[[4,-.6,-1.6],[1.6,-.75,-.6],[.5,-.82,.75],[-.6,-.72,.6],[-.95,-.3,-.4],[0,.2,-.9],[1.1,.75,-.8],[4,1.9,-1.4]]].forEach(p=>fios.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),200,.0048,6),mf)));

// ---------- poeira ----------
const po=new T.BufferGeometry(),NP=360;{const a=new Float32Array(NP*3);for(let i=0;i<NP;i++){a[i*3]=(Math.random()-.5)*9;a[i*3+1]=(Math.random()-.5)*5;a[i*3+2]=-Math.random()*4+1}po.setAttribute('position',new T.BufferAttribute(a,3))}
const poeira=new T.Points(po,new T.PointsMaterial({color:C,size:.02,opacity:.55,...add}));S.add(poeira);

// ---------- máscara de partículas ----------
const mask=new T.Group();S.add(mask);const um={t:tempo,px:{value:1},esc:{value:1}};
const im=new Image();im.onload=()=>{const w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,p=[],k=[];
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*4,l=(d[o]*.3+d[o+1]*.59+d[o+2]*.11)/255;if(l<.13)continue;const u=i/w*2-1,v=1-j/h*2,r=Math.min(1,(u+.15)**2*.9+v*v*.75);
p.push(u*.72,v*1.02,Math.sqrt(1-r)*.62+l*.16-.35);k.push(d[o]/255,d[o+1]/255,d[o+2]/255)}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('cor',new T.Float32BufferAttribute(k,3));
mask.add(new T.Points(g,new T.ShaderMaterial({uniforms:um,vertexShader:`attribute vec3 cor;varying vec3 c;uniform float t,px,esc;float h(float n){return fract(sin(n)*43758.5);}
void main(){vec3 p=position;float f=floor(p.y*16.),q=floor(t*7.);float g=step(.965,h(f*1.7+q*3.1));p.x+=g*(h(f+q)-.5)*.5;p+=normalize(p+.01)*pow(.5+.5*sin(t*.5+h(p.x*91.+p.y*37.)*6.28),60.)*.2;
float s=smoothstep(.07,0.,abs(fract(t*.2)*2.4-1.2-p.y));c=mix(pow(cor,vec3(1.25))*1.35,vec3(.3,.9,.97)*pow((cor.r+cor.g+cor.b)*.42,1.3)*1.2,.38)+s*.45+g*vec3(.1,.3,.35);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*esc*.0082*(8./-m.z);}`,
fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c,1.);}'})))};im.src=TEXTURAS['mascara-p.png'];

// ---------- interação ----------
const palcos=[...document.querySelectorAll('.palco')];let vy=0,ry=-.55,rx=.05,arr=null,moveu=0,nasce=calmo?9:0;
document.querySelectorAll('.pega').forEach(a=>{
a.addEventListener('pointerdown',e=>{if(e.button)return;arr={x:e.clientX,y:e.clientY};moveu=0;vy=0});
a.addEventListener('dragstart',e=>e.preventDefault());a.addEventListener('contextmenu',e=>{if(moveu>6)e.preventDefault()});
a.addEventListener('click',e=>{if(moveu>8)e.preventDefault()})});
addEventListener('pointermove',e=>{if(!arr)return;const dx=e.clientX-arr.x,dy=e.clientY-arr.y;moveu+=Math.abs(dx)+Math.abs(dy);ry+=dx*.01;vy=dx*.6;rx=Math.max(-.5,Math.min(.5,rx+dy*.004));arr={x:e.clientX,y:e.clientY};if(calmo)pede()});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>arr=null);

// ---------- quadro ----------
const svg=document.getElementById('fios'),lis=[...document.querySelectorAll('.mont li')];
const anc=[[capa,-.42,.5,.02],[capa,-.3,-.28,.02],[miolo,-.3,.695,.02],[contra,.42,.5,.012],[miolo,.478,.05,0],[miolo,.44,-.42,.11]],v=new T.Vector3();
svg.innerHTML=anc.map(()=>'<path/><circle r="4"/>').join('');
let W=0,H=0,ab=0;const dim=()=>{const w=tela.clientWidth,h=tela.clientHeight;if(w===W&&h===H)return;W=w;H=h;const pr=Math.min(devicePixelRatio||1,w<800?1.75:2);R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();um.px.value=h*pr/ALT};
const quadro=(t,dt)=>{dim();let m=null,best=1e9,r;
for(const p of palcos){const b=p.getBoundingClientRect();if(b.bottom<-40||b.top>H+40)continue;const d=Math.abs((b.top+b.bottom)/2-H/2);if(d<best){best=d;m=p;r=b}}
tela.style.visibility=m?'visible':'hidden';if(!m)return;
const un=ALT/H,X=((r.left+r.right)/2-W/2)*un,Y=(H/2-(r.top+r.bottom)/2)*un,ph=r.height*un,pw=r.width*un,modo=m.dataset.cena;tempo.value=t;
const ehL=modo==='livro',ehA=modo==='aberto',ehM=modo==='mascara';livro.visible=ehL||ehA;proj.visible=true;hud.visible=ehL;fios.visible=ehL;mask.visible=ehM;
if(!arr){ry+=vy*dt;vy*=Math.exp(-dt*2.2);if(!calmo&&nasce>2)ry+=(ehA?0:.62*(1-.72*Math.max(0,Math.cos(ry))**3))*dt;rx+=(.05-rx)*Math.min(1,dt*1.5)}
const s=Math.min(ph*(ehA?.56:.5),pw*(ehA?.5:.62),2);
ab=ehA?1:0;capa.position.z=E/2+ab*.5;contra.position.z=-E/2-ab*.46;lomb.position.x=-.5-ab*.34;
livro.position.set(X,Y+s*.04+(calmo?0:Math.sin(t*1.1)*.025),0);livro.scale.setScalar(s);gira.rotation.y=ehA?-.72+Math.sin(ry*.7+.4)*.16+(calmo?0:Math.sin(t*.4)*.12):ry;gira.rotation.x=ehA?.2+rx*.5:rx;
if(ehL&&nasce<9){nasce+=dt;const k=Math.min(1,Math.max(0,(nasce-.25)/1.9)),e=k*k*(3-2*k);plano.constant=k>=1?99:livro.position.y+s*(-.85+1.75*e);arame.material.opacity=k>=1?Math.max(0,1-(nasce-2.15)*1.4):1;if(k>=1&&arame.material.opacity<=0)nasce=9}
if(!ehL||nasce>=9){plano.constant=99;arame.visible=false}
proj.position.set(X,Y-s*.86,0);proj.scale.setScalar(s*(ehM?.8:1));for(const[a,k]of aneis)a.rotation.z=t*k;
hud.position.set(X,Y,0);hud.scale.setScalar(s);const fino=W<760,k=fino?.6:1,bx=[-1.36,1.46,1.3],lg=[.375,.41,.27],meio=pw/2/s+(fino?0:.22);p2.visible=!fino;
for(const p of hud.children){if(p===globo){p.rotation.y=t*.4;p.rotation.z=.3;p.scale.setScalar(fino?k:.75);p.position.x=-Math.min(1.02,meio-.34*k)}else{const n=p.userData.i,l=meio-lg[n]*k;p.scale.setScalar(k);p.position.y=p.userData.y+(calmo?0:Math.sin(t*.8+n*2)*.03);p.position.x=Math.sign(bx[n])*Math.min(Math.abs(bx[n]),l)}}
fios.position.set(X,Y,0);fios.scale.setScalar(s);fios.rotation.z=calmo?0:Math.sin(t*.35)*.04;
const sm=Math.min(ph*.44,pw*.62);mask.position.set(X,Y+sm*.06,0);mask.scale.setScalar(sm);um.esc.value=sm;mask.rotation.y=calmo?.2:Math.sin(t*.45)*.55;
poeira.rotation.y=t*.02;poeira.position.y=(scrollY*.0006)%1;
R.render(S,cam);
if(ehA&&W>860){const o=svg.getBoundingClientRect(),n=svg.children;anc.forEach(([q,x,y,z],i)=>{v.set(x,y,z);q.localToWorld(v);v.project(cam);const a=(v.x+1)/2*W-o.left,b=(1-v.y)/2*H-o.top,l=lis[i].getBoundingClientRect(),e=i<3,x0=(e?l.right+12:l.left-12)-o.left,y0=l.top+(i===2?34:14)-o.top;n[i*2].setAttribute('d',`M${x0} ${y0}H${x0+(e?34:-34)}L${a} ${b}`);n[i*2+1].setAttribute('cx',a);n[i*2+1].setAttribute('cy',b)})}
};
window.__quadro=quadro;let ant=0,pd=0;
const pede=()=>{if(!pd)pd=requestAnimationFrame(a=>{pd=0;quadro(2,.016)})};
if(window.__parado)return;
if(calmo){plano.constant=99;quadro(2,.016);addEventListener('scroll',pede,{passive:true});addEventListener('resize',pede);im.addEventListener('load',pede)}
else{const laco=a=>{requestAnimationFrame(laco);const n=a/1000,dt=Math.min(.05,n-ant);ant=n;quadro(n,dt)};requestAnimationFrame(laco)}
})();
