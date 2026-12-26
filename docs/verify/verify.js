import {renderPartners} from "./partners.js";
import {connect,message} from "../assets/firebase-client.js";
import {draw} from "./qr.js";
const $=id=>document.getElementById(id);
const field=$("code"),cert=$("certificate"),actions=$("verify-actions");
let version=0,active="",last=0;
const official=code=>"https://aigglobal.in/verify/#code="+encodeURIComponent(code);
const fmt=s=>new Date(s+"T00:00:00Z").toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric",timeZone:"UTC"});
function status(text,kind=""){
 $("status").textContent=text;
 $("status").className="status "+kind;
}
function reset(){
 version++;active="";cert.hidden=actions.hidden=true;
 $("signature").removeAttribute("src");
 renderPartners(cert.querySelector(".award"));
 $("qr").width=1;
 $("verify").disabled=false;
 status("");
}
function fit(){
 for(const id of ["recipient","program"]){
  const el=$(id);el.style.fontSize="";
  let size=parseFloat(getComputedStyle(el).fontSize);
  while(size>1&&(el.scrollHeight>el.clientHeight||el.scrollWidth>el.clientWidth)){
   size*=.94;el.style.fontSize=(size/cert.clientWidth*100)+"cqw";
  }
 }
}
new ResizeObserver(()=>{if(!cert.hidden)fit()}).observe(cert);
function parse(value){
 let text=value.trim();
 if(text.startsWith("https://")){
  const u=new URL(text);
  if(u.origin!=="https://aigglobal.in"||!/^\/verify\/?$/.test(u.pathname))return "";
  text=new URLSearchParams(u.hash.slice(1)).get("code")||u.searchParams.get("code")||"";
 }
 return text.toUpperCase().replace(/\s+/g,"");
}
async function verify(value,print=false){
 reset();const current=version;
 $("verify").disabled=true;status("Checking certificate…");
 try{
  const code=parse(value);
  if(!/^AIG-[A-F0-9]{24}$/.test(code)){status("Invalid verification code. Use the secure link or scan the QR code.","error");return}
  const {call}=await connect();
  const result=await call("verifyCertificate",{code});
  if(current!==version)return;
  if(result.status==="revoked"){status("Revoked. This certificate is no longer valid.","error");return}
  if(result.status!=="valid"||result.code!==code){status("Invalid certificate. No matching record was found.","error");return}
  if(!result.signature||!result.serialNumber)throw Error("Certificate details are being updated. Please retry shortly.");
  $("recipient").textContent=result.name;
  $("program").textContent=result.program;
  $("duration").textContent=fmt(result.startDate)+" – "+fmt(result.endDate);
  $("issue-date").textContent=fmt(result.issuedDate);
  $("credential-id").textContent=result.serialNumber;
  $("signature").src=result.signature;
  const marks=renderPartners(cert.querySelector(".award"),result.branding);
  await Promise.all([...marks.map(el=>el.querySelector("img").decode()),$("brand").decode(),$("signature").decode(),draw($("qr"),official(code)),document.fonts.ready]);
  if(current!==version)return;
  active=code;last=Date.now();
  setTimeout(()=>{if(current===version&&active){reset();status("Verification expired. Reload to check the current status.")}},300000);field.value="";
  history.replaceState(null,"",official(code));
  cert.hidden=actions.hidden=false;fit();
  status("Valid certificate · "+result.serialNumber+" · Checked at "+new Date(last).toLocaleTimeString()+"","success");
  if(print)window.print();
 }catch(e){if(current===version)status("Verification unavailable. "+message(e),"error")}
 finally{if(current===version)$("verify").disabled=false}
}
$("verify-form").onsubmit=e=>{e.preventDefault();verify(field.value)};
field.oninput=()=>{reset();history.replaceState(null,"",location.pathname)};
$("print").onclick=()=>{if(active)verify(active,true)};
$("copy").onclick=async()=>{if(active)try{await navigator.clipboard.writeText(official(active));if(active)status("Verification link copied.","success")}catch{if(active)status("Copy the verification link from your address bar.")}};
function fromUrl(){
 const code=new URLSearchParams(location.hash.slice(1)).get("code")||new URLSearchParams(location.search).get("code");
 if(code)verify(code);else reset();
}
window.addEventListener("hashchange",fromUrl);
window.addEventListener("pageshow",e=>{if(e.persisted)fromUrl()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&active&&Date.now()-last>10000)verify(active)});
window.addEventListener("beforeprint",()=>{if(active&&Date.now()-last>60000){reset();status("Please recheck this certificate before printing.","error")}});
fromUrl();