import {configured,connect,cloudMediaUrl,imageUrl} from "./firebase-client.js";
const $=s=>document.querySelector(s);
const slots={
 hero:$("#home"),about:$(".about-image .image-frame"),
 legacyTechnology:$(".story-hardware .scene-photo"),legacyCare:$(".story-care .scene-photo"),legacyFuture:$(".story-future"),
 businessTechnology:$("#aig-technology .business-brand"),businessCare:$("#aig-care .business-brand")
};
const logos={corporateLogo:"aig-corporate-logo.webp",technologyLogo:"aig-technology-logo.webp",careLogo:"aig-care-logo.webp"};
const logoEls=Object.fromEntries(Object.entries(logos).map(([key,value])=>[key,Array.from(document.querySelectorAll('img[src$="'+value+'"]')).map(el=>({el,src:el.getAttribute("src")}))]));
const copyNodes={techBusiness:$("#aig-technology .business-copy h3+p"),careBusiness:$("#aig-care .business-copy h3+p"),techLegacy:$(".story-hardware .scene-content p:last-of-type"),careLegacy:$(".story-care .scene-content p:last-of-type"),heroLine1:$("#hero-title .hero-line:nth-child(1)>span"),heroLine2:$("#hero-title .hero-line:nth-child(2)>span"),heroSummary:$(".hero-summary"),aboutLead:$(".about-copy .lead"),careersIntro:$(".careers-grid p:not(.eyebrow)")};
const originals=Object.fromEntries(Object.entries(copyNodes).filter(([,n])=>n).map(([k,n])=>[k,n.textContent]));
const mediaState=new Map();
const observer="IntersectionObserver" in window?new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{if(isIntersecting&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!navigator.connection?.saveData)target.play().catch(()=>{});else target.pause()}),{rootMargin:"30px"}):null;
function removeMedia(slot,el){const prev=mediaState.get(slot);if(prev){if(prev.node.tagName==="VIDEO"){observer?.unobserve(prev.node);prev.node.pause()}prev.node.remove();el.classList.remove("cms-media-active");mediaState.delete(slot)}}
function setMedia(slot,value){
 const el=slots[slot];if(!el)return;
 const type=value?.resourceType,url=cloudMediaUrl(value?.url,type);
 if(!url||!["video","image"].includes(type)){removeMedia(slot,el);return}
 if(mediaState.get(slot)?.url===url)return;
 removeMedia(slot,el);
 const node=document.createElement(type==="image"?"img":"video");node.className="cms-media";node.setAttribute("aria-hidden","true");
 if(type==="image"){node.src=imageUrl(url,slot==="hero"?1800:1200);node.alt="";node.loading=slot==="hero"?"eager":"lazy"}
 else{node.src=url.replace("/video/upload/","/video/upload/f_auto,q_auto,w_1280,c_limit/");node.muted=true;node.loop=true;node.playsInline=true;node.preload="none";observer?.observe(node)}
 node.addEventListener("error",()=>removeMedia(slot,el),{once:true});
 el.prepend(node);el.classList.add("cms-media-active");mediaState.set(slot,{node,url});
}
function renderContent(data){
 for(const [k,n] of Object.entries(copyNodes))if(n)n.textContent=data.copy?.[k]||originals[k];
 for(const k of Object.keys(slots))setMedia(k,data.media?.[k]);
 for(const [k,items] of Object.entries(logoEls)){const url=imageUrl(data.media?.[k]?.url,1000);for(const {el,src} of items)el.src=url||src}
 if(data.contacts&&window.AIGContactUI){try{window.AIGContactUI.render($("#contact .contact-panels"),data.contacts)}catch{}}
}
if(configured())connect().then(({get})=>{
 get("public/people").then(rows=>{window.AIGRenderPeople?.(rows.sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name)).map(p=>({...p,photo:imageUrl(p.photo,640)})))}).catch(()=>console.warn("Using local team profiles"));
 get("public/site").then(renderContent).catch(()=>console.warn("Using original site content"));
});
