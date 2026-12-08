(() => {
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const categories = ["Chiki","Fruit Pulp","Khakhra","Mini Khakhra","Chakri","Puri"];
const money = n => n == null ? "Price to be confirmed" : new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n);
const cartKey = "jgu_cart_v2";
let cart = JSON.parse(localStorage.getItem(cartKey) || "[]");
const config = window.JGU_CONFIG || {wordpressUrl:"",whatsappNumber:"919173556655"};
function saveCart(){ localStorage.setItem(cartKey, JSON.stringify(cart)); updateCartUI(); }
function toast(msg){ const el=$("#toast"); if(!el)return; el.textContent=msg; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600); }
function updateCartUI(){
 const count=cart.reduce((a,x)=>a+x.qty,0);
 ["#cartCount","#catalogueCartCount"].forEach(s=>{if($(s))$(s).textContent=count;});
 const host=$("#cartItems"); if(!host)return;
 host.innerHTML="";
 if(!cart.length) host.innerHTML='<p class="empty-state">Your cart is empty. Add something delicious!</p>';
 cart.forEach(item=>{
  const p=JGU_PRODUCTS.find(x=>x.id===item.id); if(!p)return;
  const row=document.createElement("div"); row.className="cart-line";
  row.innerHTML=`<div><strong>${p.name}</strong><small>${item.size} · Qty ${item.qty}</small><small>${p.price==null?"Price to be confirmed":money(p.price*item.qty)}</small></div><button type="button" data-remove="${p.id}" aria-label="Remove ${p.name}">Remove</button>`;
  host.append(row);
 });
 const total=cart.reduce((sum,item)=>{const p=JGU_PRODUCTS.find(x=>x.id===item.id);return sum+(p?.price==null?0:p.price*item.qty)},0);
 $("#cartTotal").textContent=cart.some(i=>JGU_PRODUCTS.find(p=>p.id===i.id)?.price==null)?"Price to be confirmed":money(total);
}
function addToCart(id,size,qty){
 const found=cart.find(x=>x.id===id&&x.size===size);
 if(found)found.qty+=qty; else cart.push({id,size,qty});
 saveCart(); toast("Added to cart");
}
function productCard(p){
 const card=document.createElement("article"); card.className="product-card";
 card.innerHTML=`<div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"></div>
 <div class="product-content"><p class="product-category">${p.category}</p><h3>${p.name}</h3><p class="product-price">${money(p.price)}</p>
 <label>Pack size<select class="pack-size" aria-label="Pack size for ${p.name}">${p.sizes.map(s=>`<option>${s}</option>`).join("")}</select></label>
 <div class="product-buy"><div class="quantity-control"><button type="button" class="qty-minus" aria-label="Decrease quantity">−</button><input class="qty-input" type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" class="qty-plus" aria-label="Increase quantity">+</button></div><button type="button" class="button button-primary add-button">Add to Cart</button></div></div>`;
 card.querySelector(".qty-minus").addEventListener("click",()=>{const i=card.querySelector(".qty-input");i.value=Math.max(1,(+i.value||1)-1)});
 card.querySelector(".qty-plus").addEventListener("click",()=>{const i=card.querySelector(".qty-input");i.value=Math.min(99,(+i.value||1)+1)});
 card.querySelector(".add-button").addEventListener("click",()=>{const q=Math.max(1,Math.min(99,parseInt(card.querySelector(".qty-input").value,10)||1));addToCart(p.id,card.querySelector(".pack-size").value,q)});
 return card;
}
function renderProducts(){
 const grid=$("#productGrid"); if(!grid)return;
 const term=($("#productSearch")?.value||"").toLowerCase();
 const active=$(".filter-chip.active")?.dataset.category||"all";
 let items=JGU_PRODUCTS.filter(p=>(active==="all"||p.category===active)&&(`${p.name} ${p.category}`).toLowerCase().includes(term));
 const sort=$("#sortProducts")?.value;
 if(sort==="az")items.sort((a,b)=>a.name.localeCompare(b.name));
 if(sort==="za")items.sort((a,b)=>b.name.localeCompare(a.name));
 grid.innerHTML=""; items.forEach(p=>grid.append(productCard(p)));
 $("#noProducts").hidden=items.length>0;
}
function renderFilters(){
 const host=$("#categoryFilters"); if(!host)return;
 ["all",...categories].forEach(c=>{const b=document.createElement("button");b.type="button";b.className="filter-chip"+(c==="all"?" active":"");b.dataset.category=c;b.textContent=c==="all"?"All products":c;b.addEventListener("click",()=>{$$(".filter-chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderProducts()});host.append(b)});
}
function renderHomeCategories(){
 const host=$("#homeCategories");if(!host)return;
 categories.forEach((c,i)=>{const a=document.createElement("a");a.className="category-card";a.href="products.html#"+encodeURIComponent(c);a.innerHTML=`<span class="category-icon">${["◈","✿","◇","❋","✦","⌁"][i]}</span><strong>${c}</strong><span>Explore collection →</span>`;host.append(a)});
}
function openCart(){ $("#cartDrawer")?.classList.add("open");$("#cartBackdrop")?.classList.add("show");$("#cartDrawer")?.setAttribute("aria-hidden","false");}
function closeCart(){ $("#cartDrawer")?.classList.remove("open");$("#cartBackdrop")?.classList.remove("show");$("#cartDrawer")?.setAttribute("aria-hidden","true");}
async function postWp(path,data){
 if(!config.wordpressUrl)return {configured:false};
 const url=config.wordpressUrl.replace(/\/+$/,"")+"/wp-json/jgu/v1/"+path;
 const res=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!res.ok)throw new Error("WordPress returned "+res.status);
 return {configured:true,data:await res.json()};
}
function buildOrderMessage(data){
 const lines=data.items.map(i=>`• ${i.name} | ${i.size} | Qty: ${i.qty}`).join("\n");
 return `Hello Jaimini Gruh Udyog, I would like to place an order:\n\n${lines}\n\nName: ${data.customer.name}\nPhone: ${data.customer.phone}\nFulfilment: ${data.customer.fulfilment}${data.customer.address?`\nAddress: ${data.customer.address}`:""}${data.customer.note?`\nNote: ${data.customer.note}`:""}\n\nPlease confirm availability and final prices.`;
}
document.addEventListener("DOMContentLoaded",()=>{
 $("#year") && ($("#year").textContent=new Date().getFullYear());
 const saved=localStorage.getItem("jgu_theme");if(saved==="dark")document.body.classList.add("dark");
 $("#themeToggle")?.addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("jgu_theme",document.body.classList.contains("dark")?"dark":"light");$("#themeToggle span").textContent=document.body.classList.contains("dark")?"Light":"Dark"});
 $("#menuToggle")?.addEventListener("click",()=>{const nav=$("#mainNav");nav.classList.toggle("open");$("#menuToggle").setAttribute("aria-expanded",nav.classList.contains("open"))});
 $("#cartOpen")?.addEventListener("click",openCart);$("#viewCartButton")?.addEventListener("click",openCart);$("#cartClose")?.addEventListener("click",closeCart);$("#cartBackdrop")?.addEventListener("click",closeCart);
 $("#cartItems")?.addEventListener("click",e=>{const id=e.target.dataset.remove;if(id){cart=cart.filter(x=>x.id!==id);saveCart()}});
 renderHomeCategories();renderFilters();renderProducts();updateCartUI();
 $("#productSearch")?.addEventListener("input",renderProducts);$("#sortProducts")?.addEventListener("change",renderProducts);
 if(location.hash&&$("#categoryFilters")){const c=decodeURIComponent(location.hash.slice(1));const b=$$(".filter-chip").find(x=>x.dataset.category===c);if(b)b.click();}
 $("#checkoutForm")?.elements.fulfilment.addEventListener("change",e=>{$("#addressLabel").hidden=e.target.value!=="Delivery";});
 $("#checkoutForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!cart.length){toast("Your cart is empty");return;}
  const f=new FormData(e.currentTarget);const data={items:cart.map(i=>{const p=JGU_PRODUCTS.find(x=>x.id===i.id);return {id:i.id,name:p.name,category:p.category,size:i.size,qty:i.qty,unit_price:p.price}}),customer:{name:f.get("customerName"),phone:f.get("phone"),fulfilment:f.get("fulfilment"),address:f.get("address"),note:f.get("note")}};
  const msg=buildOrderMessage(data);
  try{await postWp("orders",data);}catch(err){console.warn(err);toast("WordPress save failed; WhatsApp will still open.");}
  const url="https://wa.me/"+config.whatsappNumber+"?text="+encodeURIComponent(msg);
  window.open(url,"_blank","noopener");
 });
 $("#reviewForm")?.addEventListener("submit",async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);const data={name:f.get("name"),rating:Number(f.get("rating")),review:f.get("review")};
  try{await postWp("reviews",data);toast("Thank you! Your review was submitted for approval.");e.currentTarget.reset();}
  catch(err){toast(config.wordpressUrl?"Could not save review. Please try again.":"Connect WordPress to save reviews.");}
 });
 $("#contactForm")?.addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.currentTarget);const msg=`Hello, my name is ${f.get("name")}.\nContact: ${f.get("contact")}\n${f.get("message")}`;window.open("https://wa.me/"+config.whatsappNumber+"?text="+encodeURIComponent(msg),"_blank","noopener");});
});
})();