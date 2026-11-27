const params=new URLSearchParams(location.search);const district=params.get('district');const title=document.getElementById('districtTitle');const intro=document.getElementById('districtIntro');const grid=document.getElementById('placeGrid');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!district){title.textContent='District not selected';grid.innerHTML='<p class="empty-message">Please return and choose a district.</p>';}
else{title.textContent=district;intro.textContent=`Explore approved historical places in ${district} district, Karnataka.`;loadPlaces();}
async function loadPlaces(){const {data,error}=await supabaseClient.from('heritage_places').select('id,name,name_kn,district,category,description,description_kn,image_url,latitude,longitude').eq('is_approved',true).eq('district',district).eq('category','Historical').order('name');
if(error){console.error(error);grid.innerHTML='<p class="empty-message">Could not load places. Check Supabase connection and read policy.</p>';return;}
if(!data?.length){grid.innerHTML='<p class="empty-message">No approved historical places have been added for this district yet. The district is included; its heritage records still need to be added.</p>';return;}
grid.innerHTML=data.map(p=>`<article class="heritage-card"><img src="${safe(p.image_url||'h_c_pride.png')}" alt="${safe(p.name)}" loading="lazy" onerror="this.src='h_c_pride.png'"><div class="card-content"><span class="card-tag">HISTORICAL PLACE</span><h3>${safe(p.name)}</h3><p>${safe(p.description)}</p><p class="card-district">${safe(p.district)} District</p><a class="primary-btn" href="details.html?id=${encodeURIComponent(p.id)}">View details</a></div></article>`).join('');
const search=document.getElementById('placeSearch');
search?.addEventListener('input',()=>{const q=search.value.toLowerCase().trim();Array.from(grid.children).forEach(card=>{card.hidden=!`${card.textContent}`.toLowerCase().includes(q);});});
}
