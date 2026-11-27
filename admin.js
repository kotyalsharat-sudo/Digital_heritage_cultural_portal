const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const loginForm = document.getElementById("adminAuthForm");
const shell = document.getElementById("adminShell");
const content = document.getElementById("adminContent");
const adminStatus = document.getElementById("adminStatus");
let collectionRecords = [];
let editingRecord = null;

const COLLECTIONS = {
  heritage: {
    title: "Heritage places",
    table: "heritage_places",
    statusKey: "is_approved",
    fields: [
      { key: "name", label: "Place name", type: "text", required: true, maxLength: 180 },
      { key: "name_kn", label: "Kannada name", type: "text", maxLength: 180 },
      { key: "district", label: "District", type: "text", required: true, maxLength: 100 },
      { key: "category", label: "Category", type: "text", required: true, maxLength: 80 },
      { key: "description", label: "Description", type: "textarea", required: true, maxLength: 5000 },
      { key: "description_kn", label: "Kannada description", type: "textarea", maxLength: 5000 },
      { key: "image_url", label: "Photograph URL (HTTPS)", type: "url" },
      { key: "source_url", label: "Information source URL (HTTPS)", type: "url" },
      { key: "latitude", label: "Latitude", type: "number", min: -90, max: 90, step: "any" },
      { key: "longitude", label: "Longitude", type: "number", min: -180, max: 180, step: "any" },
      { key: "is_approved", label: "Publicly approved", type: "checkbox" }
    ]
  },
  culture: {
    title: "Culture & festivals",
    table: "cultural_entries",
    statusKey: "status",
    fields: [
      { key: "name", label: "Tradition name", type: "text", required: true, maxLength: 180 },
      { key: "name_kn", label: "Kannada name", type: "text", maxLength: 180 },
      { key: "district", label: "Associated district or region", type: "text", maxLength: 120 },
      { key: "type", label: "Tradition type", type: "text", maxLength: 120 },
      { key: "description", label: "Description", type: "textarea", maxLength: 5000 },
      { key: "description_kn", label: "Kannada description", type: "textarea", maxLength: 5000 },
      { key: "significance", label: "Cultural significance", type: "textarea", maxLength: 3000 },
      { key: "image_url", label: "Photograph URL (HTTPS)", type: "url" },
      { key: "source_url", label: "Source URL (HTTPS)", type: "url" },
      { key: "status", label: "Publication status", type: "status" }
    ]
  },
  crafts: {
    title: "Traditional crafts",
    table: "craft_entries",
    statusKey: "status",
    fields: [
      { key: "name", label: "Craft name", type: "text", required: true, maxLength: 180 },
      { key: "name_kn", label: "Kannada name", type: "text", maxLength: 180 },
      { key: "district", label: "Associated district or region", type: "text", maxLength: 120 },
      { key: "description", label: "Description", type: "textarea", maxLength: 5000 },
      { key: "description_kn", label: "Kannada description", type: "textarea", maxLength: 5000 },
      { key: "history", label: "History", type: "textarea", maxLength: 5000 },
      { key: "techniques", label: "Materials and techniques", type: "textarea", maxLength: 3000 },
      { key: "image_url", label: "Photograph URL (HTTPS)", type: "url" },
      { key: "source_url", label: "Source URL (HTTPS)", type: "url" },
      { key: "status", label: "Publication status", type: "status" }
    ]
  }
};

function setAdminStatus(message, type = "") {
  adminStatus.textContent = message;
  adminStatus.className = `category-status ${type}`;
  adminStatus.hidden = !message;
}

function setAuthStatus(message, type = "error") {
  const element = document.getElementById("adminAuthStatus");
  element.textContent = message;
  element.className = `status-message ${type}`;
  element.hidden = !message;
}

async function checkAdminPermission() {
  const { data, error } = await supabaseClient.rpc("is_portal_admin");
  if (error) {
    console.error("Administrator authorization could not be verified:", error);
    setAuthStatus("Administrator authorization could not be verified. No dashboard access was granted.");
    return false;
  }
  return data === true;
}

