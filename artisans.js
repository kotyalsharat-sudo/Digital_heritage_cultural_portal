const DISTRICTS = ["Bagalkot","Ballari","Belagavi","Bengaluru Rural","Bengaluru Urban","Bidar","Chamarajanagar","Chikkaballapura","Chikkamagaluru","Chitradurga","Dakshina Kannada","Davanagere","Dharwad","Gadag","Hassan","Haveri","Kalaburagi","Kodagu","Kolar","Koppal","Mandya","Mysuru","Raichur","Ramanagara","Shivamogga","Tumakuru","Udupi","Uttara Kannada","Vijayanagara","Vijayapura","Yadgir"];
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const language = window.HeritageLanguage;
const t = (key, values) => language.translate(key, values);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const schemaNotice = document.getElementById("schemaNotice");
const experience = document.getElementById("artisanExperience");
const districtFilter = document.getElementById("artisanDistrict");
const profileDistrict = document.getElementById("profileDistrict");
const profileCraft = document.getElementById("profileCraft");
const profileCraftOtherField = document.getElementById("profileCraftOtherField");
const productCategory = document.getElementById("productCategory");
const productCategoryOtherField = document.getElementById("productCategoryOtherField");
const productFieldset = document.getElementById("productFieldset");
let publicProfiles = [];
let currentUser = null;
let currentProfile = null;
let editingProduct = null;

function setStatus(element, message, type = "") {
  element.textContent = message;
  element.className = `status-message ${type}`;
  element.hidden = !message;
}

function showPublicStatus(message, type = "") {
  setStatus(document.getElementById("publicStatus"), message, type);
}

function showSubmissionStatus(message, type = "") {
  setStatus(document.getElementById("submissionStatus"), message, type);
}

function fillSelect(select, options, placeholder) {
  select.replaceChildren(new Option(placeholder, ""));
  options.forEach(option => select.add(new Option(option.label, option.value)));
}

function craftNames() {
  return (window.PORTAL_CRAFTS || []).map(item => item.name);
}

function initializeSelects() {
  const districtOptions = DISTRICTS.map(value => ({ value, label: language.district(value) }));
  const crafts = (window.PORTAL_CRAFTS || []).map(item => ({
    value: item.name,
    label: language.pick(item.name, item.name_kn)
  }));
  fillSelect(districtFilter, districtOptions, t("artisan.allDistricts"));
  fillSelect(profileDistrict, districtOptions, t("artisan.selectDistrict"));
  fillSelect(profileCraft, crafts, t("artisan.selectCraft"));
  profileCraft.add(new Option(t("artisan.otherCraft"), "__other__"));
  fillSelect(productCategory, crafts, t("artisan.selectCategory"));
  productCategory.add(new Option(t("artisan.otherCraft"), "__other__"));
}

function refreshSelectLabels() {
  const values = [districtFilter.value, profileDistrict.value, profileCraft.value, productCategory.value];
  initializeSelects();
  [districtFilter, profileDistrict, profileCraft, productCategory].forEach((select, index) => {
    select.value = values[index];
  });
  updateCustomCraft(profileCraft, profileCraftOtherField, document.getElementById("profileCraftOther"));
  updateCustomCraft(productCategory, productCategoryOtherField, document.getElementById("productCategoryOther"));
}

function selectedCraft(select, otherInput) {
  return select.value === "__other__" ? otherInput.value.trim() : select.value;
}

function updateCustomCraft(select, field, input) {
  const isOther = select.value === "__other__";
  field.hidden = !isOther;
  input.required = isOther;
  if (!isOther) input.value = "";
}

function setProductEligibility() {
  const approved = currentProfile?.status === "approved";
  productFieldset.disabled = !approved;
  document.getElementById("productRequirement").textContent = approved
    ? t("artisan.productRuleApproved")
    : t("artisan.productRule");
  if (!approved) resetProductForm();
}

async function signedImageUrl(path) {
  if (!path) return "";
  const { data, error } = await supabaseClient.storage.from("artisan-work").createSignedUrl(path, 3600);
  if (error) {
    console.error("Could not create an image preview URL:", error);
    return "";
  }
  return data.signedUrl;
}

function statusLabel(status) {
  if (status === "approved") return t("artisan.statusApproved");
  if (status === "rejected") return t("artisan.statusRejected");
  return t("artisan.statusPending");
}

