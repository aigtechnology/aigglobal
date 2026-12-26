import {connect,configured,message,imageUrl,cloudMediaUrl} from "../assets/firebase-client.js";
const $=s=>document.querySelector(s),content=$("#content"),dialog=$("#dialog"),dialogBody=$("#dialog-content"),dialogStatus=$("#dialog-status");
let api=null,tab="overview",revision=0,authorized=false;
const make=(tag,text="",cls="")=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
const btn=(text,handle,cls="secondary small")=>{const b=make("button",text,"btn "+cls);b.type="button";b.onclick=handle;return b};
const row=(...els)=>{const box=make("div","","row");box.append(...els);return box};
const chip=s=>make("span",s,"chip "+String(s||"").replace(/[^a-z-]/g,""));
const alert=(text,kind="",target=$("#notice"))=>{target.textContent=text;target.className="status "+kind};
const logError=e=>alert(message(e),"error");
const labels={branding:'Certificate branding',auditLogs:"Audit logs",overview:"Overview",people:"Employees & interns",applications:"Internship applications",openings:"Internship openings",certificates:"Certificates",media:"Media library",website:"Website content"};
const SLOTS={hero:"Homepage hero",about:"About us photograph",legacyTechnology:"Legacy · AIG Technology",legacyCare:"Legacy · AIG Care",legacyFuture:"Legacy · future",businessTechnology:"Business banner · Technology",businessCare:"Business banner · Care",corporateLogo:"Corporate logo",technologyLogo:"Technology logo",careLogo:"Care logo"};
const COPY={techBusiness:"AIG Technology description",careBusiness:"AIG Care description",techLegacy:"Technology legacy",careLegacy:"Care legacy",heroLine1:"Hero title · first line",heroLine2:"Hero title · second line",heroSummary:"Hero introduction",aboutLead:"About lead",careersIntro:"Careers introduction"};
async function list(name){
 const result=await api.get("admin/"+name);
 const rows=result.rows;
 let next=result.next;
 rows.more=async()=>{
  if(!next)return false;
  const page=await api.get("admin/"+name+"?after="+encodeURIComponent(next));
  rows.push(...page.rows);next=page.next;return !!next;
 };
 rows.hasMore=()=>!!next;
 if(["mediaAssets","interns","certificateTemplates"].includes(name))while(next)await rows.more();
 return rows;
}
const settings=()=>api.get("admin/settings");
const action=(name,data)=>api.call("adminAction",{action:name,data});
function link(text,url){const a=make("a",text,"btn secondary small");a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function verifyLink(code){return new URL("../verify/#code="+encodeURIComponent(code),location.href).href}
async function copy(text){try{await navigator.clipboard.writeText(text);alert("Copied.","success")}catch{window.prompt("Copy this link:",text)}}
function open(title){$("#dialog-title").textContent=title;dialogBody.replaceChildren();alert("","",dialogStatus);if(!dialog.open)dialog.showModal()}
$("#close-dialog").onclick=()=>{if(!dialog.querySelector("button[data-busy='true']"))dialog.close()};
dialog.addEventListener("cancel",e=>{if(dialog.querySelector("button[data-busy='true']"))e.preventDefault()});
function field(spec,value=""){
 const [name,label,type="text",opts]=spec;
 if(type==="checkbox"){const box=make("label","","check"),input=make("input");input.type="checkbox";input.name=name;input.checked=value===true;box.append(input,make("span",label));return box}
 const box=make("label","","field"+(type==="textarea"||type==="select-wide"?" wide":""));box.append(make("span",label));
 let el;if(type==="textarea"){el=make("textarea");el.maxLength=3500}
 else if(type.startsWith("select")){el=make("select");for(const [v,n] of opts||[])el.append(new Option(n,v))}
 else{el=make("input");el.type=type;el.maxLength=254;if(type==="number"){el.min="0";el.max="9999"}}
 el.name=name;el.value=value??"";if(label.endsWith(" *"))el.required=true;box.append(el);return box;
}
function values(form){const data=Object.fromEntries(new FormData(form));for(const input of form.querySelectorAll('input[type="checkbox"]'))data[input.name]=input.checked;return data}
function edit(title,specs,item,save,label="Save"){
 open(title);const form=make("form","","form-grid");for(const s of specs)form.append(field(s,item?.[s[0]]));const buttons=make("div","","dialog-actions wide");const cancel=btn("Cancel",()=>dialog.close(),"secondary");const submit=make("button",label,"btn");submit.type="submit";buttons.append(cancel,submit);form.append(buttons);dialogBody.append(form);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;submit.dataset.busy="true";cancel.disabled=true;alert("Saving…","",dialogStatus);try{await save(values(form));dialog.close();alert("Saved successfully.","success");refresh()}catch(e){alert(message(e),"error",dialogStatus)}finally{submit.disabled=false;delete submit.dataset.busy;cancel.disabled=false}};
 return form;
}
function details(title,pairs,controls=[]){open(title);const dl=make("dl","","detail-list");for(const [k,v] of pairs){dl.append(make("dt",k),make("dd",String(v??"—")||"—"))}dialogBody.append(dl);if(controls.length){const box=row(...controls);box.style.marginTop="20px";dialogBody.append(box)}}
async function confirmAction(question,name,data,success="Updated."){
 if(!confirm(question))return;try{await action(name,data);alert(success,"success");refresh()}catch(e){logError(e)}
}
function table(rows,headers,build,searchText,addControl){
 const toolbar=make("div","","toolbar"),search=make("input","","search");search.type="search";search.placeholder="Search records…";search.setAttribute("aria-label","Search records");toolbar.append(search);if(addControl)toolbar.append(addControl);content.append(toolbar);
 const wrap=make("div","","table-wrap"),t=make("table"),head=make("thead"),tr=make("tr");for(const h of headers)tr.append(make("th",h));head.append(tr);const body=make("tbody");t.append(head,body);wrap.append(t);content.append(wrap);
 const draw=()=>{const term=search.value.toLowerCase().trim();const filtered=rows.filter(r=>!term||searchText(r).toLowerCase().includes(term));body.replaceChildren();for(const r of filtered){const tr=make("tr");for(const value of build(r)){const td=make("td");if(value instanceof Node)td.append(value);else td.textContent=String(value??"—");tr.append(td)}body.append(tr)}if(!filtered.length){const tr=make("tr"),td=make("td","No matching records.");td.colSpan=headers.length;tr.append(td);body.append(tr)}};search.oninput=draw;draw();if(rows.hasMore?.()){const more=btn("Load more",async()=>{more.disabled=true;try{if(!await rows.more())more.remove();draw()}catch(e){logError(e)}finally{more.disabled=false}});content.append(more)}
}
function mediaOptions(assets,onlyImage=false){return [["","No media / use default"],...assets.filter(a=>a.status!=="deleting"&&(!onlyImage||a.resourceType==="image")).map(a=>[a.id,a.name+" ("+a.resourceType+")"])]}
async function personEditor(p,assets){
 const specs=[["name","Full name *"],["type","Record type *","select",[["employee","Employee"],["director","Director"],["intern","Intern"]]],["role","Designation / role *"],["department","Department"],["email","Private email","email"],["phone","Private phone","tel"],["startDate","Start date","date"],["endDate","End date","date"],["order","Public display order","number"],["photoAssetId","Profile photo","select",mediaOptions(assets,true)],["bio","Public biography","textarea"],["publicProfile","Publish name, role, bio and selected photo on the public site (confirm permission).","checkbox"]];
 edit(p?"Edit person":"Add employee / intern",specs,p||{type:"employee",order:0,publicProfile:false},d=>action("savePerson",{...d,id:p?.id||""}));
}
async function peoplePage(token){
 const [people,assets]=await Promise.all([list("people"),list("mediaAssets")]);if(token!==revision)return;
 table(people,["Name / role","Type","Department","Public profile","Status","Actions"],r=>[r.name+" · "+r.role,r.type,r.department||"—",r.publicProfile&&r.status==="active"?"Published":"Private",chip(r.status),row(btn("Edit",()=>personEditor(r,assets)),btn(r.status==="archived"?"Restore":"Archive",()=>confirmAction(r.status==="archived"?"Restore this person?":"Archive this record and remove its public profile?","archivePerson",{id:r.id,restore:r.status==="archived"}),r.status==="archived"?"secondary small":"danger small"),...(r.status==="archived"?[btn("Delete",()=>confirmAction("Permanently delete this archived HR record? Issued certificates remain independently verifiable unless revoked.","deletePerson",{id:r.id},"Archived record deleted."),"danger small")]:[]))],r=>[r.name,r.role,r.type,r.department,r.email,r.status].join(" "),btn("+ Add person",()=>personEditor(null,assets),""));
}
async function appsPage(token){
 const items=await list("applications");if(token!==revision)return;
 const show=r=>details("Application · "+r.name,[["Reference",r.id],["Opening",r.openingTitle],["Name",r.name],["Email",r.email],["Phone",r.phone],["College",r.college],["Course",r.course],["Availability",r.availability],["Skills",r.skills],["Message",r.message],["Status",r.status]],[
  ...(r.status!=="accepted"?[btn("Mark reviewing",async()=>{dialog.close();await confirmAction("Mark application under review?","applicationStatus",{id:r.id,status:"reviewing"})}),btn("Reject",async()=>{dialog.close();await confirmAction("Reject this application?","applicationStatus",{id:r.id,status:"rejected"})},"danger small"),btn("Accept as intern",()=>edit("Create internship record",[["role","Intern designation *"],["department","Department"],["startDate","Start date","date"],["endDate","End date","date"]],{role:r.openingTitle==="General internship"?"Intern":r.openingTitle},d=>action("acceptApplication",{id:r.id,...d}),"Accept & create"),"")]:[]),
  btn("Delete application",async()=>{dialog.close();await confirmAction("Permanently delete this application? An accepted intern record, if present, will remain.","deleteApplication",{id:r.id},"Application deleted.")},"danger small")
 ]);
 table(items,["Applicant","Opportunity","Education","Status","Actions"],r=>[r.name+" · "+r.email,r.openingTitle,r.college+" · "+r.course,chip(r.status),btn("Review",()=>show(r))],r=>[r.name,r.email,r.college,r.course,r.status,r.openingTitle].join(" "));
}
function openingEditor(p){edit(p?"Edit opening":"New internship opening",[["title","Title *"],["department","Department"],["location","Location"],["duration","Duration"],["description","Description *","textarea"],["active","Publish opening (allow applications)","checkbox"]],p||{active:true},d=>action("saveOpening",{...d,id:p?.id||""}))}
async function openingsPage(token){const items=await list("openings");if(token!==revision)return;table(items,["Internship","Department","Location","Duration","Status","Actions"],r=>[r.title,r.department||"—",r.location||"—",r.duration||"—",chip(r.active?"active":"closed"),row(btn("Edit",()=>openingEditor(r)),btn(r.active?"Close":"Reopen",()=>confirmAction(r.active?"Close this opening?":"Reopen this opening?","saveOpening",{...r,active:!r.active})) )],r=>[r.title,r.department,r.location,r.duration].join(" "),btn("+ New opening",()=>openingEditor(null),""))}
async function certPage(token){
 const [certs,people,templates]=await Promise.all([list("certificates"),list("interns"),list("certificateTemplates")]);if(token!==revision)return;const interns=people;
 const issue=()=>{if(!interns.length){alert("Add an intern record first.","error");return}const f=edit("Issue internship certificate",[["personId","Intern *","select-wide",[["","Select intern"],...interns.map(p=>[p.id,p.name+" · "+p.role])]],["program","Programme / designation *"],["startDate","Start date *","date"],["endDate","Completion date *","date"],["templateId","Partner branding","select-wide",[["","Standard certificate (no partners)"],...templates.filter(t=>t.items.some(i=>i.enabled)).map(t=>[t.id,t.name+" ? v"+t.revision])]],["publicConsent","Confirm completion and consent to public code-based verification.","checkbox"]],{},async d=>{const selected=templates.find(t=>t.id===d.templateId);const r=await action("issueCertificate",{...d,templateRevision:selected?.revision});await copy(verifyLink(r.code));alert("Issued "+r.serialNumber,"success")},"Issue certificate");f.elements.personId.onchange=()=>{const p=interns.find(x=>x.id===f.elements.personId.value);if(p){f.elements.program.value=p.role||"";f.elements.startDate.value=p.startDate||"";f.elements.endDate.value=p.endDate||""}}};
 table(certs,["Holder","Programme","Dates","Status","Certificate number / actions"],r=>[r.name,r.program,r.startDate+" – "+r.endDate,chip(r.status),row(link("View",verifyLink(r.id)),btn("Copy link",()=>copy(verifyLink(r.id))),...(r.status==="valid"?[btn("Revoke",()=>confirmAction("Revoke this certificate permanently?","revokeCertificate",{code:r.id},"Certificate revoked."),"danger small")]:[]),make("span",r.serialNumber||"Legacy","credential-id"))],r=>[r.serialNumber,r.name,r.program,r.status].join(" "),btn("+ Issue certificate",issue,""));
}
function xhrUpload(url,body,onProgress){
 return new Promise((resolve,reject)=>{const x=new XMLHttpRequest();x.open("POST",url);x.timeout=180000;x.upload.onprogress=e=>{if(e.lengthComputable)onProgress(Math.round(e.loaded/e.total*100))};x.onload=()=>{if(x.status>=200&&x.status<300)resolve();else reject(Error("Cloudinary refused the upload. Check the signed preset, file format and size."))};x.onerror=()=>reject(Error("Upload connection interrupted."));x.ontimeout=()=>reject(Error("Upload timed out."));x.send(body)});
}
function uploadDialog(onImage){const imageOnly=typeof onImage==="function";open(imageOnly?"Upload authorized partner logo":"Upload website media");const form=make("form","","form-grid");const file=make("input");file.type="file";file.accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime";if(imageOnly)file.accept="image/jpeg,image/png,image/webp,image/avif";file.required=true;const label=make("label","","field wide");label.append(make("span","Image or video (image ≤10 MB; video ≤80 MB)"),file);const submit=make("button","Upload","btn");submit.type="submit";form.append(label,submit);dialogBody.append(form);let uploaded=null;
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;submit.dataset.busy="true";try{const f=file.files[0],resourceType=f.type.startsWith("video/")?"video":"image";if(imageOnly&&resourceType!=="image")throw Error("Select a logo image.");if(!uploaded){if(f.size>(resourceType==="image"?10:80)*1024*1024)throw Error("File is too large.");alert("Preparing secure upload…","",dialogStatus);const s=await api.call("createMediaUpload",{resourceType,size:f.size});const fd=new FormData();fd.append("file",f);fd.append("api_key",s.apiKey);fd.append("signature",s.signature);for(const [k,v] of Object.entries(s.params))fd.append(k,String(v));await xhrUpload("https://api.cloudinary.com/v1_1/"+encodeURIComponent(s.cloudName)+"/"+s.resourceType+"/upload",fd,p=>alert("Uploading… "+p+"%","",dialogStatus));uploaded={sessionId:s.sessionId,name:f.name};file.disabled=true;submit.textContent="Retry confirmation"}
 alert("Confirming uploaded asset…","",dialogStatus);const result=await api.call("finalizeMediaUpload",uploaded);dialog.close();if(imageOnly){onImage({...result,name:uploaded.name});return}alert("Media uploaded and ready to publish.","success");refresh()
 }catch(e){alert(message(e),"error",dialogStatus)}finally{submit.disabled=false;delete submit.dataset.busy}};
}
async function mediaPage(token){
 const [assets,site]=await Promise.all([list("mediaAssets"),settings()]);if(token!==revision)return;
 content.append(row(btn("+ Upload photo or video",uploadDialog,"")));const subtitle=make("h2","Website media slots");subtitle.style.marginTop="27px";content.append(subtitle,make("p","Select an uploaded asset to replace a website image, video or logo. Clear a slot to restore the original design.","muted"));
 const slots=make("div","","media-slots");for(const [key,label] of Object.entries(SLOTS)){const box=make("div","","slot"),l=make("label",label),sel=make("select");sel.setAttribute("aria-label",label);for(const [v,n] of mediaOptions(assets,key.endsWith("Logo")))sel.append(new Option(n,v));sel.value=site.media?.[key]?.assetId||"";const save=btn("Save slot",async()=>{save.disabled=true;try{await action("setMedia",{slot:key,assetId:sel.value});alert(label+" updated.","success")}catch(e){logError(e)}finally{save.disabled=false}});box.append(l,sel,save);slots.append(box)}content.append(slots,make("h2","Uploaded media"));
 const grid=make("div","","media-grid");for(const a of assets){const box=make("article","","media-card");if(a.resourceType==="image"){const img=make("img");img.src=imageUrl(a.url,320);img.alt=a.name;img.loading="lazy";box.append(img)}else box.append(make("div","▶ Video","media-preview"));const meta=make("div","","media-meta");meta.append(make("strong",a.name),make("p",a.resourceType+" · "+Math.round((a.bytes||0)/1024)+" KB","muted"));const safe=cloudMediaUrl(a.url,a.resourceType);if(safe)meta.append(link("Open media",safe));meta.append(document.createTextNode(" "),btn(a.status==="deleting"?"Retry deletion":"Delete unused",async()=>{if(!confirm("Permanently delete this unused Cloudinary asset? Clear all website slots and profile references first."))return;try{await api.call("deleteMediaAsset",{id:a.id});alert("Media deleted.","success");refresh()}catch(e){logError(e)}},"danger small"));box.append(meta);grid.append(box)}if(!assets.length)grid.append(make("p","No uploads yet.","muted"));content.append(grid);
}
async function websitePage(token){const site=await settings();if(token!==revision)return;
 const form=make("form","","card form-grid");for(const [k,label] of Object.entries(COPY))form.append(field([k,label,k.endsWith("Intro")||k.endsWith("Summary")||k==="aboutLead"?"textarea":"text"],site.copy?.[k]||""));
 for(const group of ["corporate","care"]){const h=make("h2",group==="corporate"?"Corporate contacts":"AIG Care contacts","wide");h.style.margin="18px 0 0";form.append(h);for(const k of ["title","note","email","phone","address","website"]){const defaultTitle=group==="corporate"?"Corporate enquiries":"AIG Care enquiries";form.append(field([group+"_"+k,k[0].toUpperCase()+k.slice(1)+(k==="title"?" *":""),k==="email"?"email":k==="phone"?"tel":k==="website"?"url":k==="address"?"textarea":"text"],site.contacts?.[group]?.[k]??(k==="title"?defaultTitle:"")))}}
 const b=make("button","Publish content","btn");b.type="submit";form.append(b);content.append(make("p","Leave website copy fields blank to use the original copy. Contact details are public.","muted"),form);form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const d=values(form),copy=Object.fromEntries(Object.keys(COPY).map(k=>[k,d[k]])),contacts={};for(const group of ["corporate","care"])contacts[group]=Object.fromEntries(["title","note","email","phone","address","website"].map(k=>[k,d[group+"_"+k]]));await action("saveContent",{copy,contacts});alert("Website saved and published.","success")}catch(e){logError(e)}finally{b.disabled=false}};
}
async function overview(token){const totals=await api.get("admin/stats");if(token!==revision)return;const stats=make("div","","stats");for(const [n,t] of [[totals.staff,"Active staff"],[totals.interns,"Active interns"],[totals.apps,"New applications"],[totals.certs,"Valid certificates"]]){const c=make("div","","stat");c.append(make("b",String(n)),make("span",t));stats.append(c)}content.append(stats);const card=make("section","","card");card.append(make("h2","Management"),make("p",totals.jobs+" live internship opening(s). Manage people, review applications, issue credentials and publish media from the navigation."));content.append(card,link("Public internship form",new URL("../internships/",location.href).href),document.createTextNode(" "),link("Verify certificate",new URL("../verify/",location.href).href))}
async function auditLogs(token){const rows=await list("auditLogs");if(token!==revision)return;table(rows,["When","Administrator","Action","Record"],r=>[new Date((r.createdAt?._seconds||r.createdAt?.seconds||0)*1000).toLocaleString(),r.uid,r.action,r.record],r=>[r.uid,r.action,r.record].join(" "))}
async function branding(token){const [mod,templates,assets]=await Promise.all([import("./branding.js"),list("certificateTemplates"),list("mediaAssets")]);if(token===revision)await mod.editor({content,templates,assets,action,uploadDialog,alert,refresh,active:()=>token===revision})}
const renderers={branding,auditLogs,overview,people:peoplePage,applications:appsPage,openings:openingsPage,certificates:certPage,media:mediaPage,website:websitePage};
async function refresh(){if(!authorized)return;const token=++revision;content.replaceChildren(make("h1",labels[tab]),make("p","Loading…","muted"));try{content.lastChild.remove();await renderers[tab](token)}catch(e){if(token===revision){content.append(make("p","Could not load records. Refresh to retry.","muted"));logError(e)}}}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.removeAttribute("aria-current"));b.setAttribute("aria-current","page");alert("");refresh()});
$("#logout").onclick=async()=>{authorized=false;revision++;content.replaceChildren();dialog.close();await api.Auth.signOut(api.auth)};
const login=$("#login-form"),loginBtn=$("#login-btn"),loginStatus=$("#login-status");
if(!configured()){loginBtn.disabled=true;alert("Firebase is not configured. Follow the setup guide to connect the project.","error",loginStatus)}
else {loginBtn.disabled=true;connect().then(a=>{api=a;loginBtn.disabled=false;a.Auth.onAuthStateChanged(a.auth,async user=>{
 authorized=false;revision++;content.replaceChildren();$("#shell").hidden=true;$("#logout").hidden=true;$("#login").hidden=false;
 if(!user)return;
 try{const token=await user.getIdTokenResult(true);if(token.claims.admin!==true)throw Error("This account is not an AIG administrator.");await a.get("admin/session");
 if(a.auth.currentUser?.uid!==user.uid)return;authorized=true;$("#login").hidden=true;$("#shell").hidden=false;$("#logout").hidden=false;$("#admin-email").textContent=user.email||user.uid;alert("","",loginStatus);refresh()
 }catch(e){alert(message(e),"error",loginStatus);await a.Auth.signOut(a.auth)}
 })}).catch(e=>{loginBtn.disabled=true;alert(message(e),"error",loginStatus)});}
login.onsubmit=async e=>{e.preventDefault();loginBtn.disabled=true;alert("Signing in…","",loginStatus);try{const d=values(login);await api?.Auth.signInWithEmailAndPassword(api.auth,d.email,d.password);login.reset()}catch(e){alert("Login failed. Check your credentials and authorized access.","error",loginStatus)}finally{loginBtn.disabled=false}};
