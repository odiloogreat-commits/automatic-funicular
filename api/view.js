export default async function handler(req,res){
  const {SUPABASE_URL,SUPABASE_KEY}=process.env;
  const id=String(req.query.id||"");
  const missing=()=>res.status(404).send("Page not found.");
  if(!/^[0-9a-f-]{36}$/i.test(id))return missing();
  const r=await fetch(SUPABASE_URL+"/rest/v1/rpc/get_page",{method:"POST",headers:{apikey:SUPABASE_KEY,"content-type":"application/json"},body:JSON.stringify({pid:id})});
  const html=r.ok?await r.json():null;
  if(!html)return missing();
  // The sandbox keeps published pages away from EasyMake logins
  res.setHeader("Content-Security-Policy","sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-top-navigation-by-user-activation");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Type","text/html; charset=utf-8");
  res.status(200).send(html);
}
