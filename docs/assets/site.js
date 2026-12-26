(() => {
"use strict";
document.documentElement.classList.add("js");
const q=(s,scope=document)=>scope.querySelector(s), qa=(s,scope=document)=>Array.from(scope.querySelectorAll(s));
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
const desktop=window.matchMedia("(min-width: 961px)");
const header=q("#header");

// Original, abstract rotating technology globe. It does not represent real offices or coverage.
const canvas=q("#globe"),ctx=canvas?.getContext("2d");
if(ctx){
 let width=0,height=0,dpr=1,visible=true,raf=0,angle=0,last=0;
 const TAU=Math.PI*2;
 const latitudes=Array.from({length:11},(_,i)=>(i-5)*Math.PI/12);
 const longitudes=Array.from({length:16},(_,i)=>i*TAU/16);
 const stars=Array.from({length:540},(_,i)=>{
   const y=1-2*(i+.5)/540,phi=i*2.399963229728653;
   const ring=Math.sqrt(1-y*y);return [ring*Math.cos(phi),y,ring*Math.sin(phi),.45+((i*137)%113)/113];
 });
 const accents=[[-.35,.73,.59],[.51,.43,.74],[-.71,-.22,.67],[.62,-.57,.54],[.02,.1,.994]];
 function resize(){
   const r=canvas.getBoundingClientRect();
   width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(window.devicePixelRatio||1,desktop.matches?1.65:1);
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   draw();
 }
 function rotate(x,y,z){
   const c=Math.cos(angle),s=Math.sin(angle);
   const xx=x*c+z*s,zz=-x*s+z*c;
   const tilt=-.23,ct=Math.cos(tilt),st=Math.sin(tilt);
   return [xx,y*ct-zz*st,y*st+zz*ct];
 }
 function draw(){
   if(!width||!height)return;
   ctx.clearRect(0,0,width,height);
   const cx=width*(width<850?.59:.60),cy=height*.50;
   const radius=Math.min(width*.36,height*.405);
   function project(x,y,z){const [a,b,c]=rotate(x,y,z);const perspective=1/(1-c*.12);return [cx+a*radius*perspective,cy+b*radius*perspective,c]}
   const glow=ctx.createRadialGradient(cx-radius*.23,cy-radius*.16,radius*.08,cx,cy,radius*1.29);
   glow.addColorStop(0,"rgba(32,125,209,.20)");glow.addColorStop(.7,"rgba(10,64,125,.16)");glow.addColorStop(1,"rgba(3,20,38,0)");
   ctx.fillStyle=glow;ctx.fillRect(cx-radius*1.5,cy-radius*1.5,radius*3,radius*3);
   const buckets=[[],[],[],[]];
   function pathLine(points){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],z=(a[2]+b[2])/2,group=z<0?0:z<.35?1:z<.7?2:3;buckets[group].push([a,b])}}
   latitudes.forEach((lat,i)=>{if(!desktop.matches&&i%2)return;let points=[];const steps=desktop.matches?72:36;for(let j=0;j<=steps;j++){const lon=j*TAU/steps;points.push(project(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)))}pathLine(points)});
   longitudes.forEach((lon,i)=>{if(!desktop.matches&&i%2)return;let points=[];const steps=desktop.matches?38:20;for(let j=0;j<=steps;j++){let lat=-Math.PI/2+j*Math.PI/steps;points.push(project(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)))}pathLine(points)});
   // Batch line strokes by depth to keep animation lightweight.
   buckets.forEach((segments,i)=>{ctx.beginPath();for(const [a,b] of segments){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.lineWidth=i===0?.55:.88;ctx.strokeStyle="rgba(92,190,255,"+[.095,.30,.42,.57][i]+")";ctx.stroke()});
   stars.forEach(([x,y,z,size],i)=>{if(!desktop.matches&&i%4)return;const p=project(x,y,z);if(p[2]<-.16)return;let alpha=.15+.70*clamp((p[2]+.16)/1.16);ctx.beginPath();ctx.fillStyle="rgba(166,223,255,"+alpha+")";ctx.arc(p[0],p[1],size*(.75+.6*clamp(p[2])),0,TAU);ctx.fill()});
   // A few brighter nodes indicate connections, not physical business locations.
   accents.forEach(([x,y,z],i)=>{const p=project(x,y,z);if(p[2]<.04)return;ctx.beginPath();ctx.fillStyle="rgba(172,230,255,.92)";ctx.shadowColor="#67cbff";ctx.shadowBlur=desktop.matches?15:0;ctx.arc(p[0],p[1],3.0,0,TAU);ctx.fill();ctx.shadowBlur=0;const pulse=7+Math.sin(angle*4+i)*2;ctx.beginPath();ctx.strokeStyle="rgba(109,213,255,.4)";ctx.lineWidth=1;ctx.arc(p[0],p[1],pulse,0,TAU);ctx.stroke()});
   ctx.save();ctx.translate(cx,cy);ctx.rotate(-.33);ctx.beginPath();ctx.ellipse(0,0,radius*1.46,radius*.42,0,0,TAU);ctx.strokeStyle="rgba(139,217,255,.3)";ctx.lineWidth=1;ctx.stroke();let v=angle*1.5;const ox=Math.cos(v)*radius*1.46,oy=Math.sin(v)*radius*.42;ctx.beginPath();ctx.fillStyle="#d1f2ff";ctx.shadowColor="#7bd7ff";ctx.shadowBlur=desktop.matches?15:0;ctx.arc(ox,oy,3.7,0,TAU);ctx.fill();ctx.restore();
   ctx.beginPath();ctx.arc(cx,cy,radius*1.1,0,TAU);ctx.strokeStyle="rgba(132,207,250,.19)";ctx.lineWidth=1;ctx.stroke();
 }
 function animate(t){raf=0;if(!visible||document.hidden||reduced.matches)return;if(!last||desktop.matches||t-last>=32){const delta=last?Math.min(t-last,66):16;last=t;angle+=delta*.000105;draw()}raf=requestAnimationFrame(animate)}
 function begin(){if(!raf&&!reduced.matches&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(animate)}}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener("resize",resize);
 resize();
 if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)begin();else stop()},{threshold:.05}).observe(q("#home"));
 document.addEventListener("visibilitychange",()=>document.hidden?stop():begin());
 reduced.addEventListener?.("change",()=>{if(reduced.matches){stop();draw()}else begin()});
 begin();
}

