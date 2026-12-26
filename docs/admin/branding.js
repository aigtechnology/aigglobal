import {defaults,positions,bands,bounds,layout} from "../verify/partner-layout.mjs";
import {renderPartners} from "../verify/partners.js";
import {draw} from "../verify/qr.js";
import {message} from "../assets/firebase-client.js";

export async function editor({content,templates,assets,action,uploadDialog,alert,refresh,active}){
 const html=await fetch("../verify/").then(r=>r.text());
 if(!active())return;
 const ui=document.createElement("section");
 ui.className="brand-studio";
 ui.innerHTML=`
 <div class="brand-bar">
  <label class="field">Saved template<select id="templates"><option value="">New template</option></select></label>
  <label class="field">Template name<input id="templateName" maxlength="72" placeholder="Name this layout"></label>
  <button class="btn secondary small" id="duplicate">Save as new</button>
 </div>
 <div class="brand-grid">
  <div class="brand-controls">
   <label class="field">Logo library<select id="assets"></select></label>
   <div class="brand-buttons"><button id="add" class="btn small">Add logo</button><button id="upload" class="btn secondary small">Upload logo</button></div>
   <div id="logos"></div>
   <fieldset id="placement" disabled>
    <label class="field">Association label<input maxlength="32" id="label" placeholder="Approved wording (optional)"></label>
    <label class="field">Placement<select id="position"></select></label>
    <label>Logo size <output id="sizeValue"></output><input type="range" step="0.1" id="size" min="2" max="6.5"></label>
    <label>Horizontal offset <output id="dxValue"></output><input type="range" step="0.05" id="dx"></label>
    <label>Vertical offset <output id="dyValue"></output><input type="range" step="0.05" id="dy"></label>
    <button class="btn secondary small" id="reset">Reset to top center</button>
   </fieldset>
  </div>
  <div class="brand-view">
   <div class="brand-heading"><strong>Live preview</strong><span> A4 landscape</span></div>
   <div id="canvas"></div>
   <p id="feedback" role="status"></p>
   <p class="muted">Drag logos within the shaded areas. Offsets and sizes are percentages of page width. The QR and signature areas are reserved.</p>
   <label class="check"><input id="permission" type="checkbox"> I confirm permission to use each logo and the accuracy of the association wording.</label>
   <button class="btn" id="save">Save template</button>
  </div>
 </div>`;
 content.append(ui);
 const $=id=>ui.querySelector("#"+id);
 for(const t of templates)$("templates").add(new Option(t.name+" · v"+t.revision,t.id));
 for(const pos of positions)$("position").add(new Option(pos.replace("-"," ").replace(/^./,s=>s.toUpperCase()),pos));
 const images=new Map();
 function register(a){images.set(a.id,a);$("assets").add(new Option(a.name,a.id));$("assets").value=a.id}
 assets.filter(a=>a.resourceType==="image"&&a.status!=="deleting").reverse().forEach(register);
 const root=$("canvas").attachShadow({mode:"open"});
 const cert=new DOMParser().parseFromString(html,"text/html").querySelector("#certificate");
 if(!cert)throw Error("The certificate preview could not load.");
 cert.hidden=false;
 const css=document.createElement("link");css.rel="stylesheet";css.href="../verify/certificate.css";
 const style=document.createElement("style");
 style.textContent=`
 #certificate{margin:0}.partner-mark{cursor:grab;touch-action:none;user-select:none;z-index:2}
 .partner-mark.selected{outline:2px dashed #0767d1;outline-offset:1px}
 .guide{position:absolute;pointer-events:none;left:3cqw;width:94cqw;height:9cqw;background:#1976d20b;outline:1px dashed #3972ab66}
 .sign .reserved{height:7.5cqw;display:grid;place-items:center;color:#789;font-size:1.35cqw}
 .partner-bottom .reserved{height:4.7cqw}
 .award:after{content:"PREVIEW";font:bold 13cqw Arial;transform:rotate(-25deg);color:#163d6510;inset:36% 0 auto;text-align:center;background:none;width:auto}
 `;
 const ready=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject});
 root.append(css,style,cert);
 const award=root.querySelector(".award");
 for(const [id,text] of Object.entries({"credential-id":"AIG/INT/YYYY/000001","issue-date":"Issue date",recipient:"Recipient name",program:"Internship programme",duration:"Internship dates"}))root.getElementById(id).textContent=text;
 const reserve=document.createElement("div");reserve.className="reserved";reserve.textContent="Signature";
 root.getElementById("signature").replaceWith(reserve);
 await Promise.all([ready,draw(root.getElementById("qr"),"https://aigglobal.in/verify/")]);
 let items=[],selected=-1,drag=null,current=null,busy=false;
 const chosen=()=>items[selected];
 const note=(text="",bad=false)=>{$("feedback").textContent=text;$("feedback").className=bad?"error":""};
 function validate(rows){
  return layout(rows).map(item=>({...item,url:images.get(item.assetId)?.url}));
 }
 function preview(){
  const rows=validate(items).filter(x=>x.enabled);
  award.querySelectorAll(".guide").forEach(n=>n.remove());
  const marks=renderPartners(award,rows);
  if(chosen()?.enabled){
   for(const [a] of Object.values(bands)){
    const g=document.createElement("div");g.className="guide";g.style.top=a+"cqw";award.prepend(g);
   }
  }
  marks.forEach((el,i)=>{
   const ix=items.findIndex(x=>x.assetId===rows[i].assetId);
   el.classList.toggle("selected",ix===selected);
   el.onpointerdown=e=>{
    if(busy)return;e.preventDefault();selected=ix;
    const rect=award.getBoundingClientRect(),r=el.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2,rect};
    award.setPointerCapture(e.pointerId);controls();preview();
   };
  });
 }
 function controls(){
  const p=chosen();
  $("placement").disabled=!p;
  $("duplicate").disabled=!current;
  $("add").disabled=!images.size||items.length>=6;
  $("upload").disabled=items.length>=6;
  $("save").disabled=busy||!items.length;
  $("logos").replaceChildren();
  items.forEach((item,i)=>{
   const row=document.createElement("div");row.className="logo-choice"+(i===selected?" current":"");
   const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=item.enabled;toggle.setAttribute("aria-label","Enable "+images.get(item.assetId).name);
   toggle.onchange=()=>{selected=i;update({enabled:toggle.checked});controls();preview()};
   const btn=document.createElement("button");btn.textContent=images.get(item.assetId).name;btn.onclick=()=>{selected=i;controls();preview()};
   const remove=document.createElement("button");remove.textContent="×";remove.setAttribute("aria-label","Remove from template");
   remove.onclick=()=>{items.splice(i,1);selected=Math.min(i,items.length-1);changed();controls();preview()};
   row.append(toggle,btn,remove);$("logos").append(row);
  });
  if(!p)return;
  $("label").value=p.label;
  sliders();
 }
 function sliders(){
  const p=chosen(),b=bounds(p);
  $("position").value=p.position;
  for(const [key,min,max] of [["size",2,6.5],["dx",b.minX,b.maxX],["dy",b.minY,b.maxY]]){
   $(key).min=min.toFixed(2);$(key).max=max.toFixed(2);$(key).value=p[key];
   $(key+"Value").textContent=Number(p[key].toFixed(2))+"%";
  }
 }
 function changed(){$("permission").checked=false;note()}
 function update(patch){
  const p={...chosen(),...patch};
  const b=bounds(p);
  const limit=(v,min,max)=>Math.round(Math.max(min,Math.min(v,max))*100)/100;
  p.dx=limit(p.dx,b.minX,b.maxX);p.dy=limit(p.dy,b.minY,b.maxY);
  const draft=items.slice();draft[selected]=p;
  try{validate(draft);items=draft;changed();preview()}
  catch(e){note(e.message,true)}
  sliders();
 }
 award.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {rect,x,y}=drag;
  const px=(e.clientX-x-rect.left)*100/rect.width,py=(e.clientY-y-rect.top)*100/rect.width;
  const row=py<34?"top":"bottom",col=px<33?"left":px>67?"right":"center";
  const position=row+"-"+col,b=bounds({...chosen(),position});
  update({position,dx:px-b.x,dy:py-b.y});
 };
 award.onlostpointercapture=()=>{drag=null};
 $("label").oninput=()=>update({label:$("label").value});
 $("position").onchange=()=>update({position:$("position").value,dx:0,dy:0});
 for(const k of ["size","dx","dy"])$(k).oninput=()=>update({[k]:Number($(k).value)});
 $("reset").onclick=()=>update(defaults);
 function add(){
  const id=$("assets").value;
  if(items.some(p=>p.assetId===id))return note("That logo is already in the template.",true);
  const p={...defaults,assetId:id,enabled:true,label:""};
  try{validate([...items,p])}catch{p.enabled=false}
  items.push(p);selected=items.length-1;changed();controls();preview();
  if(!p.enabled)note("Top center is occupied. Choose a free position and enable this logo.");
 }
 $("add").onclick=add;
 $("upload").onclick=()=>{
  if(confirm("Do you have permission to upload and use this partner logo?"))uploadDialog(a=>{if(active()){register(a);add()}});
 };
 $("templates").onchange=()=>{
  current=templates.find(t=>t.id===$("templates").value);
  items=(current?.items||[]).map(({assetId,enabled,label,position,size,dx,dy})=>({assetId,enabled,label,position,size,dx,dy}));
  selected=items.length?0:-1;$("templateName").value=current?.name||"";changed();controls();preview();
 };
 $("duplicate").onclick=()=>{current=null;$("templates").value="";$("templateName").value="";changed();controls();$("templateName").focus()};
 $("save").onclick=async()=>{
  const name=$("templateName").value.trim();
  if(!name)return note("Enter a template name.",true);
  if(!$("permission").checked)return note("Confirm permission and wording before saving.",true);
  busy=true;ui.inert=true;
  try{
   await action("saveCertificateTemplate",{name,items,authorized:true,id:current?.id||"",revision:current?.revision});
   if(active()){alert("Branding template saved. Select it when issuing a certificate.","success");refresh()}
  }catch(e){note(message(e),true)}
  finally{busy=false;ui.inert=false}
 };
 controls();preview();
}