async function renderProfiles() {
  const query = document.getElementById("artisanSearch").value.trim().toLocaleLowerCase();
  const district = districtFilter.value;
  const filtered = publicProfiles.filter(profile => (!district || profile.district === district)
    && (!query || `${profile.name} ${profile.craft} ${profile.description}`.toLocaleLowerCase().includes(query)));
  const grid = document.getElementById("artisanGrid");
  if (!filtered.length) {
    grid.innerHTML = `<p class="empty-message">${escapeHtml(t("artisan.noMatches"))}</p>`;
    return;
  }
  const cards = await Promise.all(filtered.map(async profile => {
    const image = await signedImageUrl(profile.image_path);
    return `<article class="artisan-card">${image
      ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(t("artisan.photoAlt", { name: profile.name }))}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'artisan-image-fallback',textContent:${JSON.stringify(t("artisan.photoUnavailable"))}}))">`
      : `<div class="artisan-image-fallback" role="img" aria-label="${escapeHtml(t("artisan.noPhoto"))}"><span>${escapeHtml(t("artisan.noPhoto"))}</span></div>`}
      <div><span class="card-tag">${escapeHtml(language.district(profile.district))}</span><h3>${escapeHtml(profile.name)}</h3><p><strong>${escapeHtml(profile.craft)}</strong></p><p>${escapeHtml(profile.description)}</p></div></article>`;
  }));
  grid.innerHTML = cards.join("");
}

async function loadPublicProfiles() {
  const { data, error } = await supabaseClient
    .from("approved_artisan_profiles")
    .select("name,district,craft,description,image_path")
    .order("name");
  if (error) {
    console.error("Approved artisan profiles could not be loaded:", error);
    showPublicStatus(t("artisan.profilesLoadFailed"), "error");
    document.getElementById("artisanGrid").innerHTML = "";
    return;
  }
  publicProfiles = data || [];
  showPublicStatus("");
  await renderProfiles();
}

function renderProfileStatus(profile) {
  if (!profile) {
    showSubmissionStatus(t("artisan.noApprovedProfile"));
    return;
  }
  const reason = profile.status === "rejected" && profile.rejection_reason;
  const note = profile.status === "approved"
    ? ` ${t("artisan.profileVisible")}`
    : profile.status === "rejected"
      ? ` ${t("artisan.updateResubmit")}`
      : "";
  showSubmissionStatus(`${statusLabel(profile.status)}.${note}${reason ? t("artisan.reason", { reason: profile.rejection_reason }) : ""}`, profile.status === "rejected" ? "error" : "success");
}

function fillProfileForm(profile) {
  document.getElementById("profileName").value = profile?.name || "";
  profileDistrict.value = profile?.district || "";
  const knownCrafts = craftNames();
  if (profile?.craft && knownCrafts.includes(profile.craft)) {
    profileCraft.value = profile.craft;
    document.getElementById("profileCraftOther").value = "";
  } else if (profile?.craft) {
    profileCraft.value = "__other__";
    document.getElementById("profileCraftOther").value = profile.craft;
  } else {
    profileCraft.value = "";
    document.getElementById("profileCraftOther").value = "";
  }
  updateCustomCraft(profileCraft, profileCraftOtherField, document.getElementById("profileCraftOther"));
  document.getElementById("profileDescription").value = profile?.description || "";
  document.getElementById("profileContact").value = profile?.contact || "";
  document.getElementById("profilePhoto").value = "";
}

async function renderMyProducts() {
  const list = document.getElementById("myProducts");
  if (!currentUser || !currentProfile) {
    list.innerHTML = "";
    return;
  }
  const { data, error } = await supabaseClient
    .from("artisan_products")
    .select("id,name,description,craft_category,price,image_path,status,rejection_reason,created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Your product submissions could not be loaded:", error);
    showSubmissionStatus(t("artisan.productsLoadFailed"), "error");
    return;
  }
  if (!data?.length) {
    list.innerHTML = `<p class="empty-message">${escapeHtml(t("artisan.noProducts"))}</p>`;
    return;
  }
  const cards = await Promise.all(data.map(async product => {
    const image = await signedImageUrl(product.image_path);
    const rejection = product.status === "rejected" && product.rejection_reason
      ? `<p class="product-rejection">${escapeHtml(product.rejection_reason)}</p>`
      : "";
    return `<article class="my-product-card">
      ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" loading="lazy">` : ""}
      <div><span class="card-tag">${escapeHtml(statusLabel(product.status))}</span><h4>${escapeHtml(product.name)}</h4><p>${escapeHtml(product.craft_category)}</p>${rejection}
      <button type="button" class="secondary-btn edit-product-btn" data-product-id="${escapeHtml(product.id)}">${escapeHtml(t("artisan.editProduct"))}</button></div>
    </article>`;
  }));
  list.innerHTML = cards.join("");
  list.querySelectorAll(".edit-product-btn").forEach(button => {
    button.addEventListener("click", () => {
      const product = data.find(item => String(item.id) === button.dataset.productId);
      if (product) beginProductEdit(product);
    });
  });
}

function beginProductEdit(product) {
  if (currentProfile?.status !== "approved") return;
  editingProduct = product;
  document.getElementById("productName").value = product.name || "";
  const knownCrafts = craftNames();
  if (knownCrafts.includes(product.craft_category)) {
    productCategory.value = product.craft_category;
    document.getElementById("productCategoryOther").value = "";
  } else {
    productCategory.value = "__other__";
    document.getElementById("productCategoryOther").value = product.craft_category || "";
  }
  updateCustomCraft(productCategory, productCategoryOtherField, document.getElementById("productCategoryOther"));
  document.getElementById("productDescription").value = product.description || "";
  document.getElementById("productPrice").value = product.price ?? "";
  document.getElementById("productPhoto").value = "";
  document.getElementById("productFormHeading").textContent = t("artisan.editNamed", { name: product.name });
  document.getElementById("productSubmitButton").textContent = t("artisan.saveReview");
  document.getElementById("cancelProductEdit").hidden = false;
  document.getElementById("productName").focus();
}

function resetProductForm() {
  editingProduct = null;
  document.getElementById("productForm").reset();
  document.getElementById("productFormHeading").textContent = t("artisan.submitProduct");
  document.getElementById("productSubmitButton").textContent = t("artisan.submitReview");
  document.getElementById("cancelProductEdit").hidden = true;
  updateCustomCraft(productCategory, productCategoryOtherField, document.getElementById("productCategoryOther"));
}

async function currentAuthenticatedUser() {
  const { data, error } = await supabaseClient.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error(t("artisan.signInAgain"));
  return data.user;
}

async function uploadWork(file, user, category) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error(t("artisan.invalidImage"));
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error(t("artisan.imageTooLarge"));
  }
  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type];
  const path = `${user.id}/${category}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabaseClient.storage.from("artisan-work").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false
  });
  if (error) throw error;
  return path;
}