async function showAuthorizedDashboard() {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    console.error("Authentication session could not be checked:", error);
    setAuthStatus("Could not check the sign-in session. Please try again.");
    return;
  }
  if (!data.session) {
    shell.hidden = true;
    loginForm.hidden = false;
    return;
  }
  const authorized = await checkAdminPermission();
  if (!authorized) {
    const { error: signOutError } = await supabaseClient.auth.signOut();
    if (signOutError) console.error("Could not clear the unauthorized session:", signOutError);
    shell.hidden = true;
    loginForm.hidden = false;
    setAuthStatus(signOutError
      ? "This account is not authorized. Sign out manually before using another account."
      : "This account is not authorized for administration.");
    return;
  }
  loginForm.hidden = true;
  shell.hidden = false;
  setAuthStatus("");
  await loadView("overview");
}

async function signIn(event) {
  event.preventDefault();
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: document.getElementById("adminEmail").value.trim(),
    password: document.getElementById("adminPassword").value
  });
  if (error) {
    setAuthStatus(error.message);
    return;
  }
  await showAuthorizedDashboard();
}

async function signOut() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    setAdminStatus(error.message, "error");
    return;
  }
  shell.hidden = true;
  loginForm.hidden = false;
  setAuthStatus("Signed out.", "success");
}

function updateNavigation(view) {
  document.querySelectorAll(".admin-sidebar button[data-view]").forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

async function loadView(view) {
  updateNavigation(view);
  const headings = {
    overview: "Overview",
    profiles: "Artisan profiles",
    products: "Products",
    heritage: "Heritage places",
    culture: "Culture & festivals",
    crafts: "Traditional crafts"
  };
  document.getElementById("adminTitle").textContent = headings[view] || headings.overview;
  setAdminStatus("");
  content.innerHTML = '<p class="empty-message">Loading administration data…</p>';
  if (view === "overview") await renderOverview();
  else if (view === "profiles" || view === "products") await renderModeration(view);
  else if (COLLECTIONS[view]) await loadCollection(view);
  else {
    setAdminStatus("Unknown administration section.", "error");
    content.innerHTML = "";
  }
}

async function countRows(table, statusKey, statusValue) {
  let query = supabaseClient.from(table).select("id", { count: "exact", head: true });
  if (statusKey) query = query.eq(statusKey, statusValue);
  return query;
}

async function renderOverview() {
  const checks = await Promise.all([
    countRows("artisan_profiles", "status", "pending"),
    countRows("artisan_products", "status", "pending"),
    countRows("heritage_places", "is_approved", false),
    countRows("cultural_entries", "status", "pending"),
    countRows("craft_entries", "status", "pending")
  ]);
  const labels = ["Pending artisan profiles", "Pending products", "Unapproved heritage places", "Pending culture entries", "Pending craft entries"];
  const errors = checks.filter(result => result.error);
  if (errors.length) {
    errors.forEach(result => console.error("Administration counts could not be loaded:", result.error));
    setAdminStatus("Some moderation counts could not be loaded. Check the database policies and schema.", "error");
  }
  content.innerHTML = `<div class="admin-count-grid">${checks.map((result, index) => `<article class="admin-count-card"><strong>${result.error ? "—" : result.count ?? 0}</strong><span>${labels[index]}</span></article>`).join("")}</div>
    <p class="submission-hint">Only authorized accounts can perform these actions. Every operation is also checked by Supabase RLS.</p>`;
}

function statusFilterMarkup(kind) {
  if (kind === "heritage") {
    return '<option value="">All publication states</option><option value="approved">Approved</option><option value="hidden">Not approved</option>';
  }
  return '<option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>';
}

function renderModeration(kind, rows = collectionRecords) {
  const isProfiles = kind === "profiles";
  const title = isProfiles ? "artisan profile" : "product";
  const search = document.getElementById("adminSearch")?.value.trim().toLocaleLowerCase() || "";
  const status = document.getElementById("adminStatusFilter")?.value || "";
  const filtered = rows.filter(row => {
    const searchable = isProfiles
      ? `${row.name} ${row.district} ${row.craft} ${row.description} ${row.contact || ""}`
      : `${row.name} ${row.craft_category} ${row.description}`;
    return (!search || searchable.toLocaleLowerCase().includes(search))
      && (!status || row.status === status);
  });
  content.innerHTML = `<div class="admin-toolbar">
    <label><span>Search ${title}s</span><input id="adminSearch" type="search" value="${escapeHtml(search)}" placeholder="Search name or region"></label>
    <label><span>Review status</span><select id="adminStatusFilter">${statusFilterMarkup(kind)}</select></label>
  </div>
  <div class="admin-table-wrap">${filtered.length ? `<table class="admin-table"><thead><tr><th>Name</th><th>${isProfiles ? "District · craft" : "Craft category"}</th><th>Review status</th>${isProfiles ? "<th>Private contact</th>" : ""}<th>Actions</th></tr></thead><tbody>${filtered.map(row => `<tr>
    <td>${escapeHtml(row.name)}</td>
    <td>${escapeHtml(isProfiles ? `${row.district} · ${row.craft}` : row.craft_category)}</td>
    <td><span class="admin-status-tag ${escapeHtml(row.status)}">${escapeHtml(row.status)}</span>${row.rejection_reason ? `<p class="product-rejection">${escapeHtml(row.rejection_reason)}</p>` : ""}</td>
    ${isProfiles ? `<td>${escapeHtml(row.contact || "Not provided")}</td>` : ""}
    <td><button class="action-btn approve-btn" data-action="approved" data-id="${escapeHtml(row.id)}" ${row.status === "approved" ? "disabled" : ""}>Approve</button><button class="action-btn reject-btn" data-action="rejected" data-id="${escapeHtml(row.id)}" ${row.status === "rejected" ? "disabled" : ""}>Reject</button></td>
  </tr>`).join("")}</tbody></table>` : '<p class="empty-message">No submissions match these filters.</p>'}</div>`;
  document.getElementById("adminStatusFilter").value = status;
  document.getElementById("adminSearch").addEventListener("input", event => {
    const position = event.target.selectionStart;
    renderModeration(kind, rows);
    const nextSearch = document.getElementById("adminSearch");
    nextSearch.focus();
    nextSearch.setSelectionRange(position, position);
  });
  document.getElementById("adminStatusFilter").addEventListener("change", () => renderModeration(kind, rows));
  content.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => moderateSubmission(kind, button.dataset.id, button.dataset.action));
  });
}

