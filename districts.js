const KARNATAKA_DISTRICTS = [
"Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"
];
const list=document.getElementById('districtList');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const noteByDistrict = {};
async function loadDistricts(){
 const {data,error}=await supabaseClient.from('heritage_places').select('district,name,image_url').eq('is_approved',true).eq('category','Historical').order('name');
 if(error) console.error('Could not load district place photos/counts:',error);
 const records=data||[];
 const rows=KARNATAKA_DISTRICTS.map((district,i)=>{
   const places=records.filter(p=>p.district===district || (district==="Bagalkot" && p.district==="Bagalkote"));
   const withImage=places.find(p=>p.image_url);
   const image=withImage?.image_url || 'h_c_pride.png';
   const count=places.length;
   const note=withImage?`Featured: ${safe(withImage.name)}`:(count?`${count} historical place record${count===1?'':'s'}`:'Heritage collection coming soon');
   return `<a class="district-row" href="district.html?district=${encodeURIComponent(district)}"><img src="${safe(image)}" alt="${safe(district)} heritage" loading="lazy" onerror="this.src='h_c_pride.png'"><div class="district-row-content"><span class="card-tag">DISTRICT ${String(i+1).padStart(2,'0')}</span><h2>${safe(district)}</h2><p>${note}</p><span class="text-link">View historical places →</span></div><span class="district-arrow">→</span></a>`;
 }).join('');
 list.innerHTML=rows;
 const search=document.getElementById('districtSearch');
 const filter=document.getElementById('districtCountFilter');
 function applyFilter(){
  const q=search.value.toLowerCase().trim();
  const availability=filter.value;
  Array.from(list.children).forEach((row,index)=>{
   const district=KARNATAKA_DISTRICTS[index];
   const placeCount=records.filter(p=>p.district===district||(district==="Bagalkot"&&p.district==="Bagalkote")).length;
   const matchesText=`${district} ${row.textContent}`.toLowerCase().includes(q);
   const matchesAvailability=!availability||(availability==="with"?placeCount>0:placeCount===0);
   row.hidden=!matchesText||!matchesAvailability;
  });
 }
 search.addEventListener('input',applyFilter);filter.addEventListener('change',applyFilter);
}
loadDistricts();
