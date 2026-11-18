
const SUPABASE_URL = "https://lsiojivuoalpywimdxiy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_DS-LOkuisc0NDAVItn58Vw_6uSu3wdf";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

const districtSelect = document.getElementById("districtSelect");
const searchInput = document.getElementById("searchInput");
const languageBtn = document.getElementById("languageBtn");

let currentLanguage = "en";
let heritageData = [];

const sections = [
    { category: "Historical", elementId: "historicalGrid" },
    { category: "Cultural", elementId: "culturalGrid" },
    { category: "Traditional", elementId: "traditionalGrid" }
];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getText(english, kannada) {
    if (currentLanguage === "kn" && kannada) {
        return kannada;
    }

    return english || "";
}

function getCategoryLabel(category) {
    const labels = {
        Historical: { en: "Historical Place", kn: "ಐತಿಹಾಸಿಕ ಸ್ಥಳ" },
        Cultural: { en: "Culture", kn: "ಸಂಸ್ಕೃತಿ" },
        Traditional: { en: "Traditional Heritage", kn: "ಸಾಂಪ್ರದಾಯಿಕ ಪರಂಪರೆ" }
    };

    const label = labels[category] || labels.Historical;
    return currentLanguage === "kn" ? label.kn : label.en;
}

function renderCards() {
    const selectedDistrict = districtSelect.value;
    const searchText = searchInput.value.trim().toLowerCase();

    sections.forEach(section => {
        const container = document.getElementById(section.elementId);

        const filtered = heritageData.filter(item => {
            const districtMatches =
                selectedDistrict === "All" ||
                item.district === selectedDistrict;

            const categoryMatches =
                item.category.toLowerCase() === section.category.toLowerCase();

            const searchableText = [
                item.name,
                item.name_kn,
                item.district,
                item.description,
                item.description_kn
            ].join(" ").toLowerCase();

            return districtMatches &&
                categoryMatches &&
                searchableText.includes(searchText);
        });

        if (filtered.length === 0) {
            container.innerHTML =
                `<p class="empty-message">${
                    currentLanguage === "kn"
                        ? "ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
                        : "No matching records found."
                }</p>`;
            return;
        }

        container.innerHTML = filtered.map(item => {
            const name = getText(item.name, item.name_kn);
            const description = getText(
                item.description,
                item.description_kn
            );

            const image = item.image_url
                ? `<img src="${escapeHTML(item.image_url)}"
                        alt="${escapeHTML(name)}"
                        loading="lazy"
                        onerror="this.style.display='none'">`
                : "";

            const mapUrl = item.latitude != null && item.longitude != null
                ? `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + " " + item.district + " Karnataka")}`;

            const mapButton = section.category === "Historical"
                ? `<a class="primary-btn"
                      href="${mapUrl}"
                      target="_blank"
                      rel="noopener noreferrer">${
                          currentLanguage === "kn"
                              ? "ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ"
                              : "View on Maps"
                      }</a>`
                : "";

            return `
                <article class="heritage-card"
         onclick="openHeritageDetails(${item.id})"
         style="cursor: pointer;">
                    ${image}
                    <div class="card-content">
                        <span class="card-tag">
                            ${escapeHTML(getCategoryLabel(item.category))}
                        </span>
                        <h3>${escapeHTML(name)}</h3>
                        <p>${escapeHTML(description)}</p>
                        <p class="card-district">
                            ${escapeHTML(item.district)}
                            ${currentLanguage === "kn" ? " ಜಿಲ್ಲೆ" : " District"}
                        </p>
                        ${mapButton}
                    </div>
                </article>
            `;
        }).join("");
    });
}

async function loadHeritage() {
    const containers = sections.map(section =>
        document.getElementById(section.elementId)
    );

    containers.forEach(container => {
        container.innerHTML =
            '<p class="empty-message">Loading heritage records...</p>';
    });

    const { data, error } = await supabaseClient
        .from("heritage_places")
        .select("id, name, name_kn, district, category, description, description_kn, image_url, latitude, longitude")
        .eq("is_approved", true)
        .order("name");

    if (error) {
        console.error("Supabase error:", error);

        containers.forEach(container => {
            container.innerHTML =
                `<p class="empty-message">${
                    currentLanguage === "kn"
                        ? "ದಾಖಲೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ."
                        : "Could not load records. Check your Supabase connection and table permissions."
                }</p>`;
        });

        return;
    }

    heritageData = data || [];

    // Add districts from the database to the selector automatically.
    const existingDistricts = new Set(
        Array.from(districtSelect.options).map(option => option.value)
    );

    const districts = [...new Set(
        heritageData.map(item => item.district).filter(Boolean)
    )].sort();

    districts.forEach(district => {
        if (!existingDistricts.has(district)) {
            const option = document.createElement("option");
            option.value = district;
            option.textContent = district;
            districtSelect.appendChild(option);
        }
    });

    renderCards();
}

function changeLanguage() {
    currentLanguage = currentLanguage === "en" ? "kn" : "en";

    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-en][data-kn]").forEach(element => {
        element.textContent = element.dataset[currentLanguage];
    });

    languageBtn.textContent =
        currentLanguage === "en" ? "ಕನ್ನಡ" : "English";

    searchInput.placeholder =
        currentLanguage === "en"
            ? "Search heritage..."
            : "ಪರಂಪರೆಯನ್ನು ಹುಡುಕಿ...";

    districtSelect.options[0].textContent =
        currentLanguage === "en"
            ? "All Districts"
            : "ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು";

    renderCards();
}

districtSelect.addEventListener("change", renderCards);
searchInput.addEventListener("input", renderCards);
languageBtn.addEventListener("click", changeLanguage);

document.getElementById("artisanBtn").addEventListener("click", () => {
    alert("The artisan directory will be implemented in a later phase.");
});
function openHeritageDetails(id) {
    window.location.href = `details.html?id=${encodeURIComponent(id)}`;
}
loadHeritage();