async function loadModeration(kind) {
  const table = kind === "profiles" ? "artisan_profiles" : "artisan_products";
  const { data, error } = await supabaseClient.from(table).select("*").order("created_at", { ascending: false }).limit(500);
  if (error) {
    console.error(`Admin could not load ${kind}:`, error);
    setAdminStatus(`Could not load ${kind}. Check the table and RLS policies.`, "error");
    content.innerHTML = "";
    return;
  }
  collectionRecords = data || [];
  renderModeration(kind);
}

async function moderateSubmission(kind, id, status) {
  let reason = null;
  if (status === "rejected") {
    reason = window.prompt("Optional reason for rejection:");
    if (reason === null) return;
    reason = reason.trim() || null;
  }
  const table = kind === "profiles" ? "artisan_profiles" : "artisan_products";
  const { data, error } = await supabaseClient.from(table)
    .update({ status, rejection_reason: reason })
    .eq("id", id)
    .select("id")
    .single();
  if (error) {
    console.error("Submission moderation failed:", error);
    setAdminStatus(`Could not update this submission: ${error.message}`, "error");
    return;
  }
  if (!data) {
    setAdminStatus("No submission was updated. Check the administrator policy.", "error");
    return;
  }
  setAdminStatus(`Submission marked ${status}.`, "success");
  await loadModeration(kind);
}

function collectionStatus(record, type) {
  return type === "heritage" ? (record.is_approved ? "approved" : "hidden") : record.status || "pending";
}

function matchesCollectionStatus(record, type, filterValue) {
  return !filterValue || collectionStatus(record, type) === filterValue;
}