// Progressive reveal. Content remains visible when JavaScript is off or motion is reduced.
const reveals=qa(".reveal");
if("IntersectionObserver" in window&&!reduced.matches){
 const io=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add("is-revealed");io.unobserve(entry.target)}}},{threshold:.07,rootMargin:"0px 0px 35px 0px"});
 reveals.forEach(el=>io.observe(el));
}else reveals.forEach(el=>el.classList.add("is-revealed"));
reduced.addEventListener?.("change",()=>{if(reduced.matches)reveals.forEach(el=>el.classList.add("is-revealed"))});

// Scroll-linked cards on mobile and desktop; native vertical scroll, chapter arrows and swipe.
const journey=q("#legacy"),stage=q("#story-stage"),track=q("#story-track"),panels=qa(".story-panel"),tabs=qa(".chapter-tab"),progressBar=q("#reading-progress");
const prev=q("#story-prev"),next=q("#story-next"),count=q("#story-count"),hero=q("#home"),aboutImage=q(".about-image");
const suitable=window.matchMedia("(min-height: 560px)");
let enhanced=false,scheduled=false,activeScene=-1,gesture=null,swipeTime=0,layoutDirty=true,layout=null,lastP=-1,lastTrack="",lastProgress="";
const stopPoints=[.025,.49,.88];
function setMode(){
 enhanced=suitable.matches&&!reduced.matches;
 document.documentElement.classList.toggle("story-enhanced",enhanced);
 if(!enhanced){
  panels.forEach((el,i)=>{
   el.classList.toggle("is-active",i===0);el.classList.add("is-visible");
   el.style.opacity="";el.style.transform="";el.style.zIndex="";
   el.inert=false;el.removeAttribute("aria-hidden");
   const txt=q(".scene-content",el),photo=q(".scene-photo",el);
   txt.style.transform="";txt.style.opacity="";if(photo)photo.style.transform="";
  });
 }
 if(track)track.style.transform="";
 activeScene=-1;lastP=-1;lastTrack="";layoutDirty=true;
 // A responsive mode switch clears all per-card transforms before the next update.
 panels.forEach(el=>{el.style.transform="";el.style.opacity="";el.style.zIndex="";const txt=q(".scene-content",el),photo=q(".scene-photo",el);txt.style.transform="";txt.style.opacity="";if(photo)photo.style.transform=""});
 schedule();
}
function setSceneActive(index){
 if(index===activeScene)return;
 activeScene=index;
 panels.forEach((p,i)=>{
   // Preserve focus access in the visible scene, keep inactive links out of tab order.
   p.classList.toggle("is-active",i===index);p.inert=i!==index;p.setAttribute("aria-hidden",String(i!==index));
 });
 tabs.forEach((b,i)=>{b.classList.toggle("is-active",i===index);b.setAttribute("aria-pressed",String(i===index))});
 if(prev)prev.disabled=index===0;
 if(next)next.disabled=index===panels.length-1;
 if(count)count.textContent=String(index+1).padStart(2,"0")+" / "+String(panels.length).padStart(2,"0");
}
function renderStory(scroll){
 if(!enhanced||!layout)return;
 const p=clamp((scroll-layout.storyStart)/layout.travel);
 if(Math.abs(p-lastP)<.0005)return;
 lastP=p;
 const f1=smooth((p-.22)/.17),f2=smooth((p-.60)/.17);
 const position=f1+f2,active=Math.round(position);
 if(!desktop.matches&&track){
   // Select a whole card at each chapter boundary; CSS animates the single composite rail.
   // A stopped scroll always resolves to a readable card, never a half-visible transition.
   const transform="translate3d(calc("+(-active*100).toFixed(2)+"% - "+(active*12).toFixed(2)+"px),0,0)";
   if(transform!==lastTrack){track.style.transform=transform;lastTrack=transform}
 }else{
   panels.forEach((el,i)=>{
    const dist=i-position,abs=Math.abs(dist),opacity=clamp((1-abs)*1.95);
    el.classList.toggle("is-visible",opacity>.001);
    el.style.opacity=opacity.toFixed(3);
    el.style.zIndex=String(i+1);
    el.style.transform="translate3d("+(dist*43).toFixed(2)+"%,"+(abs*18).toFixed(1)+"px,0) scale("+(1-Math.min(abs,1)*.07).toFixed(3)+")";
    const txt=q(".scene-content",el);txt.style.opacity=clamp((opacity-.15)/.85).toFixed(3);txt.style.transform="translate3d("+(-dist*15).toFixed(1)+"px,"+(abs*15).toFixed(1)+"px,0)";
    const photo=q(".scene-photo",el);if(photo)photo.style.transform="scale("+(1.035+.065*p).toFixed(3)+") translate3d("+(-dist*13).toFixed(1)+"px,0,0)";
   });
 }
 setSceneActive(active);
 const chapterProgress=[clamp(p/.31),clamp((p-.31)/.37),clamp((p-.68)/.32)];
 tabs.forEach((tab,i)=>tab.style.setProperty("--chapter-progress",chapterProgress[i].toFixed(3)));
}
function goTo(index){
 if(!enhanced)return;
 index=clamp(index,0,panels.length-1);
 if(layoutDirty||!layout)measure();
 window.scrollTo({top:layout.storyStart+stopPoints[index]*layout.travel,behavior:"smooth"});
}
tabs.forEach((button,i)=>button.addEventListener("click",()=>goTo(i)));
prev?.addEventListener("click",()=>goTo(Math.max(0,activeScene-1)));
next?.addEventListener("click",()=>goTo(Math.min(panels.length-1,activeScene+1)));
stage.addEventListener("touchstart",e=>{
 if(!enhanced||e.touches.length!==1||e.target.closest(".story-controls"))return;
 const t=e.touches[0];gesture={x:t.clientX,y:t.clientY,time:performance.now()};
},{passive:true});
stage.addEventListener("touchcancel",()=>{gesture=null},{passive:true});
stage.addEventListener("touchend",e=>{
 if(!gesture)return;
 const t=e.changedTouches[0],dx=t.clientX-gesture.x,dy=t.clientY-gesture.y,elapsed=performance.now()-gesture.time;
 gesture=null;
 if(elapsed<900&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.35){
   swipeTime=performance.now();
   goTo(activeScene+(dx<0?1:-1));
 }
},{passive:true});
stage.addEventListener("click",e=>{
 if(swipeTime&&performance.now()-swipeTime<300){e.preventDefault();e.stopPropagation()}
},true);
const sections=qa("main>section[id]"),navLinks=qa(".nav a,.mobile-nav a");
let lastNav="";
function measure(){
 const scroll=window.scrollY||0,headerHeight=header.offsetHeight;
 const storyTop=journey.getBoundingClientRect().top+scroll;
 const hr=hero.getBoundingClientRect(),ar=aboutImage?.getBoundingClientRect();
 layout={headerHeight,storyStart:storyTop-headerHeight,travel:Math.max(1,journey.offsetHeight-stage.offsetHeight),
         total:Math.max(1,document.documentElement.scrollHeight-window.innerHeight),
         heroTop:hr.top+scroll,heroHeight:hr.height,
         aboutTop:ar?ar.top+scroll:0,aboutHeight:ar?.height||0,
         sectionTops:sections.map(sec=>({id:sec.id,top:sec.getBoundingClientRect().top+scroll}))};
 layoutDirty=false;
}
function update(){
 scheduled=false;
 if(layoutDirty||!layout)measure();
 const scroll=window.scrollY||0;
 const reading=clamp(scroll/layout.total).toFixed(4);
 if(reading!==lastProgress){progressBar.style.transform="scaleX("+reading+")";lastProgress=reading}
 renderStory(scroll);
 // Continuous parallax remains on desktop, while phones avoid the extra per-frame layers.
 if(!reduced.matches&&desktop.matches){
   const p=clamp((layout.headerHeight+scroll-layout.heroTop)/Math.max(1,layout.heroHeight));
   if(p<1||heroProgress<1){
    hero.style.setProperty("--hero-shift",(p*100).toFixed(1)+"px");
    hero.style.setProperty("--hero-copy-shift",(p*38).toFixed(1)+"px");
    hero.style.setProperty("--hero-copy-opacity",clamp(1-p*.82).toFixed(3));
    hero.style.setProperty("--hero-scale",(1+p*.09).toFixed(3));heroProgress=p;
   }
   if(aboutImage){const v=clamp((window.innerHeight+scroll-layout.aboutTop)/(window.innerHeight+layout.aboutHeight));if(v!==aboutProgress){aboutImage.style.setProperty("--image-scale",(1.04+.13*v).toFixed(3));aboutProgress=v}}
 }
 let current="";
 const threshold=scroll+layout.headerHeight+window.innerHeight*.24;
 for(const sec of layout.sectionTops){if(sec.top<=threshold)current=sec.id}
 if(current!==lastNav){lastNav=current;navLinks.forEach(link=>link.classList.toggle("active",link.hash==="#"+current))}
}
let heroProgress=-1,aboutProgress=-1;
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
function invalidate(){layoutDirty=true;lastP=-1;schedule()}
desktop.addEventListener?.("change",setMode);suitable.addEventListener?.("change",setMode);
reduced.addEventListener?.("change",setMode);
window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("resize",invalidate,{passive:true});
window.addEventListener("load",invalidate,{once:true});
if("ResizeObserver" in window){const observer=new ResizeObserver(invalidate);[header,stage,...sections].forEach(el=>observer.observe(el))}
setMode();

