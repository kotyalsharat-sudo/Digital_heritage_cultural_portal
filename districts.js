const KARNATAKA_DISTRICTS = ["Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"];
const list = document.getElementById("districtList");
const search = document.getElementById("districtSearch");
const availability = document.getElementById("districtCountFilter");
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const safeDistrict = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const normalizeDistrict = name => name === "Bagalkote" ? "Bagalkot" : name;
let records = [];
let loadFailed = false;

function renderDistricts() {
  const status = document.getElementById("districtStatus");
  if (loadFailed) {
    status.hidden = false;
    status.textContent = t("districts.failed");
  }
  const media = window.HERITAGE_MEDIA || {};
  list.innerHTML = KARNATAKA_DISTRICTS.map((district, index) => {
    const places = records.filter(place => normalizeDistrict(place.district) === district);
    const featured = places.find(place => place.image_url);
    const asset = media[district];
    const image = featured?.image_url || asset?.image;
    const featuredName = featured ? language.pick(featured.name, featured.name_kn) : asset?.place;
    const imageLabel = featured?.image_url ? t("districts.featured") : t("districts.landmark");
    const detail = places.length
      ? t(places.length === 1 ? "districts.countOne" : "districts.countMany", { count: places.length })
      : t("districts.noRecords");
    const photoUnavailable = JSON.stringify(t("category.photoUnavailable"));
    const mediaBlock = image
      ? `<img src="${safeDistrict(image)}" alt="${safeDistrict(featuredName || language.district(district))} in ${safeDistrict(language.district(district))}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'district-photo-unverified',textContent:${photoUnavailable}}))">`
      : `<div class="district-photo-unverified" role="img" aria-label="${safeDistrict(t("districts.photoPending"))}"><span>${safeDistrict(t("districts.photoPending"))}</span></div>`;
    const searchText = `${district} ${language.district(district)} ${places.map(place => `${place.name} ${place.name_kn || ""}`).join(" ")}`;
    return `<a class="district-row" href="district.html?district=${encodeURIComponent(district)}" data-search-text="${safeDistrict(searchText.toLocaleLowerCase())}">
      <div class="district-row-media">${mediaBlock}</div>
      <div class="district-row-content"><span class="card-tag">${safeDistrict(t("districts.number", { number: String(index + 1).padStart(2, "0") }))}</span>
      <h2>${safeDistrict(language.district(district))}</h2><p>${safeDistrict(detail)}</p>
      ${featuredName ? `<p class="district-featured-name">${safeDistrict(imageLabel)}: ${safeDistrict(featuredName)}</p>` : ""}
      <span class="text-link">${safeDistrict(t("districts.view"))}</span></div><span class="district-arrow" aria-hidden="true">→</span></a>`;
  }).join("");
  applyFilters();
}

function applyFilters() {
  const query = search.value.toLocaleLowerCase().trim();
  list.querySelectorAll(".district-row").forEach((row, index) => {
    const count = records.filter(place => normalizeDistrict(place.district) === KARNATAKA_DISTRICTS[index]).length;
    const matchesSearch = row.dataset.searchText.includes(query);
    const matchesAvailability = !availability.value
      || (availability.value === "with" ? count > 0 : count === 0);
    row.hidden = !matchesSearch || !matchesAvailability;
  });
}

async function loadDistricts() {
  const { data, error } = await supabaseClient.from("heritage_places")
    .select("district,name,name_kn,image_url")
    .eq("is_approved", true)
    .eq("category", "Historical")
    .order("name")
    .limit(500);
  if (error) {
    console.error("District record counts could not be loaded:", error);
    loadFailed = true;
  } else {
    records = data || [];
  }
  renderDistricts();
}

search.addEventListener("input", applyFilters);
availability.addEventListener("change", applyFilters);
document.addEventListener("heritage-language-change", renderDistricts);
loadDistricts();