async function removeUploadedFile(path) {
  if (!path) return "";
  const { error } = await supabaseClient.storage.from("artisan-work").remove([path]);
  if (error) {
    console.error("Uploaded image cleanup failed:", error);
    return t("artisan.imageCleanup");
  }
  return "";
}

async function loadProfile(user) {
  const { data, error } = await supabaseClient
    .from("artisan_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("Your artisan profile could not be loaded:", error);
    showSubmissionStatus(t("artisan.profileReadFailed"), "error");
    return;
  }
  currentProfile = data;
  fillProfileForm(data);
  renderProfileStatus(data);
  setProductEligibility();
  await renderMyProducts();
}

async function refreshSession(session) {
  currentUser = session?.user || null;
  document.getElementById("authArea").hidden = !!currentUser;
  document.getElementById("profileArea").hidden = !currentUser;
  if (!currentUser) {
    currentProfile = null;
    fillProfileForm(null);
    setProductEligibility();
    showSubmissionStatus("");
    document.getElementById("myProducts").innerHTML = "";
    resetProductForm();
    return;
  }
  await loadProfile(currentUser);
}

async function handleProfileSubmit(event) {
  event.preventDefault();
  let uploadedPath = null;
  try {
    const user = await currentAuthenticatedUser();
    const craft = selectedCraft(profileCraft, document.getElementById("profileCraftOther"));
    const photo = document.getElementById("profilePhoto").files[0];
    if (photo) uploadedPath = await uploadWork(photo, user, "profile");
    const payload = {
      name: document.getElementById("profileName").value.trim(),
      district: profileDistrict.value,
      craft,
      description: document.getElementById("profileDescription").value.trim(),
      contact: document.getElementById("profileContact").value.trim() || null
    };
    if (uploadedPath) payload.image_path = uploadedPath;

    const result = currentProfile
      ? await supabaseClient.from("artisan_profiles").update(payload).eq("user_id", user.id).select("*").single()
      : await supabaseClient.from("artisan_profiles").insert({ ...payload, user_id: user.id, status: "pending" }).select("*").single();
    if (result.error) {
      const cleanupMessage = await removeUploadedFile(uploadedPath);
      throw new Error(`${result.error.message}${cleanupMessage}`);
    }

    currentProfile = result.data;
    fillProfileForm(currentProfile);
    renderProfileStatus(currentProfile);
    setProductEligibility();
    await renderMyProducts();
    await loadPublicProfiles();
    showSubmissionStatus(t("artisan.profileSaved"), "success");
  } catch (error) {
    showSubmissionStatus(error.message || t("artisan.profileFailed"), "error");
  }
}

