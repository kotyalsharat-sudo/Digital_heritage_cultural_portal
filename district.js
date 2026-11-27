const params=new URLSearchParams(location.search);
const requestedDistrict=params.get("district");
const districtName=requestedDistrict==="Bagalkote"?"Bagalkot":requestedDistrict;
const title=document.getElementById("districtTitle");
const intro=document.getElementById("districtIntro");
const grid=document.getElementById("placeGrid");
const categoryFilter=document.getElementById("placeCategoryFilter");
const search=document.getElementById("placeSearch");
const safePlace=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeWebUrl=value=>{try{const url=new URL(value);return url.protocol==="https:"?url.href:"";}catch{return"";}};

if(!districtName){
  title.textContent="District not selected";
  grid.innerHTML='<p class="empty-message">Return to the district directory and choose a district.</p>';
}else{
  title.textContent=districtName;
  intro.textContent=`Explore approved historical places in ${districtName} district, Karnataka.`;
  loadPlaces();
}

async function loadPlaces(){
  const districtValues=districtName==="Bagalkot"?["Bagalkot","Bagalkote"]:[districtName];
  const {data,error}=await supabaseClient.from("heritage_places").select("id,name,name_kn,district,category,description,description_kn,image_url,latitude,longitude").eq("is_approved",true).in("district",districtValues).eq("category","Historical").order("name").limit(200);
  if(error){
    const status=document.getElementById("placeStatus");
    status.hidden=false;
    status.textContent="Historical places could not be loaded. Check the Supabase connection and public read policy.";
    grid.innerHTML="";
    return;
  }
  if(!data?.length){grid.innerHTML='<p class="empty-message">No approved historical places are recorded for this district yet.</p>';return;}
  const categories=[...new Set(data.map(item=>item.category).filter(Boolean))].sort();
  categories.forEach(category=>categoryFilter.add(new Option(category,category)));
  const render=()=>{
    const query=search.value.toLowerCase().trim();
    const category=categoryFilter.value;
    const filtered=data.filter(place=>(!category||place.category===category)&&(!query||`${place.name} ${place.description||""} ${place.district}`.toLowerCase().includes(query)));
    if(!filtered.length){grid.innerHTML='<p class="empty-message">No places match these filters.</p>';return;}
    grid.innerHTML=filtered.map(place=>{
      const asset=(window.HERITAGE_MEDIA||{})[districtName];
      const landmark=asset?.record||asset?.place||"";
      const relevantAsset=asset&&!asset.districtPhotoOnly&&(place.name.toLowerCase().includes(landmark.toLowerCase())||landmark.toLowerCase().includes(place.name.toLowerCase()))?asset:null;
      const image=safeWebUrl(place.image_url)||relevantAsset?.image||"";
      return `<article class="heritage-card">${image?`<img src="${safePlace(image)}" alt="${safePlace(place.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'district-photo-unverified',textContent:'Photograph unavailable'}))">`:'<div class="district-photo-unverified"><span>Photograph pending verification</span></div>'}<div class="card-content"><span class="card-tag">${safePlace(place.category)}</span><h2>${safePlace(place.name)}</h2><p>${safePlace(place.description||"Historical information has not yet been added.")}</p><p class="card-district">${safePlace(place.district)} District</p><a class="primary-btn" href="details.html?id=${encodeURIComponent(place.id)}">View heritage details</a></div></article>`;
    }).join("");
  };
  search.addEventListener("input",render);
  categoryFilter.addEventListener("change",render);
  render();
}
