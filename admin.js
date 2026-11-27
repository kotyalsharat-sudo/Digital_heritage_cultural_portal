const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let currentView="overview";

async function isAdmin(){
  const {data:{session}}=await supabaseClient.auth.getSession();
  if(!session)return false;
  const {data,error}=await supabaseClient.from("admin_users").select("user_id").eq("user_id",session.user.id).maybeSingle();
  if(!error&&data)return true;
  return (session.user.app_metadata&&session.user.app_metadata.role==="admin");
}
function showAuth(message,type="error"){
  const el=document.getElementById("adminAuthStatus");el.hidden=false;el.textContent=message;el.className=`status-message ${type}`;
}

document.getElementById("adminAuthForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const {error}=await supabaseClient.auth.signInWithPassword({email:document.getElementById("adminEmail").value.trim(),password:document.getElementById("adminPassword").value});
  if(error){showAuth(error.message);return;}
  if(!await isAdmin()){await supabaseClient.auth.signOut();showAuth("This account is not authorized for administration.");return;}
  document.getElementById("adminLogin").hidden=true;document.getElementById("adminShell").hidden=false;loadView("overview");
});
document.getElementById("adminSignOut").addEventListener("click",async()=>{await supabaseClient.auth.signOut();location.reload();});

document.querySelectorAll(".admin-sidebar button[data-view]").forEach(button=>button.addEventListener("click",()=>loadView(button.dataset.view)));
async function loadView(view){
  currentView=view;
  document.querySelectorAll(".admin-sidebar button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  document.getElementById("adminTitle").textContent=({overview:"Overview",profiles:"Artisan profiles",products:"Products",heritage:"Heritage places",culture:"Culture & crafts"})[view];
  const content=document.getElementById("adminContent");content.innerHTML='<p class="empty-message">Loading...</p>';
  if(view==="overview")await renderOverview();
  if(view==="profiles")await renderModeration("artisan_profiles","profiles");
  if(view==="products")await renderModeration("artisan_products","products");
  if(view==="heritage")await renderHeritage();
  if(view==="culture")await renderCulture();
}

async function count(table,filterStatus){
  let query=supabaseClient.from(table).select("id",{count:"exact",head:true});
  if(filterStatus)query=query.eq("status",filterStatus);
  const {count,error}=await query;return error?null:count;
}
async function renderOverview(){
  const [profiles,products,pendingProfiles,pendingProducts,heritage]=await Promise.all([
    count("artisan_profiles"),count("artisan_products"),count("artisan_profiles","pending"),count("artisan_products","pending"),count("heritage_places")
  ]);
  document.getElementById("adminContent").innerHTML=`<div class="stats-strip" style="margin:0 0 25px"><div><strong>${pendingProfiles??"—"}</strong><span>Pending profiles</span></div><div><strong>${pendingProducts??"—"}</strong><span>Pending products</span></div><div><strong>${(profiles??0)+(products??0)+(heritage??0)}</strong><span>Moderated records</span></div></div>`;
}
async function renderModeration(table,type){
  const {data,error}=await supabaseClient.from(table).select("*").order("created_at",{ascending:false});
  const content=document.getElementById("adminContent");
  if(error){content.innerHTML='<p class="empty-message">Could not load records.</p>';return;}
  if(!data?.length){content.innerHTML='<p class="empty-message">No records found.</p>';return;}
  content.innerHTML=`<table class="admin-table"><thead><tr><th>Name</th><th>District / Category</th><th>Status</th><th>Actions</th></tr></thead><tbody>${data.map(row=>{
    const name=row.name||"Unnamed";const district=row.district||row.craft_category||"—";
    return `<tr><td>${safe(name)}</td><td>${safe(district)}</td><td>${safe(row.status)}</td><td>${row.status==="pending"?`<button class="action-btn approve-btn" data-table="${table}" data-id="${row.id}" data-action="approved">Approve</button><button class="action-btn reject-btn" data-table="${table}" data-id="${row.id}" data-action="rejected">Reject</button>`:"—"}</td></tr>`;
  }).join("")}</tbody></table>`;
  content.querySelectorAll("[data-action]").forEach(btn=>btn.addEventListener("click",()=>moderate(btn.dataset.table,btn.dataset.id,btn.dataset.action)));
}
async function moderate(table,id,status){
  let reason=null;if(status==="rejected"){reason=prompt("Reason for rejection (optional):")||null;}
  const payload={status,rejection_reason:reason};
  const {error}=await supabaseClient.from(table).update(payload).eq("id",id);
  if(error){alert(error.message);return;}loadView(currentView);
}
async function renderHeritage(){
  const {data,error}=await supabaseClient.from("heritage_places").select("id,name,district,image_url,is_approved").order("name");
  const content=document.getElementById("adminContent");
  if(error){content.innerHTML='<p class="empty-message">Could not load heritage records.</p>';return;}
  content.innerHTML=`<table class="admin-table"><thead><tr><th>Name</th><th>District</th><th>Image</th><th>Status</th></tr></thead><tbody>${data.map(r=>`<tr><td>${safe(r.name)}</td><td>${safe(r.district)}</td><td>${r.image_url?"URL present":"Manual image needed"}</td><td>${r.is_approved?"Approved":"Pending"}</td></tr>`).join("")}</tbody></table>`;
}
async function renderCulture(){
  const [culture,crafts]=await Promise.all([
    supabaseClient.from("cultural_entries").select("id,name,district,status").order("name"),
    supabaseClient.from("craft_entries").select("id,name,district,status").order("name")
  ]);
  const content=document.getElementById("adminContent");
  if(culture.error||crafts.error){content.innerHTML='<p class="empty-message">Culture tables are unavailable until the migration is applied.</p>';return;}
  content.innerHTML=`<h2>Culture & festivals</h2>${culture.data?.length?`<table class="admin-table"><tbody>${culture.data.map(r=>`<tr><td>${safe(r.name)}</td><td>${safe(r.district||"—")}</td><td>${safe(r.status)}</td></tr>`).join("")}</tbody></table>`:'<p class="empty-message">No culture entries.</p>'}<h2 style="margin-top:25px">Traditional crafts</h2>${crafts.data?.length?`<table class="admin-table"><tbody>${crafts.data.map(r=>`<tr><td>${safe(r.name)}</td><td>${safe(r.district||"—")}</td><td>${safe(r.status)}</td></tr>`).join("")}</tbody></table>`:'<p class="empty-message">No craft entries.</p>'}`;
}

(async()=>{
  if(await isAdmin()){document.getElementById("adminLogin").hidden=true;document.getElementById("adminShell").hidden=false;loadView("overview");}
})();
