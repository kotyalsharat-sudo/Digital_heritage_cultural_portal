const recordId = new URLSearchParams(location.search).get("id");
const statusElement = document.getElementById("detailStatus");
const contentElement = document.getElementById("detailContent");
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const localized = (english, kannada) => language.pick(english, kannada);
const escapeText = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const validHttpsUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};
let record = null;
let detailStatusKey = "detail.loading";

function setDetailsStatus(key) {
  detailStatusKey = key;
  statusElement.textContent = t(key);
}

function renderDetails() {
  if (!record) return;
  const name = localized(record.name, record.name_kn);
  const description = localized(record.description || t("detail.backgroundMissing"), record.description_kn);
  const canonicalDistrict = record.district === "Bagalkote" ? "Bagalkot" : record.district;
  const district = language.district(canonicalDistrict);
  const coordinatesPresent = record.latitude !== null && record.latitude !== undefined
    && record.longitude !== null && record.longitude !== undefined
    && Number.isFinite(Number(record.latitude)) && Number.isFinite(Number(record.longitude));
  const mapUrl = coordinatesPresent
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${record.latitude},${record.longitude}`)}`
    : "";
  const media = (window.HERITAGE_MEDIA || {})[canonicalDistrict];
  const landmark = media?.record || media?.place || "";
  const relevantMedia = media && (record.name.toLowerCase().includes(landmark.toLowerCase())
    || landmark.toLowerCase().includes(record.name.toLowerCase())) ? media : null;
  const imageUrl = validHttpsUrl(record.image_url) || relevantMedia?.image || "";
  const sourceUrl = validHttpsUrl(record.source_url);
  const locationText = mapUrl ? `${record.latitude}, ${record.longitude}` : t("detail.coordinatesMissing");
  const category = record.category === "Historical" ? t("district.historical") : record.category || t("category.culturalTradition");
  document.title = `${name} | Heritage Karnataka`;
  statusElement.hidden = true;
  contentElement.innerHTML = `
    <article class="detail-article">
      <nav class="breadcrumbs" aria-label="${escapeText(t("nav.breadcrumb"))}">
        <a href="index.html">${escapeText(t("detail.backHome"))}</a> /
        <a href="districts.html">${escapeText(t("detail.backDistricts"))}</a> /
        <a href="district.html?district=${encodeURIComponent(canonicalDistrict)}">${escapeText(district)}</a> /
        <span>${escapeText(name)}</span>
      </nav>
      <p class="eyebrow">${escapeText(category)}</p>
      <h1>${escapeText(name)}</h1>
      <p class="detail-location">${escapeText(t("detail.location", { district, coordinates: locationText }))}</p>
      ${imageUrl
        ? `<figure class="detail-figure"><img class="detail-image" src="${escapeText(imageUrl)}" alt="${escapeText(name)}" onerror="this.closest('figure').classList.add('image-unavailable');this.remove()"><figcaption>${relevantMedia
          ? `<a href="${escapeText(relevantMedia.source)}" target="_blank" rel="noopener noreferrer">${escapeText(relevantMedia.credit)} · ${escapeText(relevantMedia.license)} · ${escapeText(t("detail.provisional"))}</a>`
          : sourceUrl
            ? `<a href="${escapeText(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeText(t("detail.sourceImage"))}</a>`
            : escapeText(t("detail.photoCreditMissing"))}</figcaption></figure>`
        : `<div class="detail-image-empty" role="status">${escapeText(t("detail.noPhoto"))}</div>`}
      <section class="detail-copy"><h2>${escapeText(t("detail.background"))}</h2><p>${escapeText(description)}</p>
      <h2>${escapeText(t("detail.significance"))}</h2><p>${escapeText(t("detail.significanceMissing"))}</p></section>
      <div class="detail-actions">${mapUrl
        ? `<a class="primary-btn" href="${mapUrl}" target="_blank" rel="noopener noreferrer">${escapeText(t("detail.openMap"))}</a>`
        : `<span class="coordinates-note">${escapeText(t("detail.mapWithheld"))}</span>`}
        <a class="language-btn" href="district.html?district=${encodeURIComponent(canonicalDistrict)}">${escapeText(t("detail.moreDistrict", { district }))}</a>
      </div>
    </article>`;
}

async function loadDetails() {
  if (!recordId) {
    setDetailsStatus("detail.notSelected");
    return;
  }
  const { data, error } = await supabaseClient.from("heritage_places")
    .select("name,name_kn,district,category,description,description_kn,image_url,latitude,longitude,source_url")
    .eq("id", recordId)
    .eq("is_approved", true)
    .maybeSingle();
  if (error) {
    console.error("Could not load this heritage place:", error);
    setDetailsStatus("detail.failed");
    return;
  }
  if (!data) {
    setDetailsStatus("detail.notFound");
    return;
  }
  record = data;
  renderDetails();
}

document.addEventListener("heritage-language-change", () => {
  if (record) renderDetails();
  else statusElement.textContent = t(detailStatusKey);
});
loadDetails();
