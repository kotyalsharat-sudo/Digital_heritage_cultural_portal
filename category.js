const requestedCategory = new URLSearchParams(location.search).get("category") || "Cultural";
const category = requestedCategory === "Traditional" ? "Traditional" : "Cultural";
const isCulture = category === "Cultural";
const cultureItems = [...(window.PORTAL_CULTURE || [])];
const craftItems = [...(window.PORTAL_CRAFTS || [])];
let items = isCulture ? cultureItems : craftItems;
let dataWarning = requestedCategory !== category
  ? "category.unknown"
  : "";
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const localized = (english, kannada) => language.pick(english, kannada);

const title = document.getElementById("categoryTitle");
const intro = document.getElementById("categoryIntro");
const breadcrumb = document.getElementById("categoryBreadcrumb");
const listView = document.getElementById("categoryListView");
const detailView = document.getElementById("categoryDetail");
const grid = document.getElementById("categoryGrid");
const status = document.getElementById("categoryStatus");
const search = document.getElementById("categorySearch");
const typeFilter = document.getElementById("categoryType");
const regionFilter = document.getElementById("categoryRegion");
const entryId = new URLSearchParams(location.search).get("entry");

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const safeHttpsUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

const itemRegion = item => item.region || item.district || "Karnataka";
const localizedRegion = item => localized(item.region_kn || item.region || item.district || "Karnataka", item.region_kn || language.district(item.region || item.district || "Karnataka"));
const itemImage = item => safeHttpsUrl(item.image || item.image_url);
const itemSource = item => safeHttpsUrl(item.source || item.source_url);

function setCategoryHeader() {
  title.textContent = t(isCulture ? "category.culture" : "category.craft");
  intro.textContent = t(isCulture ? "category.cultureIntro" : "category.craftIntro");
  breadcrumb.textContent = title.textContent;
  document.title = `${title.textContent} | Heritage Karnataka`;
}
setCategoryHeader();

function localizedType(type) {
  const keys = {
    Festival: "category.festival",
    "Folk performance": "category.folkPerformance",
    "Traditional practice": "category.traditionalPractice"
  };
  return keys[type] ? t(keys[type]) : type;
}

function showStatus(message) {
  status.hidden = !message;
  status.textContent = message;
}

function imageMarkup(item, detail = false) {
  const image = itemImage(item);
  if (!image) {
    return `<div class="culture-image-fallback" role="img" aria-label="${escapeHtml(t("category.noPhoto"))}"><span>${escapeHtml(t("category.noPhoto"))}</span></div>`;
  }
  const alt = item.image_alt || `${localized(item.name, item.name_kn)} in ${localizedRegion(item)}`;
  const source = safeHttpsUrl(item.image_source || item.source || item.source_url);
  const attribution = item.credit && item.license
    ? `${item.credit} · ${item.license}`
    : t("category.sourceAttribution");
  const caption = item.image_caption ? `<span>${escapeHtml(item.image_caption)}</span>` : "";
  const credit = source
    ? `<a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(attribution)}</a>`
    : escapeHtml(attribution);
  const unavailable = JSON.stringify(t("category.photoUnavailable"));
  const img = `<img class="${detail ? "culture-detail-image" : "culture-card-image"}" src="${escapeHtml(image)}" alt="${escapeHtml(alt)}" ${detail ? "" : 'loading="lazy"'} onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'culture-image-fallback',textContent:${unavailable}}))">`;
  return detail
    ? `<figure class="culture-detail-figure">${img}<figcaption>${caption}${caption ? "<br>" : ""}${credit}</figcaption></figure>`
    : `<figure class="culture-card-figure">${img}${caption || source ? `<figcaption>${caption}${caption ? "<br>" : ""}${credit}</figcaption>` : ""}</figure>`;
}

