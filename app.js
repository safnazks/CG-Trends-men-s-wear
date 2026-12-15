(() => {
  const cfg = window.CG_TRENDS_CONFIG || {};
  const number = (cfg.WHATSAPP_NUMBER || "916364565978").replace(/\D/g, "");
  const $ = (id) => document.getElementById(id);
  const grid = $("productGrid");
  const modal = $("staffModal");
  let supabase = null, session = null, products = [], activeCategory = "All";

  $("year").textContent = new Date().getFullYear();
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  if (configured && window.supabase) {
    supabase = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    supabase.auth.onAuthStateChange((_event, newSession) => {
      session = newSession;
      showAuthState();
    });
  }

  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2800);
  }
  function openModal() {
    modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    if (!supabase) $("loginMessage").textContent = "Staff login setup is not finished. Follow SUPABASE_SETUP.md first.";
  }
  function closeModal() { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
  $("openStaff").addEventListener("click", openModal);
  $("closeStaff").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  $("menuToggle").addEventListener("click", () => $("mainNav").classList.toggle("open"));
  $("mainNav").querySelectorAll("a").forEach(a => a.addEventListener("click", () => $("mainNav").classList.remove("open")));

  function money(value) {
    return value === null || value === undefined || value === "" ? "Ask for price" :
      new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0}).format(value);
  }
  function whatsappLink(product) {
    const msg = `Hello CG Trends! I would like to order/enquire about:\nProduct: ${product.name}\nCategory: ${product.category || "Men's Wear"}\nPrice: ${money(product.price)}\nPlease share availability, sizes and delivery details.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
  }
  function escapeHtml(s="") {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function renderProducts() {
    const shown = activeCategory === "All" ? products : products.filter(p => p.category === activeCategory);
    if (!shown.length) {
      grid.innerHTML = `<div class="empty-state"><p>${products.length ? "No products in this category yet." : "Our new collections are coming soon."}</p><small>Contact us on WhatsApp for the latest arrivals.</small></div>`;
      return;
    }
    grid.innerHTML = shown.map(p => `
      <article class="product-card">
        <img class="product-image" src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy">
        <div class="product-info">
          <div class="product-category">${escapeHtml(p.category || "Men's Wear")}</div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="product-description">${escapeHtml(p.description || "Message us for sizes and availability.")}</p>
          <div class="product-bottom"><span class="product-price">${money(p.price)}</span>
            <a class="whatsapp-button" href="${whatsappLink(p)}" target="_blank" rel="noopener">Order on WhatsApp ↗</a>
          </div>
        </div>
      </article>`).join("");
  }
  $("categoryFilters").addEventListener("click", e => {
    const btn = e.target.closest("button[data-category]"); if (!btn) return;
    activeCategory = btn.dataset.category;
    $("categoryFilters").querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === btn));
    renderProducts();
  });

  async function loadProducts() {
    if (!supabase) {
      products = [];
      grid.innerHTML = `<div class="empty-state"><p>Website setup is nearly ready.</p><small>Connect Supabase by following the included setup guide to publish live collections and staff photo management.</small></div>`;
      return;
    }
    const {data, error} = await supabase.from("products").select("*").order("created_at", {ascending:false});
    if (error) {
      grid.innerHTML = `<div class="empty-state"><p>Collections could not be loaded.</p><small>Check your Supabase setup and table policies.</small></div>`;
      console.error(error); return;
    }
    products = data || []; renderProducts();
  }

  function showAuthState() {
    $("loginPanel").hidden = !!session;
    $("dashboardPanel").hidden = !session;
    if (session) {
      $("staffIdentity").textContent = session.user.email || "Authorised staff";
      loadAdminProducts();
    }
  }
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!supabase) { $("loginMessage").textContent = "Add your Supabase URL and anon key in config.js first."; return; }
    $("loginMessage").textContent = "Signing in…";
    const {error} = await supabase.auth.signInWithPassword({
      email: $("staffEmail").value.trim(), password: $("staffPassword").value
    });
    $("loginMessage").textContent = error ? error.message : "Signed in.";
  });
  $("logoutButton").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    session = null; showAuthState(); toast("You have signed out.");
  });
  $("refreshProducts").addEventListener("click", loadAdminProducts);

  async function loadAdminProducts() {
    if (!session || !supabase) return;
    const {data, error} = await supabase.from("products").select("*").order("created_at", {ascending:false});
    const list = $("adminProductList");
    if (error) { list.textContent = error.message; return; }
    list.innerHTML = (data || []).map(p => `<div class="admin-row">
      <img src="${escapeHtml(p.image_url)}" alt=""><span>${escapeHtml(p.name)}<br><small>${escapeHtml(p.category || "")}</small></span>
      <button class="delete-button" data-delete="${escapeHtml(p.id)}" data-path="${escapeHtml(p.image_path || "")}">Remove</button>
    </div>`).join("") || '<p class="muted">No products added yet.</p>';
    list.querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", () => deleteProduct(btn.dataset.delete, btn.dataset.path)));
  }
  $("productForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!session || !supabase) return;
    const file = $("productImage").files[0];
    if (!file) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 6*1024*1024) {
      $("productMessage").textContent = "Choose a JPG, PNG or WebP image smaller than 6 MB."; return;
    }
    $("productMessage").textContent = "Uploading photo…";
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]/g,"-");
    const path = `${crypto.randomUUID()}-${safeName}`;
    const upload = await supabase.storage.from("product-images").upload(path, file, {cacheControl:"3600", upsert:false});
    if (upload.error) { $("productMessage").textContent = upload.error.message; return; }
    const {data:publicData} = supabase.storage.from("product-images").getPublicUrl(path);
    const rawPrice = $("productPrice").value;
    const insert = await supabase.from("products").insert({
      name:$("productName").value.trim(), category:$("productCategory").value,
      price:rawPrice ? Number(rawPrice) : null, description:$("productDescription").value.trim(),
      image_url:publicData.publicUrl, image_path:path, created_by:session.user.id
    });
    if (insert.error) {
      await supabase.storage.from("product-images").remove([path]);
      $("productMessage").textContent = insert.error.message; return;
    }
    $("productForm").reset(); $("productMessage").textContent = "Product added successfully.";
    await loadProducts(); await loadAdminProducts(); toast("New collection added.");
  });
  async function deleteProduct(id, path) {
    if (!confirm("Remove this product from the public collections?")) return;
    const {error} = await supabase.from("products").delete().eq("id", id);
    if (error) { toast(error.message); return; }
    if (path) await supabase.storage.from("product-images").remove([path]);
    await loadProducts(); await loadAdminProducts(); toast("Product removed.");
  }

  if (supabase) {
    supabase.auth.getSession().then(({data}) => { session = data.session; showAuthState(); });
  }
  loadProducts();
})();