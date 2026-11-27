const recordId=new URLSearchParams(location.search).get("id");
const statusElement=document.getElementById("detailStatus");
const contentElement=document.getElementById("detailContent");
const escapeText=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const validHttpsUrl=value=>{try{const url=new URL(value);return url.protocol==="https:"?url.href:"";}catch{return"";}};

async function loadDetails(){
  if(!recordId){statusElement.textContent="No heritage record was selected.";return;}
  const {data,error}=await supabaseClient.from("heritage_places").select("name,name_kn,district,category,description,description_kn,image_url,latitude,longitude,source_url").eq("id",recordId).eq("is_approved",true).maybeSingle();
  if(error){
    statusElement.textContent="Could not load this place. Please check the connection and try again.";
    return;
  }
  if(!data){statusElement.textContent="This approved heritage place could not be found.";return;}
  document.title=`${data.name} | Heritage Karnataka`;
  statusElement.hidden=true;
  const coordinatesPresent=data.latitude!==null&&data.latitude!==undefined&&data.longitude!==null&&data.longitude!==undefined&&Number.isFinite(Number(data.latitude))&&Number.isFinite(Number(data.longitude));
  const mapUrl=coordinatesPresent
    ?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.latitude},${data.longitude}`)}`:"";
  const media=(window.HERITAGE_MEDIA||{})[data.district==="Bagalkote"?"Bagalkot":data.district];
  const landmark=media?.record||media?.place||"";
  const relevantMedia=media&&(data.name.toLowerCase().includes(landmark.toLowerCase())||landmark.toLowerCase().includes(data.name.toLowerCase()))?media:null;
  const imageUrl=validHttpsUrl(data.image_url)||relevantMedia?.image||"";
  const sourceUrl=validHttpsUrl(data.source_url);
  const canonicalDistrict=data.district==="Bagalkote"?"Bagalkot":data.district;
  const locationText=mapUrl?`${data.latitude}, ${data.longitude}`:"Coordinates not verified";
  contentElement.innerHTML=`
    <article class="detail-article">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="districts.html">Districts</a> / <a href="district.html?district=${encodeURIComponent(canonicalDistrict)}">${escapeText(canonicalDistrict)}</a> / <span>${escapeText(data.name)}</span></nav>
      <p class="eyebrow">${escapeText(data.category||"Karnataka heritage")}</p>
      <h1>${escapeText(data.name)}</h1>
      <p class="detail-location">${escapeText(data.district)} District, Karnataka · ${escapeText(locationText)}</p>
      ${imageUrl?`<figure class="detail-figure"><img class="detail-image" src="${escapeText(imageUrl)}" alt="${escapeText(data.name)}" onerror="this.closest('figure').classList.add('image-unavailable');this.remove()"><figcaption>${relevantMedia?`<a href="${escapeText(relevantMedia.source)}" target="_blank" rel="noopener noreferrer">${escapeText(relevantMedia.credit)} · ${escapeText(relevantMedia.license)} · Provisional image; review required</a>`:sourceUrl?`<a href="${escapeText(sourceUrl)}" target="_blank" rel="noopener noreferrer">Heritage information source; photograph attribution not recorded</a>`:"Photograph source not recorded; review before reuse."}</figcaption></figure>`:'<div class="detail-image-empty" role="status">No verified photograph is available for this record.</div>'}
      <section class="detail-copy"><h2>Historical background</h2><p>${escapeText(data.description||"Historical background has not yet been added to this record.")}</p><h2>Significance</h2><p>Significance has not been separately documented in the existing heritage record.</p></section>
      <div class="detail-actions">${mapUrl?`<a class="primary-btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open verified coordinates in Maps</a>`:'<span class="coordinates-note">A map link is withheld until reliable coordinates are available.</span>'}<a class="language-btn" href="district.html?district=${encodeURIComponent(canonicalDistrict)}">More in ${escapeText(canonicalDistrict)}</a></div>
    </article>`;
}
loadDetails();
