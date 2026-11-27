const params = new URLSearchParams(location.search);
const requestedDistrict = params.get("district");
const districtName = requestedDistrict === "Bagalkote" ? "Bagalkot" : requestedDistrict;
const title = document.getElementById("districtTitle");
const intro = document.getElementById("districtIntro");
const breadcrumb = document.getElementById("districtBreadcrumb");
const grid = document.getElementById("placeGrid");
const categoryFilter = document.getElementById("placeCategoryFilter");
const search = document.getElementById("placeSearch");
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const localized = (english, kannada) => language.pick(english, kannada);
const safePlace = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const safeWebUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};
let places = [];
let loadFailed = false;
let loadFinished = false;

function renderHeader() {
  const district = language.district(districtName || "");
  breadcrumb.textContent = district || t("district.breadcrumb");
  if (!districtName) {
    title.textContent = t("district.noSelection");
    intro.textContent = "";
    grid.innerHTML = `<p class="empty-message">${safePlace(t("district.return"))}</p>`;
    return;
  }
  title.textContent = district;
  intro.textContent = t("district.introFor", { district });
  renderPlaces();
}

function renderPlaces() {
  if (!loadFinished) {
    grid.innerHTML = `<p class="empty-message">${safePlace(t("district.loadingPlaces"))}</p>`;
    return;
  }
  if (loadFailed) {
    grid.innerHTML = "";
    return;
  }
  if (!places.length) {
    grid.innerHTML = `<p class="empty-message">${safePlace(t("district.none"))}</p>`;
    return;
  }
  const selectedCategory = categoryFilter.value;
  const query = search.value.toLocaleLowerCase().trim();
  const filtered = places.filter(place => {
    const searchable = `${place.name} ${place.name_kn || ""} ${place.description || ""} ${place.description_kn || ""} ${place.district}`.toLocaleLowerCase();
    return (!selectedCategory || place.category === selectedCategory) && (!query || searchable.includes(query));
  });
  if (!filtered.length) {
    grid.innerHTML = `<p class="empty-message">${safePlace(t("district.noMatches"))}</p>`;
    return;
  }
  const media = (window.HERITAGE_MEDIA || {})[districtName];
  grid.innerHTML = filtered.map(place => {
    const landmark = media?.record || media?.place || "";
    const relevantAsset = media && !media.districtPhotoOnly
      && (place.name.toLowerCase().includes(landmark.toLowerCase()) || landmark.toLowerCase().includes(place.name.toLowerCase()))
      ? media
      : null;
    const image = safeWebUrl(place.image_url) || relevantAsset?.image || "";
    const name = localized(place.name, place.name_kn);
    const description = localized(place.description || "Historical information has not yet been added.", place.description_kn);
    const imageAlt = safePlace(name);
    const photoUnavailable = JSON.stringify(t("category.photoUnavailable"));
    return `<article class="heritage-card">${image
      ? `<img src="${safePlace(image)}" alt="${imageAlt}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'district-photo-unverified',textContent:${photoUnavailable}}))">`
      : `<div class="district-photo-unverified"><span>${safePlace(t("districts.photoPending"))}</span></div>`}
      <div class="card-content"><span class="card-tag">${safePlace(place.category === "Historical" ? t("district.historical") : place.category)}</span>
      <h2>${safePlace(name)}</h2><p>${safePlace(description)}</p>
      <p class="card-district">${safePlace(language.district(place.district))}${language.get() === "kn" ? " ಜಿಲ್ಲೆ" : " District"}</p>
      <a class="primary-btn" href="details.html?id=${encodeURIComponent(place.id)}">${safePlace(t("district.viewDetails"))}</a></div></article>`;
  }).join("");
}

function updateCategoryOptions() {
  const selected = categoryFilter.value;
  categoryFilter.replaceChildren(new Option(t("district.allCategories"), ""));
  [...new Set(places.map(place => place.category).filter(Boolean))].sort().forEach(category => {
    categoryFilter.add(new Option(category === "Historical" ? t("district.historical") : category, category));
  });
  categoryFilter.value = selected;
}

async function loadPlaces() {
  if (!districtName) return;
  const districtValues = districtName === "Bagalkot" ? ["Bagalkot", "Bagalkote"] : [districtName];
  const { data, error } = await supabaseClient.from("heritage_places")
    .select("id,name,name_kn,district,category,description,description_kn,image_url,latitude,longitude")
    .eq("is_approved", true)
    .in("district", districtValues)
    .eq("category", "Historical")
    .order("name")
    .limit(200);
  if (error) {
    console.error("Historical places could not be loaded:", error);
    loadFailed = true;
    loadFinished = true;
    const status = document.getElementById("placeStatus");
    status.hidden = false;
    status.textContent = t("district.failed");
    grid.innerHTML = "";
    return;
  }
  places = data || [];
  loadFinished = true;
  updateCategoryOptions();
  renderPlaces();
}

search.addEventListener("input", renderPlaces);
categoryFilter.addEventListener("change", renderPlaces);
document.addEventListener("heritage-language-change", () => {
  renderHeader();
  if (districtName) {
    updateCategoryOptions();
    renderPlaces();
    if (loadFailed) document.getElementById("placeStatus").textContent = t("district.failed");
  }
});
renderHeader();
loadPlaces();