function collectionFieldMarkup(field, value) {
  const id = `editor-${field.key}`;
  const required = field.required ? "required" : "";
  const maxLength = field.maxLength ? `maxlength="${field.maxLength}"` : "";
  if (field.type === "checkbox") {
    return `<label class="admin-checkbox" for="${id}"><input id="${id}" name="${field.key}" type="checkbox" ${value ? "checked" : ""}>${escapeHtml(field.label)}</label>`;
  }
  if (field.type === "textarea") {
    return `<label class="form-field admin-field" for="${id}"><span>${escapeHtml(field.label)}</span><textarea id="${id}" name="${field.key}" rows="4" ${required} ${maxLength}>${escapeHtml(value || "")}</textarea></label>`;
  }
  if (field.type === "status") {
    return `<label class="form-field admin-field" for="${id}"><span>${escapeHtml(field.label)}</span><select id="${id}" name="${field.key}"><option value="pending" ${value === "pending" || !value ? "selected" : ""}>Pending</option><option value="approved" ${value === "approved" ? "selected" : ""}>Approved</option><option value="rejected" ${value === "rejected" ? "selected" : ""}>Rejected</option></select></label>`;
  }
  const attributes = field.type === "number"
    ? `min="${field.min}" max="${field.max}" step="${field.step}"`
    : field.type === "url" ? 'inputmode="url" placeholder="https://…"' : "";
  const inputType = field.type === "number" ? "number" : field.type === "url" ? "url" : "text";
  return `<label class="form-field admin-field" for="${id}"><span>${escapeHtml(field.label)}</span><input id="${id}" name="${field.key}" type="${inputType}" value="${escapeHtml(value ?? "")}" ${required} ${maxLength} ${attributes}></label>`;
}

function collectionEditorMarkup(type) {
  const config = COLLECTIONS[type];
  if (!editingRecord) return "";
  const record = editingRecord;
  return `<form id="collectionEditor" class="admin-editor">
    <div class="admin-editor-heading"><h2>${record.id ? "Edit" : "Add"} ${escapeHtml(config.title.toLocaleLowerCase())}</h2><button type="button" class="secondary-btn" id="cancelEditor">Cancel</button></div>
    <div class="admin-form-grid">${config.fields.map(field => collectionFieldMarkup(field, record[field.key])).join("")}</div>
    <button class="primary-btn" type="submit">Save changes</button>
  </form>`;
}

function renderCollection(type) {
  const config = COLLECTIONS[type];
  const query = document.getElementById("collectionSearch")?.value.trim().toLocaleLowerCase() || "";
  const filter = document.getElementById("collectionStatusFilter")?.value || "";
  const filtered = collectionRecords.filter(record => {
    const searchable = Object.values(record).join(" ").toLocaleLowerCase();
    return (!query || searchable.includes(query)) && matchesCollectionStatus(record, type, filter);
  });
  content.innerHTML = `<div class="admin-toolbar">
    <label><span>Search ${escapeHtml(config.title.toLocaleLowerCase())}</span><input id="collectionSearch" type="search" value="${escapeHtml(query)}" placeholder="Search names or regions"></label>
    <label><span>Publication status</span><select id="collectionStatusFilter">${statusFilterMarkup(type)}</select></label>
    <button type="button" class="primary-btn" id="addCollectionRecord">Add entry</button>
  </div>
  <p class="submission-hint">Records are retained. Use approval status to control public visibility; entries are not permanently deleted from this dashboard.</p>
  ${filtered.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>District or region</th><th>Status</th><th>Actions</th></tr></thead><tbody>${filtered.map(record => `<tr>
    <td>${escapeHtml(record.name)}</td><td>${escapeHtml(record.district || "Not specified")}</td>
    <td><span class="admin-status-tag ${escapeHtml(collectionStatus(record, type))}">${escapeHtml(collectionStatus(record, type))}</span></td>
    <td><button type="button" class="secondary-btn edit-collection-record" data-record-id="${escapeHtml(record.id)}">Edit</button></td>
  </tr>`).join("")}</tbody></table></div>` : '<p class="empty-message">No entries match these filters.</p>'}
  ${collectionEditorMarkup(type)}`;
  document.getElementById("collectionStatusFilter").value = filter;
  document.getElementById("collectionSearch").addEventListener("input", event => {
    const position = event.target.selectionStart;
    renderCollection(type);
    const nextSearch = document.getElementById("collectionSearch");
    nextSearch.focus();
    nextSearch.setSelectionRange(position, position);
  });
  document.getElementById("collectionStatusFilter").addEventListener("change", () => renderCollection(type));
  document.getElementById("addCollectionRecord").addEventListener("click", () => {
    editingRecord = { ...(type === "heritage" ? { category: "Historical", is_approved: false } : { status: "pending" }) };
    renderCollection(type);
    document.getElementById("collectionEditor").scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("editor-name").focus();
  });
  content.querySelectorAll(".edit-collection-record").forEach(button => {
    button.addEventListener("click", () => {
      editingRecord = collectionRecords.find(record => String(record.id) === button.dataset.recordId) || null;
      renderCollection(type);
      document.getElementById("collectionEditor")?.scrollIntoView({ behavior: "smooth", block: "start" });
      document.getElementById("editor-name")?.focus();
    });
  });
  const cancel = document.getElementById("cancelEditor");
  if (cancel) cancel.addEventListener("click", () => {
    editingRecord = null;
    renderCollection(type);
  });
  const form = document.getElementById("collectionEditor");
  if (form) form.addEventListener("submit", event => saveCollectionRecord(event, type));
}

function validateHttps(value, label) {
  if (!value) return null;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid HTTPS URL.`);
  }
  if (parsed.protocol !== "https:") throw new Error(`${label} must use HTTPS.`);
  return parsed.href;
}

