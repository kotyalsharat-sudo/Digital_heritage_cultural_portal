const DISTRICTS=["Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"];
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let publicProfiles=[];
const districtFilter=document.getElementById("artisanDistrict");
DISTRICTS.forEach(d=>districtFilter.add(new Option(d,d)));
document.getElementById("profileDistrict").innerHTML='<option value="">Select district</option>'+DISTRICTS.map(d=>`<option>${safe(d)}</option>`).join("");

function showStatus(message,type=""){
  const el=document.getElementById("publicStatus");el.textContent=message;el.className=`status-message ${type}`;el.hidden=false;
}
async function loadPublicProfiles(){
  const {data,error}=await supabaseClient.from("artisan_profiles").select("name,district,craft,description,image_url").eq("status","approved").order("name");
  if(error){showStatus("Could not load approved artisans. Please try again later.","error");return;}
  publicProfiles=data||[];renderProfiles();
}
function renderProfiles(){
  const query=document.getElementById("artisanSearch").value.toLowerCase().trim();
  const district=districtFilter.value;
  const filtered=publicProfiles.filter(p=>(!district||p.district===district)&&(!query||`${p.name} ${p.craft} ${p.description}`.toLowerCase().includes(query)));
  document.getElementById("artisanGrid").innerHTML=filtered.length?filtered.map(p=>`<article class="artisan-card"><img src="${safe(p.image_url||"h_c_pride.png")}" alt="${safe(p.name)}" loading="lazy" onerror="this.src='h_c_pride.png'"><div><span class="card-tag">${safe(p.district)}</span><h3>${safe(p.name)}</h3><p><strong>${safe(p.craft)}</strong></p><p>${safe(p.description)}</p></div></article>`).join(""):'<p class="empty-message">No approved artisans match this search.</p>';
}
document.getElementById("artisanSearch").addEventListener("input",renderProfiles);
districtFilter.addEventListener("change",renderProfiles);

async function uploadWork(file){
  if(!file)return null;
  if(file.size>5*1024*1024)throw new Error("Please choose an image smaller than 5 MB.");
  const {data:{user}}=await supabaseClient.auth.getUser();
  if(!user)throw new Error("Please sign in again.");
  const ext=file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
  const path=`${user.id}/${crypto.randomUUID()}.${ext}`;
  const {error}=await supabaseClient.storage.from("artisan-work").upload(path,file,{cacheControl:"3600",upsert:false});
  if(error)throw error;
  const result=await supabaseClient.storage.from("artisan-work").createSignedUrl(path,60*60*24);
  if(result.error)throw result.error;
  return result.data.signedUrl;
}

async function refreshSession(){
  const {data:{session}}=await supabaseClient.auth.getSession();
  document.getElementById("authArea").hidden=!!session;
  document.getElementById("profileArea").hidden=!session;
  if(!session)return;
  const {data:{user}}=await supabaseClient.auth.getUser();
  const {data,error}=await supabaseClient.from("artisan_profiles").select("*").eq("user_id",user.id).maybeSingle();
  if(error){showStatus("Could not read your submission status.","error");return;}
  if(data){
    document.getElementById("profileName").value=data.name||"";
    document.getElementById("profileDistrict").value=data.district||"";
    document.getElementById("profileCraft").value=data.craft||"";
    document.getElementById("profileDescription").value=data.description||"";
    document.getElementById("profileContact").value=data.contact||"";
    const status=document.getElementById("submissionStatus");status.hidden=false;
    status.className="status-message "+(data.status==="approved"?"success":data.status==="rejected"?"error":"");
    status.textContent=data.status==="approved"?"Approved and publicly visible.":data.status==="rejected"?`Rejected: ${data.rejection_reason||"No reason supplied."}`:"Pending review by an administrator.";
  }
}

document.getElementById("authForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const {error}=await supabaseClient.auth.signInWithPassword({email:document.getElementById("authEmail").value.trim(),password:document.getElementById("authPassword").value});
  if(error){showStatus(error.message,"error");return;}
  showStatus("Signed in successfully.","success");refreshSession();
});
document.getElementById("signUpBtn").addEventListener("click",async()=>{
  const email=document.getElementById("authEmail").value.trim(),password=document.getElementById("authPassword").value;
  if(!email||password.length<8){showStatus("Enter a valid email and a password of at least 8 characters.","error");return;}
  const {error}=await supabaseClient.auth.signUp({email,password});
  if(error){showStatus(error.message,"error");return;}
  showStatus("Account created. Check your email if confirmation is required, then sign in.","success");
});
document.getElementById("signOutBtn").addEventListener("click",async()=>{await supabaseClient.auth.signOut();refreshSession();});

document.getElementById("profileForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const {data:{user}}=await supabaseClient.auth.getUser();if(!user)return;
  let imageUrl=null;
  try{imageUrl=await uploadWork(document.getElementById("profilePhoto").files[0]);}
  catch(error){showStatus(error.message,"error");return;}
  const payload={user_id:user.id,name:document.getElementById("profileName").value.trim(),district:document.getElementById("profileDistrict").value,craft:document.getElementById("profileCraft").value.trim(),description:document.getElementById("profileDescription").value.trim(),contact:document.getElementById("profileContact").value.trim(),status:"pending"};
  if(imageUrl)payload.image_url=imageUrl;
  const {error}=await supabaseClient.from("artisan_profiles").upsert(payload,{onConflict:"user_id"});
  if(error){showStatus(error.message,"error");return;}
  showStatus("Submission saved and sent for approval.","success");refreshSession();loadPublicProfiles();
});

document.getElementById("productForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const {data:{user}}=await supabaseClient.auth.getUser();if(!user)return;
  const {data:profile,error:profileError}=await supabaseClient.from("artisan_profiles").select("id").eq("user_id",user.id).maybeSingle();
  if(profileError||!profile){showStatus("Save and await approval for your artisan profile before submitting products.","error");return;}
  let imageUrl=null;
  try{imageUrl=await uploadWork(document.getElementById("productPhoto").files[0]);}
  catch(error){showStatus(error.message,"error");return;}
  const payload={artisan_id:profile.id,user_id:user.id,name:document.getElementById("productName").value.trim(),description:document.getElementById("productDescription").value.trim(),craft_category:document.getElementById("productCategory").value.trim(),price:document.getElementById("productPrice").value?Number(document.getElementById("productPrice").value):null,status:"pending"};
  if(imageUrl)payload.image_url=imageUrl;
  const {error}=await supabaseClient.from("artisan_products").insert(payload);
  if(error){showStatus(error.message,"error");return;}
  showStatus("Product submitted and awaiting administrator approval.","success");e.target.reset();
});

supabaseClient.auth.onAuthStateChange(()=>refreshSession());
loadPublicProfiles();
refreshSession();
