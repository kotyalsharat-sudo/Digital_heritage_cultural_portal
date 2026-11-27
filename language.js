(function () {
  const translations = {
    en: {
      "nav.home":"Home","nav.explore":"Explore Heritage","nav.places":"Historical Places","nav.culture":"Culture & Festivals","nav.arts":"Arts & Crafts","nav.artisans":"Artisans",
      "home.eyebrow":"DISCOVER THE HERITAGE OF KARNATAKA","home.title":"Every Place Has a Story","home.description":"Explore Karnataka's historical places, vibrant culture, festivals, traditional arts and talented artisans.","home.cta":"Explore Heritage ↓",
      "home.exploreEyebrow":"EXPLORE KARNATAKA","home.exploreTitle":"Explore Our Heritage","home.exploreDescription":"Choose a category to discover the stories, places and people that make Karnataka unique.",
      "cards.places":"Explore forts, temples, palaces, monuments and archaeological sites across all 31 districts.","cards.placesLink":"Explore districts →","cards.culture":"Discover regional festivals, folk performances, music, dance and cultural celebrations.","cards.cultureLink":"Explore culture →","cards.arts":"Learn about handloom, wood carving, metal craft, pottery and traditional skills.","cards.artsLink":"Explore traditions →","cards.artisans":"Meet traditional makers and discover their work, stories and photographs.","cards.artisansLink":"Discover artisans →",
      "stats.districts":"Districts","stats.places":"Approved heritage places","stats.culture":"Culture & crafts","footer.tagline":"Preserving our past, inspiring our future."
    },
    kn: {
      "nav.home":"ಮುಖಪುಟ","nav.explore":"ಪರಂಪರೆಯನ್ನು ಅನ್ವೇಷಿಸಿ","nav.places":"ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳು","nav.culture":"ಸಂಸ್ಕೃತಿ ಮತ್ತು ಹಬ್ಬಗಳು","nav.arts":"ಕಲೆ ಮತ್ತು ಕರಕುಶಲ","nav.artisans":"ಕುಶಲಕರ್ಮಿಗಳು",
      "home.eyebrow":"ಕರ್ನಾಟಕದ ಪರಂಪರೆಯನ್ನು ಅನ್ವೇಷಿಸಿ","home.title":"ಪ್ರತಿಯೊಂದು ಸ್ಥಳಕ್ಕೂ ಒಂದು ಕಥೆಯಿದೆ","home.description":"ಕರ್ನಾಟಕದ ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳು, ವೈವಿಧ್ಯಮಯ ಸಂಸ್ಕೃತಿ, ಹಬ್ಬಗಳು, ಸಾಂಪ್ರದಾಯಿಕ ಕಲೆಗಳು ಮತ್ತು ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.","home.cta":"ಪರಂಪರೆಯನ್ನು ಅನ್ವೇಷಿಸಿ ↓",
      "home.exploreEyebrow":"ಕರ್ನಾಟಕವನ್ನು ಅನ್ವೇಷಿಸಿ","home.exploreTitle":"ನಮ್ಮ ಪರಂಪರೆಯನ್ನು ಅನ್ವೇಷಿಸಿ","home.exploreDescription":"ಕರ್ನಾಟಕದ ವೈಶಿಷ್ಟ್ಯವನ್ನು ತೋರಿಸುವ ಸ್ಥಳಗಳು, ಕಥೆಗಳು ಮತ್ತು ಜನರನ್ನು ತಿಳಿಯಲು ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      "cards.places":"ಎಲ್ಲಾ 31 ಜಿಲ್ಲೆಗಳ ಕೋಟೆಗಳು, ದೇವಾಲಯಗಳು, ಅರಮನೆಗಳು ಮತ್ತು ಪುರಾತತ್ವ ಸ್ಥಳಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.","cards.placesLink":"ಜಿಲ್ಲೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ →","cards.culture":"ಪ್ರಾದೇಶಿಕ ಹಬ್ಬಗಳು, ಜನಪದ ಪ್ರದರ್ಶನಗಳು, ಸಂಗೀತ, ನೃತ್ಯ ಮತ್ತು ಸಾಂಸ್ಕೃತಿಕ ಆಚರಣೆಗಳನ್ನು ತಿಳಿಯಿರಿ.","cards.cultureLink":"ಸಂಸ್ಕೃತಿಯನ್ನು ಅನ್ವೇಷಿಸಿ →","cards.arts":"ಕೈಮಗ್ಗ, ಮರದ ಕೆತ್ತನೆ, ಲೋಹದ ಕಲೆ, ಮಣ್ಣಿನ ಪಾತ್ರೆಗಳು ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಕೌಶಲ್ಯಗಳನ್ನು ತಿಳಿಯಿರಿ.","cards.artsLink":"ಸಾಂಪ್ರದಾಯಿಕ ಕಲೆಯನ್ನು ಅನ್ವೇಷಿಸಿ →","cards.artisans":"ಸಾಂಪ್ರದಾಯಿಕ ಕಲಾವಿದರನ್ನು ಮತ್ತು ಅವರ ಕೆಲಸ, ಕಥೆಗಳು ಹಾಗೂ ಛಾಯಾಚಿತ್ರಗಳನ್ನು ಪರಿಚಯಿಸಿಕೊಳ್ಳಿ.","cards.artisansLink":"ಕುಶಲಕರ್ಮಿಗಳನ್ನು ತಿಳಿಯಿರಿ →",
      "stats.districts":"ಜಿಲ್ಲೆಗಳು","stats.places":"ಅನುಮೋದಿತ ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳು","stats.culture":"ಸಂಸ್ಕೃತಿ ಮತ್ತು ಕರಕುಶಲ","footer.tagline":"ನಮ್ಮ verledenನ್ನು ಸಂರಕ್ಷಿಸಿ, ಭವಿಷ್ಯಕ್ಕೆ प्रेरಣೆಯಾಗಿ."
    }
  };
  let language = localStorage.getItem("heritage-language") || "en";
  function applyLanguage() {
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const text = translations[language][el.dataset.i18n];
      if (text) el.textContent = text;
    });
    const button = document.getElementById("languageBtn");
    if (button) {
      button.textContent = language === "en" ? "ಕನ್ನಡ" : "English";
      button.setAttribute("aria-label", language === "en" ? "Kannadaಗೆ ಬದಲಿಸಿ" : "Switch to English");
    }
  }
  window.HeritageLanguage = {
    apply: applyLanguage,
    get: () => language,
    set: next => { language = next === "kn" ? "kn" : "en"; localStorage.setItem("heritage-language", language); applyLanguage(); },
    translate: key => translations[language][key] || key
  };
  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage();
    document.getElementById("languageBtn")?.addEventListener("click", () => window.HeritageLanguage.set(language === "en" ? "kn" : "en"));
  });
})();
