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
// Photos, change words and a simpler screen
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const say=t=>el("status").textContent=t;
  const make=(text,run)=>{const b=document.createElement("button");b.textContent=text;b.onclick=run;return b};
  const pick=document.createElement("input");pick.type="file";pick.accept="image/*";pick.hidden=true;
  const photo=make("Add photo",()=>pick.click());
  const words=make("Change words",()=>{
    if(!code){say("Build something first.");return}
    const old=prompt("Type the exact words or number to change");
    if(!old)return;
    const count=code.split(old).length-1;
    if(!count){say("I couldn’t find those words. Check the spelling and capital letters.");return}
    const next=prompt("Found "+count+". Change to:");
    if(next===null)return;
    history.push(code);code=code.split(old).join(next.replace(/[<>]/g,""));show();
    say("Changed. Tap Save project to keep it.");
  });
  pick.onchange=async()=>{
    const file=pick.files[0];pick.value="";
    if(!file)return;
    try{
      const {data:{session}}=await db.auth.getSession();
      if(!session){say("Log in first.");return}
      say("Uploading photo…");
      const img=await createImageBitmap(file),scale=Math.min(1,1000/Math.max(img.width,img.height));
      const c=document.createElement("canvas");c.width=img.width*scale;c.height=img.height*scale;
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      const blob=await new Promise(done=>c.toBlob(done,"image/jpeg",0.8));
      const path=session.user.id+"/"+Date.now()+".jpg";
      const {error}=await db.storage.from("photos").upload(path,blob,{contentType:"image/jpeg"});
      if(error)throw error;
      const url=db.storage.from("photos").getPublicUrl(path).data.publicUrl;
      el("ask").value+=(el("ask").value?"\n":"")+"Use this photo as my logo: "+url;
      say("Photo ready. Change the word “logo” if it’s something else, then tap the blue button.");
    }catch(e){say("Photo not uploaded. Try a different picture.")}
  };
  const row=document.createElement("div");row.className="row";row.append(photo,words,pick);
  el("ask").after(row);
  el("status").after(el("view"));
  const extra=document.createElement("div");extra.className="row";extra.style.display="none";
  const more=make("More",()=>{const open=extra.style.display==="none";extra.style.display=open?"":"none";more.textContent=open?"Less":"More"});
  const hide=["Delete project","Full screen","Download app"];
  const found=[...document.querySelectorAll("button")].filter(b=>hide.includes(b.textContent));
  extra.append(el("copy"),el("phone"),...found);
  el("saved").after(more,extra);
});
// Unpublish, copy, guide and terms
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const say=t=>el("status").textContent=t;
  const section=(title,html)=>{const d=document.createElement("details");d.innerHTML="<summary>"+title+"</summary>"+html;document.querySelector("main").append(d);return d};
  section("How to use","<p>1. Tap an idea or describe your app. 2. Tap Build. 3. Make one change at a time. 4. Name it and Save. 5. Publish and share the link.</p>");
  section("Terms","<p>Don’t publish scams, false, harmful or illegal content, or other people’s work or private details. Check every app before sharing. AI can make mistakes. Pages that break these rules may be removed.</p>");
  const box=section("Project tools","");
  const add=(text,run)=>{const b=document.createElement("button");b.textContent=text;b.onclick=run;box.append(b," ")};
  add("Unpublish",async()=>{
    const name=el("name").value.trim();
    if(!name){say("Type the project name first.");return}
    const {data,error}=await db.from("published").delete().eq("name",name).select("id");
    say(error?"Not unpublished. Try again.":data.length?"Unpublished "+name+". The link no longer works.":"No published app has that name.");
  });
  add("Copy project",async()=>{
    if(!code){say("Open a project first.");return}
    const name=prompt("Name for the copy")?.trim();
    if(!name)return;
    const {error}=await db.from("projects").insert({name,code});
    if(error){say("Not copied. Use a new name and check you’re logged in.");return}
    el("name").value=name;say("Copied as "+name+".");load();
  });
});
// Sharing links
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const box=document.createElement("div");
  const link=(href,text)=>{const a=document.createElement("a");a.href=href;a.textContent=text;a.target="_blank";a.rel="noopener";a.style.cssText="display:block;margin:8px 0;word-break:break-all;color:var(--accent)";return a};
  const show=document.createElement("button");
  show.textContent="Show my link";
  show.onclick=async()=>{
    const name=el("name").value.trim();
    box.replaceChildren();
    if(!name){el("status").textContent="Open a project or type its name first.";return}
    const {data,error}=await db.from("published").select("id").eq("name",name).maybeSingle();
    if(error||!data){box.textContent="No link found. Log in, then tap Publish.";return}
    const url=location.origin+"/api/view?id="+data.id;
    box.append(link(url,url),link("https://wa.me/?text="+encodeURIComponent(url),"Send this app on WhatsApp"));
  };
  const invite=link("https://wa.me/?text="+encodeURIComponent("Build your own app or website with EasyMake: "+location.origin),"Invite friends to EasyMake on WhatsApp");
  el("saved").before(show,box,invite);
});
// Owner name at the bottom
addEventListener("DOMContentLoaded",()=>setTimeout(()=>{
  const p=document.createElement("p");
  p.textContent="Owned by Great Odiloo";
  p.style.cssText="text-align:center;margin:24px 0;font-weight:bold";
  document.querySelector("main").append(p);
}));
// Show uploaded photo
addEventListener("DOMContentLoaded",()=>{
  const el=id=>document.getElementById(id);
  const box=document.createElement("div");
  el("status").after(box);
  new MutationObserver(()=>{
    if(!el("status").textContent.startsWith("Photo ready"))return;
    const url=(el("ask").value.match(/https:\/\/\S+\/photos\/\S+\.jpg/g)||[]).pop();
    if(!url)return;
    const img=document.createElement("img");
    img.src=url;img.alt="Your photo";img.style.cssText="max-width:100%;max-height:220px;border-radius:10px;display:block;margin:8px 0";
    const put=document.createElement("button");
    put.textContent="Put photo at top of app";
    put.onclick=()=>{
      if(!/<body[^>]*>/i.test(code)){el("status").textContent="Build or open an app first.";return}
      history.push(code);
      code=code.replace(/<body[^>]*>/i,h=>h+'<img src="'+url+'" alt="Photo" style="display:block;width:100%;max-height:320px;object-fit:contain">');
      el("ask").value="";show();box.replaceChildren();
      el("status").textContent="Photo added. Tap Save project, then Publish.";
    };
    box.replaceChildren(img,put);
  }).observe(el("status"),{childList:true});
});
