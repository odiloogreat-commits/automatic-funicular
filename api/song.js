const hits=new Map();
export default async function handler(req,res){
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Allow-Headers","content-type");
  if(req.method==="OPTIONS")return res.status(204).end();
  const fail=(n,error)=>res.status(n).json({error});
  const idea=req.body?.idea;
  if(req.method!=="POST"||typeof idea!=="string"||!idea.trim()||idea.length>2000)return fail(400,"Type your song idea.");
  const ip=String(req.headers["x-forwarded-for"]||""),now=Date.now();
  const used=(hits.get(ip)||[]).filter(t=>now-t<3600000);
  if(used.length>=5)return fail(429,"Too many songs. Try again later.");
  hits.set(ip,[...used,now]);
  const body=JSON.stringify({contents:[{role:"user",parts:[{text:"Write original song lyrics with a title, Verse 1, Chorus, Verse 2, Bridge and Final Chorus. Do not copy existing songs. Plain text only. Idea: "+idea}]}]});
  for(const model of ["gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite"]){
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"x-goog-api-key":process.env.GEMINI_API_KEY,"content-type":"application/json"},body});
    if(!r.ok)continue;
    const out=await r.json();
    const song=(out.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
    if(song)return res.status(200).json({song});
  }
  fail(502,"The AI is busy. Try again.");
}
