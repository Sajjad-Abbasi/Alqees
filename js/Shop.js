document.addEventListener("DOMContentLoaded",()=>{
  const params=new URLSearchParams(location.search);
  const rawCategory=(params.get("category")||"all").toLowerCase();
  const startCategory=["winter","summer"].includes(rawCategory)?rawCategory:"all";
  const startQuery=(params.get("q")||"").toLowerCase();
  const title=document.getElementById("shopTitle");
  const titles={all:"All Collections",winter:"Winter Collection",summer:"Summer Collection"};
  const radio=document.querySelector(`input[name="category"][value="${startCategory}"]`);
  if(radio) radio.checked=true;
  const priceRange=document.getElementById("priceRange");
  const priceLabel=document.getElementById("priceLabel");
  const ratingFilter=document.getElementById("ratingFilter");
  const sortSelect=document.getElementById("sortSelect");
  const resultCount=document.getElementById("resultCount");
  function apply(){
    const category=document.querySelector('input[name="category"]:checked')?.value||"all";
    title.textContent=titles[category]||titles.all;
    priceLabel.textContent=money(priceRange.value);
    let list=ALQEES_PRODUCTS.filter(p=>
      (category==="all"||p.category===category) &&
      p.price<=Number(priceRange.value) &&
      (!ratingFilter.checked||Number(p.rating)>=4.8) &&
      (!startQuery||(p.name+" "+p.code+" "+p.category).toLowerCase().includes(startQuery))
    );
    if(sortSelect.value==="low") list=[...list].sort((a,b)=>a.price-b.price);
    if(sortSelect.value==="high") list=[...list].sort((a,b)=>b.price-a.price);
    if(sortSelect.value==="rating") list=[...list].sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
    resultCount.textContent=ALQEES_PRODUCTS.length===0 ? "First Collection Coming Soon"
      : list.length+(list.length===1?" product":" products")+(category!=="all"&&list.length===0?" in this collection yet. Please view all collections.":"");
    renderProducts(document.getElementById("shopProducts"),list);
  }
  document.querySelectorAll('input[name="category"]').forEach(el=>el.addEventListener("change",apply));
  [priceRange,ratingFilter,sortSelect].forEach(el=>el.addEventListener("input",apply));
  document.getElementById("clearFilters")?.addEventListener("click",()=>{
    document.querySelector('input[name="category"][value="all"]').checked=true;
    priceRange.value=10000;ratingFilter.checked=false;sortSelect.value="featured";apply();
  });
  const toggle=document.getElementById("filterToggle"),filters=document.getElementById("filters");
  toggle?.addEventListener("click",()=>{
    const open=filters.classList.toggle("open");
    toggle.setAttribute("aria-expanded",String(open));
    toggle.textContent=open?"Close Filters":"Filters";
  });
  document.querySelectorAll('input[name="category"]').forEach(el=>{
    const count=el.value==="all"?ALQEES_PRODUCTS.length:ALQEES_PRODUCTS.filter(p=>p.category===el.value).length;
    el.closest("label").append(" ("+count+")");
  });
  apply();
  document.addEventListener("alqees:inventory-loaded", apply);
  loadInventory();
});