function renderEntry(item) {
  const source = itemSource(item);
  const detailTitle = localized(item.name, item.name_kn);
  const detailText = localized(item.description || "A detailed description has not yet been added.", item.description_kn);
  const significance = item.significance || "";
  const history = item.history || "";
  const techniques = item.techniques || "";
  const artisanNote = !isCulture
    ? item.artisan_note || t("category.noArtisan")
    : "";
  detailView.innerHTML = `
    <a class="culture-back-link" href="category.html?category=${encodeURIComponent(category)}">${escapeHtml(t("category.back", { title: title.textContent }))}</a>
    ${imageMarkup(item, true)}
    <div class="culture-detail-copy">
      <p class="eyebrow">${escapeHtml(item.type ? localizedType(item.type) : t(isCulture ? "category.culturalTradition" : "category.traditionalCraft"))}</p>
      <h2 id="detailTitle">${escapeHtml(detailTitle)}</h2>
      <p class="culture-region">${escapeHtml(localizedRegion(item))}</p>
      <h3>${escapeHtml(t("category.about"))}</h3>
      <p>${escapeHtml(detailText)}</p>
      ${significance ? `<h3>${escapeHtml(t("category.significance"))}</h3><p>${escapeHtml(significance)}</p>` : ""}
      ${history ? `<h3>${escapeHtml(t("category.history"))}</h3><p>${escapeHtml(history)}</p>` : ""}
      ${techniques ? `<h3>${escapeHtml(t("category.techniques"))}</h3><p>${escapeHtml(techniques)}</p>` : ""}
      ${artisanNote ? `<h3>${escapeHtml(t("category.artisans"))}</h3><p>${escapeHtml(artisanNote)}</p>` : ""}
      ${source ? `<p class="culture-source"><a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t("category.source"))}</a></p>` : `<p class="culture-source">${escapeHtml(t("category.noSource"))}</p>`}
    </div>`;
  listView.hidden = true;
  detailView.hidden = false;
  breadcrumb.textContent = detailTitle;
  document.title = `${detailTitle} | Heritage Karnataka`;
}

function renderList() {
  const query = search.value.trim().toLocaleLowerCase();
  const selectedType = typeFilter.value;
  const selectedRegion = regionFilter.value;
  const filtered = items.filter(item => {
    const searchable = `${item.name} ${item.name_kn || ""} ${item.description || ""} ${item.description_kn || ""} ${item.significance || ""} ${item.type || ""} ${itemRegion(item)} ${language.district(itemRegion(item))}`.toLocaleLowerCase();
    return (!query || searchable.includes(query))
      && (!selectedType || item.type === selectedType)
      && (!selectedRegion || itemRegion(item) === selectedRegion);
  });

  if (!filtered.length) {
    grid.innerHTML = "";
    showStatus(dataWarning ? t(dataWarning) : t("category.noMatches"));
    return;
  }

  showStatus(dataWarning ? t(dataWarning) : "");
  grid.innerHTML = filtered.map(item => {
    const href = `category.html?category=${encodeURIComponent(category)}&entry=${encodeURIComponent(item.id)}`;
    const source = itemSource(item);
    return `<article class="culture-card">
      ${imageMarkup(item)}
      <div class="culture-card-copy">
        <span class="card-tag">${escapeHtml(item.type ? localizedType(item.type) : t(isCulture ? "category.culturalTradition" : "category.traditionalCraft"))}</span>
        <h2>${escapeHtml(localized(item.name, item.name_kn))}</h2>
        <p class="culture-region">${escapeHtml(localizedRegion(item))}</p>
        <p>${escapeHtml(localized(item.description || "A detailed description has not yet been added.", item.description_kn))}</p>
        <div class="culture-card-links">
          <a class="text-link" href="${href}">${escapeHtml(t("category.explore"))}</a>
          ${source ? `<a class="culture-source-link" href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t("category.sourceShort"))}</a>` : ""}
        </div>
      </div>
    </article>`;
  }).join("");
}

function updateFilters() {
  const selectedType = typeFilter.value;
  const selectedRegion = regionFilter.value;
  typeFilter.replaceChildren(new Option(t("category.allTypes"), ""));
  regionFilter.replaceChildren(new Option(t("category.allRegions"), ""));
  const types = [...new Set(items.map(item => item.type).filter(Boolean))].sort();
  const regions = [...new Set(items.map(itemRegion))].sort();
  types.forEach(value => typeFilter.add(new Option(localizedType(value), value)));
  regions.forEach(value => regionFilter.add(new Option(language.district(value), value)));
  typeFilter.value = selectedType;
  regionFilter.value = selectedRegion;
}

