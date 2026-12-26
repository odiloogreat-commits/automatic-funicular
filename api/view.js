export default async function handler(req,res){
  const {SUPABASE_URL,SUPABASE_KEY}=process.env;
  const id=String(req.query.id||"");
  const missing=()=>res.status(404).send("Page not found.");
  if(!/^[0-9a-f-]{36}$/i.test(id))return missing();
  const r=await fetch(SUPABASE_URL+"/rest/v1/rpc/get_page",{method:"POST",headers:{apikey:SUPABASE_KEY,"content-type":"application/json"},body:JSON.stringify({pid:id})});
  const html=r.ok?await r.json():null;
  if(!html)return missing();
  // The app runs in a sandbox. This outer page keeps its saved data on the visitor's device.
  const page=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Made with EasyMake</title>
<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style>
<iframe sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-top-navigation-by-user-activation"></iframe>
<script>
const app=${JSON.stringify(html).replace(/</g,"\\u003c")},key="page:${id}",frame=document.querySelector("iframe");
let data="{}";try{data=localStorage.getItem(key)||"{}"}catch(e){}
function shim(start){
  const d=Object.assign(Object.create(null),start),send=()=>parent.postMessage({save:JSON.stringify(d)},"*");
  Object.defineProperty(window,"localStorage",{value:{
    getItem:k=>k in d?d[k]:null,setItem:(k,v)=>{d[k]=String(v);send()},
    removeItem:k=>{delete d[k];send()},clear:()=>{for(const k in d)delete d[k];send()},
    key:i=>Object.keys(d)[i]??null,get length(){return Object.keys(d).length}}});
}
addEventListener("message",e=>{
  if(e.source!==frame.contentWindow||typeof e.data?.save!=="string"||e.data.save.length>500000)return;
  try{localStorage.setItem(key,e.data.save)}catch(x){}
});
const tag="<script>("+shim+")("+data.replace(/</g,"\\\\u003c")+")<\\/script>";
frame.srcdoc=/<head[^>]*>/i.test(app)?app.replace(/<head[^>]*>/i,h=>h+tag):tag+app;
<\/script>`;
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Type","text/html; charset=utf-8");
  res.status(200).send(page);
}
