/* ALQEES zero-dependency tests. Run: node tests/run-tests.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "..");
let pass = 0; const ok = (name, fn) => Promise.resolve().then(fn).then(() => { pass++; console.log("ok -", name); });

const store = {};
const sandbox = { console, crypto: require("crypto").webcrypto, TextEncoder,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k,v)=>store[k]=String(v) },
  setTimeout, module: { exports: {} } };
sandbox.globalThis = sandbox; vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,"js/products.js"),"utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(root,"js/alqees.js"),"utf8"), sandbox);
const A = sandbox.module.exports, P = vm.runInContext("ALQEES_PRODUCTS", sandbox);

(async () => {
  await ok("coming-soon guard on", () => assert.strictEqual(A.storeComingSoon(), true));
  await ok("size pricing AQ-02", () => { const p=P.find(x=>x.id===2);
    assert.strictEqual(A.variantPrice(p,"Unstitched"),6999);
    ["S","M","L"].forEach(s=>assert.strictEqual(A.variantPrice(p,s),8499)); });
  await ok("cart subtotal + qty cap", () => {
    assert.strictEqual(A.cartSubtotal([{id:2,size:"M",qty:2}]),16998);
    assert.strictEqual(A.maxCartQty({stock:50}),10); assert.strictEqual(A.maxCartQty({stock:3}),3); });
  await ok("addToCart blocked in coming-soon", () => assert.strictEqual(A.addToCart(2,"M",1).length,0));
  await ok("order IDs format+unique", () => { const s=new Set();
    for(let i=0;i<5000;i++){ const id=A.makeOrderId(); assert.match(id,/^AQ-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/); s.add(id);} assert.strictEqual(s.size,5000); });
  await ok("phone hash stable+normalized", async () => {
    const h=await A.phoneHash("0300-0000000"); assert.match(h,/^[0-9a-f]{64}$/);
    assert.strictEqual(h, await A.phoneHash("+92 300 0000000"));
    assert.notStrictEqual(h, await A.phoneHash("03011111111")); });
  await ok("tracking payload has no PII", async () => {
    const o={id:"AQ-ABC234",status:"Pending",customer:{name:"X",phone:"0300",email:"a@b.c"},
      items:[{id:1,code:"AQ-01",name:"N",size:"M",qty:1,price:100}],subtotal:100,total:100,
      deliveryCharge:null,deliveryNote:"",paymentMethod:"Cash on Delivery",createdAt:"2026-01-01"};
    const t=A.trackingPayload(o,"a".repeat(64));
    assert.ok(!("customer" in t)); assert.ok(!JSON.stringify(t).includes("0300")); });
  await ok("internal links exist", () => {
    const htmls=[]; (function walk(d){ for(const e of fs.readdirSync(d,{withFileTypes:true})){
      if(e.isDirectory()) walk(path.join(d,e.name)); else if(e.name.endsWith(".html")) htmls.push(path.join(d,e.name)); } })(root);
    let checked=0; const missing=[];
    for(const f of htmls){ const txt=fs.readFileSync(f,"utf8");
      for(const m of txt.matchAll(/(?:href|src)="([^"#]+)"/g)){ let u=m[1].split("?")[0];
        if(/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)||u.includes('${') || u.includes("'")||u==="") continue;
        const target=u.startsWith("/")?path.join(root,u.replace(/^\/Alqees\//,"")):path.resolve(path.dirname(f),u);
        checked++; if(!fs.existsSync(target)) missing.push(path.relative(root,f)+" -> "+u); } }
    assert.ok(checked>300, "checked "+checked); assert.deepStrictEqual(missing,[]); });
  await ok("rules file sanity", () => { const r=fs.readFileSync(path.join(root,"docs/FIREBASE-RULES.txt"),"utf8");
    ["rules_version = '2'","match /orders/","match /tracking/","match /users/","match /messages/","email_verified","newsletter"].forEach(s=>assert.ok(r.includes(s),"missing "+s)); });
  await ok("sitemap + canonical", () => { const s=fs.readFileSync(path.join(root,"sitemap.xml"),"utf8");
    for(let i=1;i<=8;i++) assert.ok(s.includes("id="+i),"sitemap id "+i);
    assert.ok(fs.readFileSync(path.join(root,"index.html"),"utf8").includes('rel="canonical"')); });
  console.log(`\nAll ${pass} tests passed.`);
})().catch(e => { console.error("FAIL:", e.message); process.exit(1); });
