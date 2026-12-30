export const config={maxDuration:300};

export default async function handler(req,res){
  try{ await run(req,res); }
  catch(e){
    console.error(e);
    res.status(500).json({error:"Server error. Your app is unchanged. Try again."});
  }
}

async function run(req,res){
  const started=Date.now();
  const fail=(n,error)=>res.status(n).json({error});
  if(req.method!=="POST")return fail(405,"Use POST.");
  const {SUPABASE_URL,SUPABASE_KEY,GEMINI_API_KEY}=process.env;
  if(!SUPABASE_URL||!SUPABASE_KEY||!GEMINI_API_KEY){
    console.error("Missing environment variable");
    return fail(500,"EasyMake is not set up correctly. Tell the owner.");
  }
  const {want,code=""}=req.body||{};
  if(typeof want!=="string"||!want.trim()||want.length>20000||typeof code!=="string"||code.length>500000)
    return fail(400,"Your request is empty or too long.");

  const check=await fetch(SUPABASE_URL+"/rest/v1/rpc/take_build",{method:"POST",headers:{apikey:SUPABASE_KEY,authorization:req.headers.authorization||"","content-type":"application/json"},body:"{}"});
  if(check.status===401||check.status===403)return fail(401,"Log in again.");
  if(!check.ok){
    console.error("take_build failed",check.status,await check.text());
    return fail(503,"The database is busy. Try again shortly.");
  }
  if(await check.json()!==true)return fail(429,"You’ve used today’s builds. Try again tomorrow.");

  const edit=code.trim()!=="";
  const body=JSON.stringify({
    systemInstruction:{parts:[{text:edit
      ?"You edit an HTML app. Return a JSON array of small edits, each with find and replace. find must be copied exactly from the file and appear only once. Change only what the user asks. Never delete, move or rename anything unless asked."
      :"You build web apps. Reply with ONLY one complete, self-contained HTML file with inline CSS and JavaScript."}]},
    contents:[{role:"user",parts:[{text:edit?"REQUEST:\n"+want+"\n\nFILE:\n"+code:want}]}],
    generationConfig:{maxOutputTokens:65000,...(edit&&{responseMimeType:"application/json",
      responseSchema:{type:"ARRAY",items:{type:"OBJECT",properties:{find:{type:"STRING"},replace:{type:"STRING"}},required:["find","replace"]}}})}});

  const models=["gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite","gemini-3.8-flash","gemini-3.6-flash"];
  let problem="The AI is busy. Your app is unchanged. Try again later.";
  for(let i=0;i<models.length;i++){
    const left=280000-(Date.now()-started);
    if(left<10000)break;
    let out;
    try{
      const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+models[i]+":generateContent",
        {method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":GEMINI_API_KEY},body,signal:AbortSignal.timeout(left)});
      if(!r.ok){
        console.error(models[i],r.status,await r.text());
        problem="AI error "+r.status+". Your app is unchanged. Try again later.";
        if(r.status===401||r.status===403)break;
        if(i<models.length-1)await new Promise(done=>setTimeout(done,2000*(i+1)));
        continue;
      }
      out=await r.json();
    }catch(e){
      console.error(models[i],e);
      problem="The AI took too long or the connection dropped. Your app is unchanged. Try again.";
      continue;
    }
    const result=readReply(out,edit,code);
    if(result.app!==undefined)return res.status(200).json({code:result.app});
    console.error(models[i],result.error);
    problem=result.error;
  }
  return fail(502,problem);
}

function readReply(out,edit,code){
  const c=out.candidates?.[0];
  if(c?.finishReason!=="STOP")return {error:"The AI didn’t finish. Your app is unchanged."};
  const text=(c.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
  if(!edit){
    const app=text.replace(/^[\s\S]*?```(?:html)?\s*/,"").replace(/```[\s\S]*$/,"").trim();
    return /<\/html>/i.test(app)?{app}:{error:"The app didn’t come out complete."};
  }
  let edits;
  try{edits=JSON.parse(text)}catch{return {error:"Unreadable AI reply. Your app is unchanged."}}
  if(!Array.isArray(edits)||!edits.length)return {error:"No change made. Your app is unchanged."};
  let app=code;
  for(const item of edits){
    const {find,replace}=item||{};
    const parts=find?app.split(find):[];
    if(parts.length!==2||typeof replace!=="string")return {error:"The AI missed the exact spot. Your app is unchanged. Try again."};
    app=parts.join(replace);
  }
  if(/<\/html>/i.test(code)&&!/<\/html>/i.test(app))return {error:"That change would break your app, so it was not applied."};
  return {app};
}
