export const config={maxDuration:300};
export default async function handler(req,res){
  const fail=(n,error)=>res.status(n).json({error});
  if(req.method!=="POST")return fail(405,"Use POST.");
  const {SUPABASE_URL,SUPABASE_KEY,ANTHROPIC_API_KEY}=process.env;
  const {want,code=""}=req.body||{};
  if(typeof want!=="string"||!want.trim()||want.length>2000||typeof code!=="string"||code.length>60000)
    return fail(400,"Your request is empty or too long.");
  // Only logged-in users, with a daily limit
  const check=await fetch(SUPABASE_URL+"/rest/v1/rpc/take_build",{method:"POST",headers:{apikey:SUPABASE_KEY,authorization:req.headers.authorization||"","content-type":"application/json"},body:"{}"});
  if(!check.ok)return fail(401,"Log in again.");
  if(await check.json()!==true)return fail(429,"You’ve used today’s builds. Try again tomorrow.");
  const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",
    headers:{"x-api-key":ANTHROPIC_API_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"},
    body:JSON.stringify({model:"claude-sonnet-5-6",max_tokens:16000,
      system:"You build web apps. Reply with ONLY one complete, self-contained, mobile-friendly HTML file. No explanation.",
      messages:[{role:"user",content:want+(code?"\n\nChange this file and return all of it:\n"+code:"")}]})});
  if(!r.ok)return fail(502,"The AI is busy. Try again.");
  const out=await r.json();
  if(out.stop_reason!=="end_turn")return fail(502,"The app didn’t come out complete. Try something simpler.");
  const text=out.content.filter(b=>b.type==="text").map(b=>b.text).join("");
  res.status(200).json({code:text.replace(/^[\s\S]*?```(?:html)?\s*/,"").replace(/```[\s\S]*$/,"").trim()});
}
