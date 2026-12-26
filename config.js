const SUPABASE_URL="https://xuhlqugtsuatmisphsnn.supabase.co";
const SUPABASE_KEY="sb_publishable_zX5apCW-MCspTwhaSfgIIA_Dz4yl3_z";
// Publish button
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const button=document.createElement("button");
  button.textContent="Publish";button.className="main";
  const box=document.createElement("p");
  el("save").after(button);el("saved").before(box);
  button.onclick=async()=>{
    const name=el("name").value.trim();
    if(!code||!name){el("status").textContent="Build something and give it a name first.";return}
    box.replaceChildren();el("status").textContent="Publishing…";
    const {data,error}=await db.from("published").upsert({name,code},{onConflict:"user_id,name"}).select("id").single();
    if(error){el("status").textContent="Not published. Check that you’re logged in.";return}
    const url=location.origin+"/api/view?id="+data.id;
    for(const [href,text] of [[url,url],["https://wa.me/?text="+encodeURIComponent(url),"Share on WhatsApp"]]){
      const a=document.createElement("a");
      a.href=href;a.textContent=text;a.target="_blank";a.rel="noopener";
      a.style.cssText="display:block;margin:8px 0;word-break:break-all;color:var(--accent)";
      box.append(a);
    }
    el("status").textContent="Published. Anyone with the link can open it.";
  };
});
// Delete button and privacy notice
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const del=document.createElement("button");
  del.textContent="Delete project";
  el("save").after(del);
  del.onclick=async()=>{
    const name=el("name").value.trim();
    if(!name||!confirm("Delete "+name+" and its published link?"))return;
    const a=await db.from("published").delete().eq("name",name);
    const b=a.error?a:await db.from("projects").delete().eq("name",name);
    el("status").textContent=b.error?"Not deleted. Check that you’re logged in.":"Deleted "+name+".";
    if(!b.error){el("name").value="";load()}
  };
  const note=document.createElement("details");
  note.innerHTML="<summary>Privacy</summary><p>EasyMake stores your email, saved projects and published apps. What you type to build is sent to Google’s AI, which may use it to improve its products. Don’t enter private information. Published apps can be opened by anyone with the link.</p>";
  document.querySelector("main").append(note);
});
// Extra functions
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const add=(parent,text,run)=>{const b=document.createElement("button");b.textContent=text;b.onclick=run;parent.append(b);return b};
  for(const [label,text] of [["Restaurant","A restaurant website with a menu, prices in naira and a WhatsApp order button. It is called "],["Church","A church website with service times, events, location and contact. It is called "],["School","A school website with classes, admission steps and contact. It is called "]])
    add(el("ideas"),label,()=>{el("ask").value=text;el("ask").focus()});
  for(const [label,text] of [["Add WhatsApp button","Add a WhatsApp contact button. Show a clear placeholder number for me to change."],["Add map link","Add a button that opens the business address in Google Maps."]])
    add(el("quick"),label,()=>{if(el("build").disabled)return;el("ask").value=text;el("build").click()});
  const tools=document.createElement("div");tools.className="row";el("view").before(tools);
  add(tools,"Full screen",()=>{
    if(!code){el("status").textContent="Build something first.";return}
    el("view").requestFullscreen?.();
  });
  add(tools,"Download app",()=>{
    if(!code){el("status").textContent="Build something first.";return}
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([code],{type:"text/html"}));
    a.download=(el("name").value.trim()||"my-app")+".html";a.click();
  });
});
