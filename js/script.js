document.addEventListener("DOMContentLoaded",()=>{
  const drawHome=()=>renderProducts(document.getElementById("homeProducts"),ALQEES_PRODUCTS.slice(0,8));
  drawHome();
  document.addEventListener("alqees:inventory-loaded",drawHome);
  loadInventory();
  const slides=[...document.querySelectorAll(".hero-slide")];
  const dotsBox=document.getElementById("heroDots");
  let current=0,timer=null;
  slides.forEach((_,i)=>{
    const dot=document.createElement("button");
    dot.className="hero-dot"+(i===0?" active":"");
    dot.setAttribute("aria-label","Slide "+(i+1));
    dot.addEventListener("click",()=>show(i,true));
    dotsBox.appendChild(dot);
  });
  const dots=[...dotsBox.children];
  function show(index,manual=false){
    current=(index+slides.length)%slides.length;
    slides.forEach((s,i)=>s.classList.toggle("active",i===current));
    dots.forEach((d,i)=>d.classList.toggle("active",i===current));
    if(manual) restart();
  }
  function restart(){
    clearInterval(timer);
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData){
      timer=setInterval(()=>{if(!document.hidden)show(current+1)},6000);
    }
  }
  document.getElementById("heroPrev")?.addEventListener("click",()=>show(current-1,true));
  document.getElementById("heroNext")?.addEventListener("click",()=>show(current+1,true));
  document.querySelector(".hero")?.addEventListener("mouseenter",()=>clearInterval(timer));
  document.querySelector(".hero")?.addEventListener("mouseleave",restart);
  restart();
});
