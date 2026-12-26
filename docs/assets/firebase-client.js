import {firebaseConfig,options} from "./firebase-config.js";
const sdk="https://www.gstatic.com/firebasejs/11.10.0/";
export function configured(){return options.useEmulators||Boolean(firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith("YOUR_")&&firebaseConfig.projectId&&!firebaseConfig.projectId.startsWith("YOUR_"))}
const base="https://api.aigglobal.in/v1/";
const paths={submitApplication:"applications",verifyCertificate:"certificates/verify",adminAction:"admin/actions",createMediaUpload:"admin/media/sign",finalizeMediaUpload:"admin/media/finalize",deleteMediaAsset:"admin/media/delete"};
let pending;
async function request(path,body,auth){
 const headers={};
 if(path.startsWith("admin/")){
  if(!auth?.currentUser)throw Error("Sign in required.");
  headers.Authorization="Bearer "+await auth.currentUser.getIdToken();
 }
 if(body)headers["Content-Type"]="application/json";
 const res=await fetch(base+path,{method:body?"POST":"GET",headers,body:body?JSON.stringify(body):undefined,credentials:"omit",redirect:"error",signal:AbortSignal.timeout(30000)});
 const data=await res.json().catch(()=>null);
 if(!res.ok||!data)throw Error(data?.error||"Service temporarily unavailable. Please try later.");
 return data;
}
export async function connect(){
 if(!pending)pending=(async()=>{
  let auth,Auth;
  if(/^\/admin(?:\/|$)/.test(location.pathname)){
   const [A,B]=await Promise.all([import(sdk+"firebase-app.js"),import(sdk+"firebase-auth.js")]);
   Auth=B;auth=B.getAuth(A.initializeApp(firebaseConfig));
   await B.setPersistence(auth,B.browserSessionPersistence);
  }
  return {auth,Auth,get:path=>request(path,null,auth),call:(name,data={})=>request(paths[name],data,auth)};
 })().catch(e=>{pending=null;throw e});
 return pending;
}
export function cloudMediaUrl(url,type){
 try{const u=new URL(url);return u.protocol==="https:"&&u.hostname==="res.cloudinary.com"&&u.pathname.includes("/"+type+"/upload/")?u.href:""}catch{return ""}
}
export function imageUrl(url,width=800){const safe=cloudMediaUrl(url,"image");return safe?safe.replace("/image/upload/","/image/upload/f_auto,q_auto,w_"+width+",c_limit/"):""}
export function message(e){const code=String(e?.code||"");if(code.includes("permission-denied"))return "You do not have permission for this action.";if(code.includes("unauthenticated"))return "Please sign in.";if(code.includes("network")||code.includes("unavailable"))return "Connection unavailable. Try again.";return e?.message||"Something went wrong. Please try again."}