async function handleProductSubmit(event) {
  event.preventDefault();
  let uploadedPath = null;
  try {
    const user = await currentAuthenticatedUser();
    if (currentProfile?.status !== "approved") {
      throw new Error(t("artisan.mustApprove"));
    }
    const photo = document.getElementById("productPhoto").files[0];
    if (photo) uploadedPath = await uploadWork(photo, user, "products");
    const payload = {
      artisan_id: currentProfile.id,
      user_id: user.id,
      name: document.getElementById("productName").value.trim(),
      description: document.getElementById("productDescription").value.trim(),
      craft_category: selectedCraft(productCategory, document.getElementById("productCategoryOther")),
      price: document.getElementById("productPrice").value ? Number(document.getElementById("productPrice").value) : null
    };
    if (uploadedPath) payload.image_path = uploadedPath;

    const result = editingProduct
      ? await supabaseClient.from("artisan_products").update(payload).eq("id", editingProduct.id).eq("user_id", user.id).select("*").single()
      : await supabaseClient.from("artisan_products").insert({ ...payload, status: "pending" }).select("*").single();
    if (result.error) {
      const cleanupMessage = await removeUploadedFile(uploadedPath);
      throw new Error(`${result.error.message}${cleanupMessage}`);
    }

    resetProductForm();
    showSubmissionStatus(t("artisan.productSaved"), "success");
    await renderMyProducts();
  } catch (error) {
    showSubmissionStatus(error.message || t("artisan.productFailed"), "error");
  }
}

async function signIn(event) {
  event.preventDefault();
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: document.getElementById("authEmail").value.trim(),
    password: document.getElementById("authPassword").value
  });
  if (error) {
    showPublicStatus(error.message, "error");
    return;
  }
  showPublicStatus(t("artisan.signedIn"), "success");
}

async function signUp() {
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  if (!email || password.length < 8) {
    showPublicStatus(t("artisan.invalidCredentials"), "error");
    return;
  }
  const { error } = await supabaseClient.auth.signUp({ email, password });
  if (error) {
    showPublicStatus(error.message, "error");
    return;
  }
  showPublicStatus(t("artisan.accountCreated"), "success");
}

async function signOut() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    showSubmissionStatus(error.message, "error");
    return;
  }
  await refreshSession(null);
  showPublicStatus(t("artisan.signedOut"), "success");
}

async function initializeArtisanPortal() {
  if (window.PORTAL_MODERATION_SCHEMA_READY !== true) {
    schemaNotice.hidden = false;
    experience.hidden = true;
    return;
  }
  schemaNotice.hidden = true;
  experience.hidden = false;
  initializeSelects();
  profileCraft.addEventListener("change", () => updateCustomCraft(profileCraft, profileCraftOtherField, document.getElementById("profileCraftOther")));
  productCategory.addEventListener("change", () => updateCustomCraft(productCategory, productCategoryOtherField, document.getElementById("productCategoryOther")));
  document.getElementById("artisanSearch").addEventListener("input", renderProfiles);
  districtFilter.addEventListener("change", renderProfiles);
  document.getElementById("authForm").addEventListener("submit", signIn);
  document.getElementById("signUpBtn").addEventListener("click", signUp);
  document.getElementById("signOutBtn").addEventListener("click", signOut);
  document.getElementById("profileForm").addEventListener("submit", handleProfileSubmit);
  document.getElementById("productForm").addEventListener("submit", handleProductSubmit);
  document.getElementById("cancelProductEdit").addEventListener("click", resetProductForm);
  document.addEventListener("heritage-language-change", () => {
    refreshSelectLabels();
    const approved = currentProfile?.status === "approved";
    document.getElementById("productRequirement").textContent = t(approved ? "artisan.productRuleApproved" : "artisan.productRule");
    renderProfileStatus(currentProfile);
    renderProfiles();
    if (currentUser && currentProfile) renderMyProducts();
  });

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => refreshSession(session), 0);
  });
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    console.error("Could not read the authentication session:", error);
    showPublicStatus(t("artisan.sessionFailed"), "error");
    return;
  }
  await refreshSession(data.session);
  await loadPublicProfiles();
}

initializeArtisanPortal();
