// CG Trends storefront. Add your Supabase project URL and anon key below.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const SHOP_PHONE = "916364565978"; // India country code +91
const configured = !SUPABASE_URL.startsWith("YOUR_") && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const db = configured && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const productsEl = document.getElementById("products");
const modal = document.getElementById("staffModal");
let allProducts = [];
let activeCategory = "All";

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));
document.getElementById("staffOpen").addEventListener("click",()=>{modal.classList.add("open");modal.setAttribute("aria-hidden","false")});
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true")}
document.getElementById("staffClose").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});

function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function orderLink(p){const msg=`Hello CG Trends! I would like to order: ${p.name}${p.price?` (₹${p.price})`:""}. Please share availability, sizes and delivery details.`;return `https://wa.me/${SHOP_PHONE}?text=${encodeURIComponent(msg)}`}
function renderProducts(){
  const list=allProducts.filter(p=>activeCategory==="All"||p.category===activeCategory);
  if(!list.length){productsEl.innerHTML='<div class="empty-state"><div class="hanger">◇</div><h3>New styles are coming soon</h3><p>Our latest collection will appear here. Please check back soon.</p></div>';return}
  productsEl.innerHTML=list.map(p=>`<article class="product-card"><img loading="lazy" src="${escapeHTML(p.image_url||"")}" alt="${escapeHTML(p.name)}"><div class="product-info"><h3>${escapeHTML(p.name)}</h3><p>${escapeHTML(p.description||p.category||"CG Trends collection")}</p>${p.price?`<div class="price">₹${escapeHTML(p.price)}</div>`:""}<a class="order-button" target="_blank" rel="noopener" href="${orderLink(p)}">Order on WhatsApp ↗</a></div></article>`).join("");
}
document.getElementById("filters").addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;activeCategory=b.dataset.category;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts()});

async function loadProducts(){
  if(!db){productsEl.innerHTML='<div class="empty-state"><div class="hanger">◇</div><h3>Welcome to CG Trends</h3><p>Connect your Supabase project to publish and manage your live collections.</p><p>Call or WhatsApp <strong>6364565978</strong> for current styles.</p></div>';return}
  const {data,error}=await db.from("collections").select("*").order("created_at",{ascending:false});
  if(error){console.error(error);productsEl.innerHTML='<div class="empty-state"><h3>Collections temporarily unavailable</h3><p>Please contact CG Trends on 6364565978.</p></div>';return}
  allProducts=data||[];renderProducts();
}
function setStatus(t){document.getElementById("loginStatus").textContent=t}
function clearProductForm(){document.getElementById("productForm").reset();document.getElementById("productId").value=""}
document.getElementById("cancelEdit").addEventListener("click",clearProductForm);

document.getElementById("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  if(!db){setStatus("Website setup is not finished yet. Add your Supabase URL and anon key in app.js.");return}
  setStatus("Signing in…");
  const {data,error}=await db.auth.signInWithPassword({email:document.getElementById("staffEmail").value,password:document.getElementById("staffPassword").value});
  if(error){setStatus(error.message);return}
  const {data:staff,error:staffError}=await db.from("staff_members").select("user_id").eq("user_id",data.user.id).maybeSingle();
  if(staffError||!staff){await db.auth.signOut();setStatus("This account is not authorised as CG Trends staff.");return}
  setStatus("Signed in successfully.");
  document.getElementById("adminPanel").hidden=false;
  await refreshAdmin();
});
async function refreshAdmin(){
  const {data,error}=await db.from("collections").select("*").order("created_at",{ascending:false});
  if(error){setStatus(error.message);return}
  allProducts=data||[];renderProducts();
  document.getElementById("adminProducts").innerHTML=allProducts.length?allProducts.map(p=>`<div class="admin-row"><span>${escapeHTML(p.name)} · ${escapeHTML(p.category)}</span><span><button data-edit="${p.id}">Edit</button> <button class="delete" data-delete="${p.id}">Delete</button></span></div>`).join(""):"<p class='muted'>No collections added yet.</p>";
}
document.getElementById("adminProducts").addEventListener("click",async e=>{
  const edit=e.target.dataset.edit,del=e.target.dataset.delete;
  if(edit){const p=allProducts.find(x=>x.id===edit);if(!p)return;document.getElementById("productId").value=p.id;document.getElementById("productName").value=p.name;document.getElementById("productCategory").value=p.category;document.getElementById("productPrice").value=p.price||"";document.getElementById("productDescription").value=p.description||"";document.getElementById("productPhoto").value="";document.getElementById("productName").scrollIntoView({behavior:"smooth"});}
  if(del&&confirm("Delete this collection photo and item?")){const p=allProducts.find(x=>x.id===del);const {error}=await db.from("collections").delete().eq("id",del);if(error){setStatus(error.message);return}if(p?.storage_path)await db.storage.from("collections").remove([p.storage_path]);await refreshAdmin();}
});
document.getElementById("productForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=document.getElementById("productId").value;
  const name=document.getElementById("productName").value.trim(),category=document.getElementById("productCategory").value;
  const price=document.getElementById("productPrice").value||null,description=document.getElementById("productDescription").value.trim();
  const file=document.getElementById("productPhoto").files[0];let image_url=null,storage_path=null;
  if(file){
    if(!file.type.startsWith("image/")){setStatus("Please choose an image file.");return}
    if(file.size>8*1024*1024){setStatus("Please use an image smaller than 8 MB.");return}
    const ext=(file.name.split(".").pop()||"jpg").replace(/[^a-z0-9]/gi,"").toLowerCase();
    storage_path=`${crypto.randomUUID()}.${ext}`;
    const {error:uploadError}=await db.storage.from("collections").upload(storage_path,file,{upsert:false,contentType:file.type});
    if(uploadError){setStatus(uploadError.message);return}
    const {data:urlData}=db.storage.from("collections").getPublicUrl(storage_path);image_url=urlData.publicUrl;
  }
  const payload={name,category,price:price?Number(price):null,description};
  if(image_url){payload.image_url=image_url;payload.storage_path=storage_path}
  let result;
  if(id)result=await db.from("collections").update(payload).eq("id",id);
  else {if(!image_url){setStatus("Please upload a dress photo for a new collection.");return}result=await db.from("collections").insert(payload)}
  if(result.error){setStatus(result.error.message);return}
  clearProductForm();setStatus("Collection saved.");await refreshAdmin();
});
document.getElementById("logoutButton").addEventListener("click",async()=>{await db.auth.signOut();document.getElementById("adminPanel").hidden=true;setStatus("You have signed out.");clearProductForm()});
loadProducts();