// Data-driven leadership profiles. No invented faces or employee details.
const data=window.AIG_LEADERSHIP||{directors:[],team:[]};
const placeholder='<div class="profile-placeholder"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="23" r="13"/><path d="M12 61v-4c0-13 11-22 24-22s24 9 24 22v4"/><path d="M12 61h48"/></svg><span>Photo to be added</span></div>';
function allowedPhoto(src){if(typeof src==="string"&&/^https:\/\/res\.cloudinary\.com\/[a-zA-Z0-9_-]+\/image\/upload\//.test(src))return true;return typeof src==="string"&&(/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(src)||/^(?:\.\/)?assets\/team\/[a-z0-9_./ -]+\.(?:png|jpe?g|webp)$/i.test(src))&&!src.includes("..")}
function createProfile(record){
 const item=document.createElement("article");item.className="profile";
 const photo=document.createElement("div");photo.className="profile-photo";const name=record.name||"Name to be added";
 if(allowedPhoto(record.photo)){const img=document.createElement("img");img.src=record.photo;img.alt=name;img.loading="lazy";img.addEventListener("error",()=>{photo.innerHTML=placeholder},{once:true});photo.append(img)}else photo.innerHTML=placeholder;
 const body=document.createElement("div");body.className="profile-body";
 const heading=document.createElement("h4");heading.textContent=name;
 const role=document.createElement("p");role.className="profile-role";role.textContent=record.role||"Designation to be added";
 const bio=document.createElement("p");bio.className="profile-bio";bio.textContent=record.bio||"";
 body.append(heading,role,bio);item.append(photo,body);return item;
}
const profileObserver="IntersectionObserver" in window&&!reduced.matches?new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("in-view");profileObserver.unobserve(entry.target)}})},{threshold:.12,rootMargin:"0px 0px 24px 0px"}):null;
function renderProfiles(id,list){
 const container=q("#"+id);
 Array.from(container.children).forEach(card=>profileObserver?.unobserve(card));container.replaceChildren();
 if(!(Array.isArray(list)&&list.length)){const p=document.createElement("p");p.className="profile-empty";p.textContent="Profiles will be added soon.";container.append(p);return}
 list.forEach((record,i)=>{
  const card=createProfile(record);container.append(card);
  if(profileObserver){card.classList.add("appearing");card.style.setProperty("--profile-delay",((i%3)*65)+"ms");profileObserver.observe(card)}
 });
}
reduced.addEventListener?.("change",()=>{if(reduced.matches)qa(".profile.appearing").forEach(card=>card.classList.add("in-view"))});
renderProfiles("directors",data.directors);renderProfiles("team-profiles",data.team);

