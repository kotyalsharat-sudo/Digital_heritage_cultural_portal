const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const homeDistricts=["Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"];
const cardImage=(src,alt,source,credit,license)=>src?`<figure class="image-frame"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" onerror="this.closest('.image-frame').classList.add('image-unavailable');this.remove()"><figcaption><a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit)} · ${escapeHtml(license)}</a></figcaption></figure>`:'<div class="image-unavailable" aria-label="Photograph not yet verified"><span>Photograph pending verification</span></div>';

function renderCultureCards(items){
  const grid=document.getElementById("cultureHighlights");
  grid.innerHTML=items.slice(0,3).map(item=>{
    const image=item.image?`<figure class="story-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.image_alt||item.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'culture-image-fallback',textContent:'Photograph unavailable'}))">${item.image_source?`<figcaption><a href="${escapeHtml(item.image_source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.credit||"Photographer")} · ${escapeHtml(item.license||"Licence details")}</a></figcaption>`:""}</figure>`:'<div class="culture-image-fallback"><span>Photograph not yet available</span></div>';
    const entryUrl=`category.html?category=Cultural&entry=${encodeURIComponent(item.id)}`;
    return `<article class="story-card">${image}<span class="card-tag">${escapeHtml(item.type||"Cultural tradition")}</span><h3>${escapeHtml(item.name)}</h3><p class="card-district">${escapeHtml(item.region||item.district||"Karnataka")}</p><p>${escapeHtml(item.description)}</p><p class="story-significance">${escapeHtml(item.significance||"")}</p><a class="text-link" href="${entryUrl}">Explore this tradition →</a>${item.source?`<a class="culture-source-link" href="${escapeHtml(item.source)}" target="_blank" rel="noopener noreferrer">Source</a>`:""}</article>`;
  }).join("");
}
function renderCraftCards(items){
  document.getElementById("craftHighlights").innerHTML=items.slice(0,4).map(item=>`<a class="craft-chip" href="category.html?category=Traditional&entry=${encodeURIComponent(item.id)}"><span>${escapeHtml(item.district||"Karnataka")}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p></a>`).join("");
}
function renderDistrictPreview(){
  const media=window.HERITAGE_MEDIA||{};
  const teaserDistricts=["Belagavi","Bengaluru Rural","Chitradurga"];
  document.getElementById("districtPreview").innerHTML=teaserDistricts.filter(district=>media[district]).map(district=>{
    const asset=media[district];
    return `<a class="district-preview-card" href="district.html?district=${encodeURIComponent(district)}"><img src="${escapeHtml(asset.image)}" alt="${escapeHtml(asset.place)} in ${escapeHtml(district)}" loading="lazy" onerror="this.closest('.district-preview-card').classList.add('image-unavailable');this.remove()"><span>${escapeHtml(district)}</span></a>`;
  }).join("");
}
async function loadFeaturedPlaces(){
  const grid=document.getElementById("featuredPlaces");
  const {data,error}=await supabaseClient.from("heritage_places").select("id,name,district,description,image_url").eq("is_approved",true).eq("category","Historical").order("name").limit(100);
  if(error){grid.innerHTML='<p class="empty-message">Approved heritage places could not be loaded. Please try again later.</p>';return;}
  const media=window.HERITAGE_MEDIA||{};
  const featuredDistricts=["Ballari","Bidar","Chikkamagaluru"];
  const featured=featuredDistricts.map(district=>{
    const asset=media[district];
    const record=data.find(item=>item.name.toLowerCase().includes(asset.place.toLowerCase())||asset.place.toLowerCase().includes(item.name.toLowerCase()));
    return record?{...record,asset}:null;
  }).filter(Boolean);
  if(!featured.length){grid.innerHTML='<p class="empty-message">Featured places will appear when approved records are available.</p>';return;}
  grid.innerHTML=featured.map(place=>`<article class="feature-card">${cardImage(place.image_url||place.asset.image,`${place.name}, ${place.district}`,place.asset.source,place.asset.credit,place.asset.license)}<div class="card-content"><span class="card-tag">${escapeHtml(place.district)}</span><h3>${escapeHtml(place.name)}</h3><p>${escapeHtml(place.description||"Explore this heritage place and its regional history.")}</p><a class="text-link" href="details.html?id=${encodeURIComponent(place.id)}">Discover this place →</a></div></article>`).join("");
}
async function loadFeaturedProducts(){
  const grid=document.getElementById("featuredProducts");
  if(window.PORTAL_MODERATION_SCHEMA_READY!==true){grid.innerHTML='<p class="empty-message">Approved artisan work will appear after the portal moderation schema is securely deployed.</p>';return;}
  const {data,error}=await supabaseClient.from("artisan_products").select("id,name,description,craft_category,artisan_id,image_path,status").eq("status","approved").order("created_at",{ascending:false}).limit(3);
  if(error){grid.innerHTML='<p class="empty-message">The artisan-work catalogue will be available after the portal database migration is applied.</p>';return;}
  if(!data?.length){grid.innerHTML='<p class="empty-message">No approved artisan products have been submitted yet.</p>';return;}
  const cards=await Promise.all(data.map(async item=>{
    let image="";
    if(item.image_path){
      const {data:signed,error:signError}=await supabaseClient.storage.from("artisan-work").createSignedUrl(item.image_path,3600);
      if(!signError)image=signed.signedUrl;
    }
    return `<article class="feature-card">${image?`<img class="feature-image" src="${escapeHtml(image)}" alt="${escapeHtml(item.name)}" loading="lazy">`:'<div class="image-unavailable"><span>Photograph not available</span></div>'}<div class="card-content"><span class="card-tag">${escapeHtml(item.craft_category)}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p></div></article>`;
  }));
  grid.innerHTML=cards.join("");
}
async function loadStats(){
  const {count:placeCount,error:placeError}=await supabaseClient.from("heritage_places").select("id",{count:"exact",head:true}).eq("is_approved",true);
  if(!placeError&&typeof placeCount==="number")document.getElementById("placeStat").textContent=placeCount;
  if(window.PORTAL_MODERATION_SCHEMA_READY!==true)return;
  const {count:artisanCount,error:artisanError}=await supabaseClient.from("artisan_profiles").select("id",{count:"exact",head:true}).eq("status","approved");
  if(!artisanError&&typeof artisanCount==="number")document.getElementById("artisanStat").textContent=artisanCount;
  const [culture,crafts]=await Promise.all([
    supabaseClient.from("cultural_entries").select("id",{count:"exact",head:true}).eq("status","approved"),
    supabaseClient.from("craft_entries").select("id",{count:"exact",head:true}).eq("status","approved")
  ]);
  if(!culture.error&&!crafts.error&&typeof culture.count==="number"&&typeof crafts.count==="number"){
    document.getElementById("cultureStat").textContent=culture.count+crafts.count;
  }
}

renderDistrictPreview();
renderCultureCards(window.PORTAL_CULTURE);
renderCraftCards(window.PORTAL_CRAFTS);
Promise.all([loadFeaturedPlaces(),loadFeaturedProducts(),loadStats()]);
