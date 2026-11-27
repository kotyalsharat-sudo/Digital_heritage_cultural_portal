const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const localized = (english, kannada) => language.pick(english, kannada);
let featuredPlaceRecords = null;
let featuredProducts = null;

function culturalTypeLabel(type) {
  const keys = {
    Festival: "category.festival",
    "Folk performance": "category.folkPerformance",
    "Traditional practice": "category.traditionalPractice"
  };
  return keys[type] ? t(keys[type]) : type || t("category.culturalTradition");
}

function cardImage(src, alt, source, credit, license) {
  return src
    ? `<figure class="image-frame"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" onerror="this.closest('.image-frame').classList.add('image-unavailable');this.remove()"><figcaption><a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit)} · ${escapeHtml(license)}</a></figcaption></figure>`
    : `<div class="image-unavailable" role="img" aria-label="${escapeHtml(t("districts.photoPending"))}"><span>${escapeHtml(t("districts.photoPending"))}</span></div>`;
}

function renderCultureCards(items) {
  const grid = document.getElementById("cultureHighlights");
  grid.innerHTML = items.slice(0, 3).map(item => {
    const name = localized(item.name, item.name_kn);
    const region = language.district(item.region || item.district || "Karnataka");
    const description = localized(item.description, item.description_kn);
    const image = item.image
      ? `<figure class="story-image"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.image_alt || name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'culture-image-fallback',textContent:${JSON.stringify(t("category.photoUnavailable"))}}))">${item.image_source
        ? `<figcaption><a href="${escapeHtml(item.image_source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.credit || "Photographer")} · ${escapeHtml(item.license || "Licence details")}</a></figcaption>`
        : ""}</figure>`
      : `<div class="culture-image-fallback"><span>${escapeHtml(t("category.noPhoto"))}</span></div>`;
    const entryUrl = `category.html?category=Cultural&entry=${encodeURIComponent(item.id)}`;
    return `<article class="story-card">${image}<span class="card-tag">${escapeHtml(culturalTypeLabel(item.type))}</span><h3>${escapeHtml(name)}</h3><p class="card-district">${escapeHtml(region)}</p><p>${escapeHtml(description)}</p><p class="story-significance">${escapeHtml(item.significance || "")}</p><a class="text-link" href="${entryUrl}">${escapeHtml(t("category.explore"))}</a>${item.source ? `<a class="culture-source-link" href="${escapeHtml(item.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t("category.sourceShort"))}</a>` : ""}</article>`;
  }).join("");
}

function renderCraftCards(items) {
  document.getElementById("craftHighlights").innerHTML = items.slice(0, 4).map(item => {
    const district = language.district(item.district || "Karnataka");
    return `<a class="craft-chip" href="category.html?category=Traditional&entry=${encodeURIComponent(item.id)}"><span>${escapeHtml(district)}</span><h3>${escapeHtml(localized(item.name, item.name_kn))}</h3><p>${escapeHtml(localized(item.description, item.description_kn))}</p></a>`;
  }).join("");
}

function renderDistrictPreview() {
  const media = window.HERITAGE_MEDIA || {};
  const teaserDistricts = ["Belagavi", "Bengaluru Rural", "Chitradurga"];
  document.getElementById("districtPreview").innerHTML = teaserDistricts.filter(district => media[district]).map(district => {
    const asset = media[district];
    return `<a class="district-preview-card" href="district.html?district=${encodeURIComponent(district)}"><img src="${escapeHtml(asset.image)}" alt="${escapeHtml(asset.place)} in ${escapeHtml(language.district(district))}" loading="lazy" onerror="this.closest('.district-preview-card').classList.add('image-unavailable');this.remove()"><span>${escapeHtml(language.district(district))}</span></a>`;
  }).join("");
}

function renderFeaturedPlaces() {
  const grid = document.getElementById("featuredPlaces");
  if (featuredPlaceRecords === null) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("places.loading"))}</p>`;
    return;
  }
  if (featuredPlaceRecords === false) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("places.failed"))}</p>`;
    return;
  }
  const media = window.HERITAGE_MEDIA || {};
  const featuredDistricts = ["Ballari", "Bidar", "Chikkamagaluru"];
  const featured = featuredDistricts.map(district => {
    const asset = media[district];
    const record = featuredPlaceRecords.find(item => item.name.toLowerCase().includes(asset.place.toLowerCase())
      || asset.place.toLowerCase().includes(item.name.toLowerCase()));
    return record ? { ...record, asset } : null;
  }).filter(Boolean);
  if (!featured.length) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("places.empty"))}</p>`;
    return;
  }
  grid.innerHTML = featured.map(place => {
    const name = localized(place.name, place.name_kn);
    const district = language.district(place.district);
    const description = localized(place.description || t("places.cardFallback"), place.description_kn);
    return `<article class="feature-card">${cardImage(place.image_url || place.asset.image, `${name}, ${district}`, place.asset.source, place.asset.credit, place.asset.license)}
      <div class="card-content"><span class="card-tag">${escapeHtml(district)}</span><h3>${escapeHtml(name)}</h3><p>${escapeHtml(description)}</p>
      <a class="text-link" href="details.html?id=${encodeURIComponent(place.id)}">${escapeHtml(t("places.discover"))}</a></div></article>`;
  }).join("");
}