// Navigation, local search and photography credits.
const menu=q("#mobile-menu"),toggle=q("#menu-toggle");
function closeMenu(){menu.hidden=true;toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open navigation")}
toggle.addEventListener("click",()=>{if(menu.hidden){menu.hidden=false;toggle.setAttribute("aria-expanded","true");toggle.setAttribute("aria-label","Close navigation")}else closeMenu()});
qa("a",menu).forEach(a=>a.addEventListener("click",closeMenu));window.addEventListener("resize",()=>{if(desktop.matches)closeMenu()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){closeMenu();toggle.focus()}});
const search=q("#search-dialog"),input=q("#search-input"),results=q("#search-results");
const index=[
 {name:"About AIG",id:"about",desc:"Advanced Innovative Global Technologies, company, history and technology"},
 {name:"Our Legacy",id:"legacy",desc:"AIG Technology, AIG Care, innovation and the company's journey"},
 {name:"AIG Technology",id:"aig-technology",desc:"IT hardware, laptop, desktop, repair and technical service"},
 {name:"AIG Care",id:"aig-care",desc:"Doorstep computer services, Ahmedabad, tracking, digital booking"},
 {name:"Our purpose",id:"innovation",desc:"Vision, mission, values, technology, innovation"},
 {name:"Board of Directors",id:"leadership",desc:"Leadership "+(data.directors||[]).map(x=>x.name+" "+x.role).join(" ")},
 {name:"Our Team",id:"team",desc:"Technology, operations and team "+(data.team||[]).map(x=>x.name+" "+x.role).join(" ")},
 {name:"Careers",id:"careers",desc:"People, collaboration and opportunities"},
 {name:"Contact us",id:"contact",desc:"Corporate and AIG Care business enquiries"}
];
window.AIGRenderPeople=function(people){
 data.directors=people.filter(p=>p.type==="director");
 data.team=people.filter(p=>p.type==="employee");
 const interns=people.filter(p=>p.type==="intern");const internBlock=q("#interns");if(internBlock){internBlock.hidden=!interns.length;renderProfiles("intern-profiles",interns)}
 renderProfiles("directors",data.directors);renderProfiles("team-profiles",data.team);
 const a=index.find(x=>x.id==="leadership"),b=index.find(x=>x.id==="team");
 if(a)a.desc="Leadership "+data.directors.map(x=>x.name+" "+x.role).join(" ");
 if(b)b.desc="Technology, operations and team "+data.team.map(x=>x.name+" "+x.role).join(" ");
 invalidate();
};
function updateSearch(){
 const words=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);results.replaceChildren();
 const matches=index.filter(item=>words.every(t=>(item.name+" "+item.desc).toLowerCase().includes(t)));
 if(!matches.length){const p=document.createElement("p");p.textContent="No matching pages. Try a broader search.";results.append(p);return}
 matches.forEach(item=>{const link=document.createElement("a");link.className="search-result";link.href="#"+item.id;const title=document.createElement("strong"),desc=document.createElement("small");title.textContent=item.name;desc.textContent=item.desc;link.append(title,desc);link.addEventListener("click",()=>search.close());results.append(link)})
}
q("#search-open").addEventListener("click",()=>{closeMenu();input.value="";updateSearch();search.showModal();input.focus()});
q("#search-close").addEventListener("click",()=>search.close());input.addEventListener("input",updateSearch);search.addEventListener("click",e=>{if(e.target===search)search.close()});
const credits=q("#credits-dialog");q("#credits-open").addEventListener("click",()=>credits.showModal());q("#credits-close").addEventListener("click",()=>credits.close());credits.addEventListener("click",e=>{if(e.target===credits)credits.close()});
q("#year").textContent=new Date().getFullYear();
})();

