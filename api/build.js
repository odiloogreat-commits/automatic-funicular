export const config={maxDuration:300};
export default async function handler(req,res){
  try{ await run(req,res); }
  catch(e){
    console.error(e);
    res.status(500).json({error:"Server error: "+e.message});
  }
}
async function run(req,res){
  const fail=(n,error)=>res.status(n).json({error});
  if(req.method!=="POST")return fail(405,"Use POST.");
  const {SUPABASE_URL,SUPABASE_KEY,GEMINI_API_KEY}=process.env;
  const {want,code=""}=req.body||{};
    if(typeof want!=="string"||!want.trim()||want.length>20000||typeof code!=="string"||code.length>500000)
    return fail(400,"Your request is empty or too long.");
  const check=await fetch(SUPABASE_URL+"/rest/v1/rpc/take_build",{method:"POST",headers:{apikey:SUPABASE_KEY,authorization:req.headers.authorization||"","content-type":"application/json"},body:"{}"});
  if(!check.ok)return fail(401,"Log in again.");
  if(await check.json()!==true)return fail(429,"You’ve used today’s builds. Try again tomorrow.");
    const edit=code.trim()!=="";
  const body=JSON.stringify({
    systemInstruction:{parts:[{text:edit
      ?"You edit an HTML app. Return a JSON array of small edits, each with find and replace. find must be copied exactly from the file and appear only once. Change only what the user asks. Never delete, move or rename anything unless asked."
      :"You build web apps. Reply with ONLY one complete, self-contained HTML file with inline CSS and JavaScript."}]},
    contents:[{role:"user",parts:[{text:edit?"REQUEST:\n"+want+"\n\nFILE:\n"+code:want}]}],
    generationConfig:{maxOutputTokens:65000,...(edit&&{responseMimeType:"application/json",
      responseSchema:{type:"ARRAY",items:{type:"OBJECT",properties:{find:{type:"STRING"},replace:{type:"STRING"}},required:["find","replace"]}}})}});
      let r;
    const models=["gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite","gemini-3.8-flash","gemini-3.6-flash"];
    for(let i=0;i<models.length;i++){
      r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+models[i]+":generateContent",
        {method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":GEMINI_API_KEY},body});
      if(r.ok)break;
      if(i<4)await new Promise(done=>setTimeout(done,2000*(i+1)));
    }    if(!r.ok)return fail(502,"AI error "+r.status+". Try again later.");
    const out=await r.json();
  const c=out.candidates?.[0];
  if(c?.finishReason!=="STOP")return fail(502,"The AI didn’t finish. Your app is unchanged.");
  const text=(c.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
  let app;
  if(edit){
    let edits;
    try{edits=JSON.parse(text)}catch{return fail(502,"Unreadable AI reply. Your app is unchanged.")}
    if(!Array.isArray(edits)||!edits.length)return fail(502,"No change made. Your app is unchanged.");
    app=code;
    for(const {find,replace} of edits){
      const parts=find?app.split(find):[];
      if(parts.length!==2||typeof replace!=="string")return fail(502,"The AI missed the exact spot. Your app is unchanged. Try again.");
      app=parts.join(replace);
    }
  }else{
    app=text.replace(/^[\s\S]*?```(?:html)?\s*/,"").replace(/```[\s\S]*$/,"").trim();
    if(!/<\/html>/i.test(app))return fail(502,"The app didn’t come out complete.");
  }
  res.status(200).json({code:app});
}