function readCollectionForm(form, type) {
  const config = COLLECTIONS[type];
  const formData = new FormData(form);
  const payload = {};
  for (const field of config.fields) {
    if (field.type === "checkbox") {
      payload[field.key] = form.querySelector(`[name="${field.key}"]`).checked;
    } else if (field.type === "number") {
      const value = String(formData.get(field.key) || "").trim();
      payload[field.key] = value ? Number(value) : null;
    } else {
      const value = String(formData.get(field.key) || "").trim();
      if (field.required && !value) throw new Error(`${field.label} is required.`);
      payload[field.key] = value || null;
    }
  }
  for (const key of ["image_url", "source_url"]) {
    if (key in payload) payload[key] = validateHttps(payload[key], key === "image_url" ? "Photograph URL" : "Source URL");
  }
  if (type === "heritage") {
    if ((payload.latitude === null) !== (payload.longitude === null)) {
      throw new Error("Enter both coordinates, or leave both coordinates blank.");
    }
  }
  return payload;
}

async function saveCollectionRecord(event, type) {
  event.preventDefault();
  const form = event.currentTarget;
  let payload;
  try {
    payload = readCollectionForm(form, type);
  } catch (error) {
    setAdminStatus(error.message, "error");
    return;
  }
  const config = COLLECTIONS[type];
  const result = editingRecord?.id
    ? await supabaseClient.from(config.table).update(payload).eq("id", editingRecord.id).select("id").single()
    : await supabaseClient.from(config.table).insert(payload).select("id").single();
  if (result.error) {
    console.error(`Saving ${config.title} failed:`, result.error);
    setAdminStatus(`Could not save this entry: ${result.error.message}`, "error");
    return;
  }
  editingRecord = null;
  setAdminStatus("Entry saved. Its approval state controls public visibility.", "success");
  await loadCollection(type);
}

async function loadCollection(type) {
  const config = COLLECTIONS[type];
  const { data, error } = await supabaseClient.from(config.table).select("*").order("name").limit(500);
  if (error) {
    console.error(`${config.title} could not be loaded:`, error);
    setAdminStatus(`Could not load ${config.title}. Check the database schema and RLS policies.`, "error");
    content.innerHTML = "";
    return;
  }
  collectionRecords = data || [];
  renderCollection(type);
}

async function initializeAdmin() {
  if (window.PORTAL_MODERATION_SCHEMA_READY !== true) {
    document.getElementById("adminSchemaNotice").hidden = false;
    loginForm.hidden = true;
    shell.hidden = true;
    return;
  }
  document.getElementById("adminSchemaNotice").hidden = true;
  loginForm.hidden = false;
  loginForm.addEventListener("submit", signIn);
  document.getElementById("adminSignOut").addEventListener("click", signOut);
  document.querySelectorAll(".admin-sidebar button[data-view]").forEach(button => {
    button.addEventListener("click", () => loadView(button.dataset.view));
  });
  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" || !session) {
      shell.hidden = true;
      loginForm.hidden = false;
    }
  });
  await showAuthorizedDashboard();
}

initializeAdmin();
