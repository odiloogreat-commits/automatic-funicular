export default async function handler(req,res){
  res.setHeader("Access-Control-Allow-Origin","*");
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",
    headers:{"x-goog-api-key":process.env.GEMINI_API_KEY,"content-type":"application/json"},
    body:JSON.stringify({contents:[{role:"user",parts:[{text:"Give one small family business idea from anywhere in the world, adapted to Nigeria. Include first steps, what to check for costs, risks and one money-saving habit. No promised earnings, no gambling, loans or investment schemes. Plain text, under 200 words. Random seed: "+Math.random()}]}]})});
  if(!r.ok)return res.status(502).json({error:"The AI is busy. Try later."});
  const out=await r.json();
  res.status(200).json({idea:(out.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("")});
}