(()=>{
 const header=document.querySelector('#header'),nav=header.querySelector('.nav'),panel=header.querySelector('.mobile-nav'),toggle=header.querySelector('#menu-toggle');
 const marker=document.createElement('span');
 marker.className='nav-marker';marker.setAttribute('aria-hidden','true');nav.prepend(marker);
 function move(a){
   marker.style.opacity=a?'1':'0';
   if(a){marker.style.width=a.offsetWidth+'px';marker.style.transform='translateX('+a.offsetLeft+'px)'}
 }
 const reset=()=>move(nav.querySelector('a:hover,a:focus-visible')||nav.querySelector('.active'));
 nav.querySelectorAll('a').forEach(a=>{a.onpointerenter=a.onfocus=()=>move(a)});
 nav.addEventListener('pointerleave',reset);nav.addEventListener('focusout',()=>requestAnimationFrame(reset));
 new MutationObserver(()=>{header.querySelectorAll('nav a').forEach(a=>a.classList.contains('active')?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));reset()}).observe(header,{attributes:true,subtree:true,attributeFilter:['class']});
 panel.querySelectorAll('a').forEach((a,i)=>a.style.setProperty('--order',i));
 function dismiss(e){if(!panel.hidden&&!panel.contains(e.target)&&!toggle.contains(e.target))toggle.click()}
 document.addEventListener('click',dismiss);document.addEventListener('focusin',dismiss);
 const elevate=()=>header.classList.toggle('raised',scrollY>12);
 elevate();addEventListener('scroll',elevate,{passive:true});addEventListener('resize',reset);reset();
})();