async function loadFeaturedPlaces() {
  const { data, error } = await supabaseClient.from("heritage_places")
    .select("id,name,name_kn,district,description,description_kn,image_url")
    .eq("is_approved", true)
    .eq("category", "Historical")
    .order("name")
    .limit(100);
  if (error) {
    console.error("Approved heritage places could not be loaded:", error);
    featuredPlaceRecords = false;
    renderFeaturedPlaces();
    return;
  }
  featuredPlaceRecords = data || [];
  renderFeaturedPlaces();
}

function renderFeaturedProducts() {
  const grid = document.getElementById("featuredProducts");
  if (!featuredProducts) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("products.schemaPending"))}</p>`;
    return;
  }
  if (featuredProducts.state === "error") {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("products.catalogPending"))}</p>`;
    return;
  }
  if (!featuredProducts.items.length) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("products.none"))}</p>`;
    return;
  }
  grid.innerHTML = featuredProducts.items.map(item => `<article class="feature-card">${item.image
    ? `<img class="feature-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">`
    : `<div class="image-unavailable"><span>${escapeHtml(t("artisan.noPhoto"))}</span></div>`}
    <div class="card-content"><span class="card-tag">${escapeHtml(item.craft_category)}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p></div></article>`).join("");
}

async function loadFeaturedProducts() {
  if (window.PORTAL_MODERATION_SCHEMA_READY !== true) {
    featuredProducts = null;
    renderFeaturedProducts();
    return;
  }
  const { data, error } = await supabaseClient.from("artisan_products")
    .select("id,name,description,craft_category,artisan_id,image_path,status")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(3);
  if (error) {
    console.error("Approved artisan work could not be loaded:", error);
    featuredProducts = { state: "error", items: [] };
    renderFeaturedProducts();
    return;
  }
  const items = await Promise.all((data || []).map(async item => {
    let image = "";
    if (item.image_path) {
      const { data: signed, error: signError } = await supabaseClient.storage.from("artisan-work").createSignedUrl(item.image_path, 3600);
      if (signError) console.error("Could not create a featured product image URL:", signError);
      else image = signed.signedUrl;
    }
    return { ...item, image };
  }));
  featuredProducts = { state: "ready", items };
  renderFeaturedProducts();
}

async function loadStats() {
  const { count: placeCount, error: placeError } = await supabaseClient.from("heritage_places")
    .select("id", { count: "exact", head: true })
    .eq("is_approved", true);
  if (!placeError && typeof placeCount === "number") document.getElementById("placeStat").textContent = placeCount;
  if (window.PORTAL_MODERATION_SCHEMA_READY !== true) return;
  const { count: artisanCount, error: artisanError } = await supabaseClient.from("approved_artisan_profiles")
    .select("id", { count: "exact", head: true });
  if (!artisanError && typeof artisanCount === "number") document.getElementById("artisanStat").textContent = artisanCount;
  const [culture, crafts] = await Promise.all([
    supabaseClient.from("cultural_entries").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabaseClient.from("craft_entries").select("id", { count: "exact", head: true }).eq("status", "approved")
  ]);
  if (!culture.error && !crafts.error && typeof culture.count === "number" && typeof crafts.count === "number") {
    document.getElementById("cultureStat").textContent = culture.count + crafts.count;
  }
}

function renderLocalizedHomeContent() {
  renderDistrictPreview();
  renderCultureCards(window.PORTAL_CULTURE || []);
  renderCraftCards(window.PORTAL_CRAFTS || []);
  renderFeaturedPlaces();
  renderFeaturedProducts();
}

document.addEventListener("heritage-language-change", renderLocalizedHomeContent);
renderLocalizedHomeContent();
Promise.all([loadFeaturedPlaces(), loadFeaturedProducts(), loadStats()]);
