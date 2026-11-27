(async function () {
  if (!window.supabaseClient) return;
  const [{ count: placeCount, error: placeError }, { count: cultureCount, error: cultureError }] = await Promise.all([
    supabaseClient.from("heritage_places").select("id", { count:"exact", head:true }).eq("is_approved", true),
    supabaseClient.from("heritage_places").select("id", { count:"exact", head:true }).eq("is_approved", true).in("category", ["Cultural", "Traditional"])
  ]);
  if (!placeError && typeof placeCount === "number") document.getElementById("placeStat").textContent = placeCount;
  if (!cultureError && typeof cultureCount === "number") document.getElementById("cultureStat").textContent = cultureCount;
})();
