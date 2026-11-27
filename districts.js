const KARNATAKA_DISTRICTS=["Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"];
const list=document.getElementById("districtList");
const safeDistrict=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const normalizeDistrict=name=>name==="Bagalkote"?"Bagalkot":name;

async function loadDistricts(){
  const {data,error}=await supabaseClient.from("heritage_places").select("district,name,image_url").eq("is_approved",true).eq("category","Historical").order("name").limit(500);
  const records=data||[];
  const media=window.HERITAGE_MEDIA||{};
  if(error)document.getElementById("districtStatus").textContent="The district directory is shown, but live record counts are temporarily unavailable.";
  list.innerHTML=KARNATAKA_DISTRICTS.map((district,index)=>{
    const places=records.filter(place=>normalizeDistrict(place.district)===district);
    const featured=places.find(place=>place.image_url);
    const asset=media[district];
    const image=featured?.image_url||asset?.image;
    const featuredName=featured?.name||asset?.place;
    const imageLabel=featured?.image_url?"Featured monument":"District landmark photo";
    const detail=places.length?`${places.length} approved historical place${places.length===1?"":"s"}`:"No approved historical places yet";
    const mediaBlock=image
      ?`<img src="${safeDistrict(image)}" alt="${safeDistrict(featuredName||district+" heritage")} in ${safeDistrict(district)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'district-photo-unverified',textContent:'Photograph unavailable'}))">`
      :`<div class="district-photo-unverified" aria-label="Photograph not yet verified"><span>Photograph pending verification</span></div>`;
    return `<a class="district-row" href="district.html?district=${encodeURIComponent(district)}"><div class="district-row-media">${mediaBlock}</div><div class="district-row-content"><span class="card-tag">DISTRICT ${String(index+1).padStart(2,"0")}</span><h2>${safeDistrict(district)}</h2><p>${safeDistrict(detail)}</p>${featuredName?`<p class="district-featured-name">${imageLabel}: ${safeDistrict(featuredName)}</p>`:""}<span class="text-link">View historical places →</span></div><span class="district-arrow" aria-hidden="true">→</span></a>`;
  }).join("");
  const search=document.getElementById("districtSearch");
  const availability=document.getElementById("districtCountFilter");
  const applyFilter=()=>{
    const query=search.value.toLowerCase().trim();
    list.querySelectorAll(".district-row").forEach((row,index)=>{
      const count=records.filter(place=>normalizeDistrict(place.district)===KARNATAKA_DISTRICTS[index]).length;
      const matchesSearch=row.textContent.toLowerCase().includes(query);
      const matchesAvailability=!availability.value||(availability.value==="with"?count>0:count===0);
      row.hidden=!matchesSearch||!matchesAvailability;
    });
  };
  search.addEventListener("input",applyFilter);
  availability.addEventListener("change",applyFilter);
}
loadDistricts();
