export const config={maxDuration:300};
export default async function handler(req,res){
  const fail=(n,error)=>res.status(n).json({error});
  if(req.method!=="POST")return fail(405,"Use POST.");
  const {SUPABASE_URL,SUPABASE_KEY,GEMINI_API_KEY}=process.env;
  const {want,code=""}=req.body||{};
    if(typeof want!=="string"||!want.trim()||want.length>20000||typeof code!=="string"||code.length>500000)
    return fail(400,"Your request is empty or too long.");
  const check=await fetch(SUPABASE_URL+"/rest/v1/rpc/take_build",{method:"POST",headers:{apikey:SUPABASE_KEY,authorization:req.headers.authorization||"","content-type":"application/json"},body:"{}"});
  if(!check.ok)return fail(401,"Log in again.");
  if(await check.json()!==true)return fail(429,"You’ve used today’s builds. Try again tomorrow.");
  const body=JSON.stringify({
    systemInstruction:{parts:[{text:"You build web apps. Reply with ONLY one complete, self-contained, mobile-friendly HTML file. No explanation. Keep the code compact. The app runs in a sandbox: wrap every use of localStorage or sessionStorage in try/catch and keep working without it."}]},
    contents:[{role:"user",parts:[{text:want+(code?"\n\nChange this file and return all of it:\n"+code:"")}]}],
    generationConfig:{maxOutputTokens:65000}});
  let r;
  for(const model of ["gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite"]){
    r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"x-goog-api-key":GEMINI_API_KEY,"content-type":"application/json"},body});
    if(r.ok)break;
  }
  if(!r.ok)return fail(502,"AI error "+r.status+". Try again later.");
  const out=await r.json();
  const c=out.candidates?.[0];
  if(c?.finishReason!=="STOP")return fail(502,"The app didn’t come out complete. Try something simpler.");
  const text=(c.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
  const app=text.replace(/^[\s\S]*?```(?:html)?\s*/,"").replace(/```[\s\S]*$/,"").trim();
  if(!/<\/html>/i.test(app))return fail(502,"The AI sent words instead of an app. Your app is unchanged. Try again.");
  res.status(200).json({code:app});;
}