function mergeLiveCulture(rows) {
  const mapped = rows.map(row => {
    const curated = cultureItems.find(item => item.name.toLocaleLowerCase() === String(row.name).toLocaleLowerCase());
    if (curated) {
      return {
        ...curated,
        district: row.district || curated.district,
        description: row.description || curated.description,
        description_kn: row.description_kn || curated.description_kn,
        significance: row.significance || curated.significance,
        type: row.type || curated.type,
        image: safeHttpsUrl(row.image_url) || curated.image,
        source: safeHttpsUrl(row.source_url) || curated.source
      };
    }
    return {
      id: `culture-${row.id}`,
      name: row.name,
      name_kn: row.name_kn,
      description_kn: row.description_kn,
      district: row.district,
      region: row.district,
      description: row.description,
      significance: row.significance,
      type: row.type,
      image: safeHttpsUrl(row.image_url),
      source: safeHttpsUrl(row.source_url)
    };
  });
  const liveNames = new Set(mapped.map(item => item.name.toLocaleLowerCase()));
  return [...mapped, ...cultureItems.filter(item => !liveNames.has(item.name.toLocaleLowerCase()))];
}

function mergeLiveCrafts(rows) {
  const mapped = rows.map(row => {
    const curated = craftItems.find(item => item.name.toLocaleLowerCase() === String(row.name).toLocaleLowerCase());
    if (curated) {
      return {
        ...curated,
        district: row.district || curated.district,
        description: row.description || curated.description,
        description_kn: row.description_kn || curated.description_kn,
        history: row.history || curated.history,
        techniques: row.techniques || curated.techniques,
        image: safeHttpsUrl(row.image_url) || curated.image,
        source: safeHttpsUrl(row.source_url) || curated.source
      };
    }
    return {
      id: `craft-${row.id}`,
      name: row.name,
      name_kn: row.name_kn,
      description_kn: row.description_kn,
      district: row.district,
      description: row.description,
      history: row.history,
      techniques: row.techniques,
      image: safeHttpsUrl(row.image_url),
      source: safeHttpsUrl(row.source_url)
    };
  });
  const liveNames = new Set(mapped.map(item => item.name.toLocaleLowerCase()));
  return [...mapped, ...craftItems.filter(item => !liveNames.has(item.name.toLocaleLowerCase()))];
}

async function loadApprovedCulture() {
  if (!isCulture || window.PORTAL_MODERATION_SCHEMA_READY !== true) return;
  const { data, error } = await supabaseClient
    .from("cultural_entries")
    .select("id,name,name_kn,district,description,description_kn,significance,type,image_url,source_url")
    .eq("status", "approved")
    .order("name");
  if (error) {
    console.error("Approved cultural entries could not be loaded:", error);
    dataWarning = "category.liveFailedCulture";
    return;
  }
  items = mergeLiveCulture(data || []);
}

async function loadApprovedCrafts() {
  if (isCulture || window.PORTAL_MODERATION_SCHEMA_READY !== true) return;
  const { data, error } = await supabaseClient
    .from("craft_entries")
    .select("id,name,name_kn,district,description,description_kn,history,techniques,image_url,source_url")
    .eq("status", "approved")
    .order("name");
  if (error) {
    console.error("Approved craft entries could not be loaded:", error);
    dataWarning = "category.liveFailedCraft";
    return;
  }
  items = mergeLiveCrafts(data || []);
}

async function initialize() {
  await Promise.all([loadApprovedCulture(), loadApprovedCrafts()]);
  if (entryId) {
    const entry = items.find(item => String(item.id) === entryId);
    if (entry) {
      renderEntry(entry);
      return;
    }
    dataWarning = "category.unavailable";
  }
  updateFilters();
  renderList();
}

search.addEventListener("input", renderList);
typeFilter.addEventListener("change", renderList);
regionFilter.addEventListener("change", renderList);
document.addEventListener("heritage-language-change", () => {
  setCategoryHeader();
  updateFilters();
  if (entryId && !detailView.hidden) {
    const entry = items.find(item => String(item.id) === entryId);
    if (entry) renderEntry(entry);
  } else {
    renderList();
  }
});
initialize();
