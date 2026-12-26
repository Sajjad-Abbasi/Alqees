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
  await ok("catalog empty, no sample products", () => {
    assert.strictEqual(P.length,0); assert.strictEqual(A.findProduct(1),undefined);
    const el={innerHTML:""}; A.renderProducts(el,[]);
    assert.ok(el.innerHTML.includes("First Collection Coming Soon"));
    assert.ok(!/AQ-0[1-8]|Sample|Rs\./.test(el.innerHTML)); });
  await ok("size pricing synthetic product", () => { const p={price:6999,oldPrice:9990,stock:10};
    assert.strictEqual(A.variantPrice(p,"Unstitched"),6999);
    ["S","M","L"].forEach(s=>assert.strictEqual(A.variantPrice(p,s),8499));
    assert.strictEqual(A.variantOldPrice(p,"M"),11490); });
  await ok("cart subtotal + qty cap", () => {
    assert.strictEqual(A.cartSubtotal([{id:2,size:"M",qty:2}]),0); /* empty catalog: unknown items add nothing */
    assert.strictEqual(A.maxCartQty({stock:50}),10); assert.strictEqual(A.maxCartQty({stock:3}),3); });
  await ok("addToCart blocked (coming-soon + empty catalog)", () => assert.strictEqual(A.addToCart(1,"M",1).length,0));
  await ok("order IDs format+unique", () => { const s=new Set();
    for(let i=0;i<5000;i++){ const id=A.makeOrderId(); assert.match(id,/^AQ-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/); s.add(id);} assert.strictEqual(s.size,5000); });
  await ok("phone hash stable+normalized", async () => {
    const h=await A.phoneHash("0300-0000000"); assert.match(h,/^[0-9a-f]{64}$/);
    assert.strictEqual(h, await A.phoneHash("+92 300 0000000"));
    assert.notStrictEqual(h, await A.phoneHash("03011111111")); });
  await ok("salted phone hash + transition", async () => {
    const salted=await A.phoneHash("0300-0000000","AQ-ABC234");
    assert.match(salted,/^[0-9a-f]{64}$/);
    assert.notStrictEqual(salted, await A.phoneHash("0300-0000000")); /* differs from old unsalted */
    assert.notStrictEqual(salted, await A.phoneHash("0300-0000000","AQ-XYZ789")); /* per-order salt */
    assert.strictEqual(salted, await A.phoneHash("+92 300 0000000","aq-abc234")); /* normalized */
    assert.ok(await A.phoneMatchesHash("03000000000","AQ-ABC234",salted));
    assert.ok(await A.phoneMatchesHash("03000000000","AQ-ABC234",await A.phoneHash("03000000000"))); /* old hash still tracks */
    assert.ok(!(await A.phoneMatchesHash("03011111111","AQ-ABC234",salted))); });
  await ok("tracking payload has no PII, carries courier", async () => {
    const o={id:"AQ-ABC234",status:"Shipped",courierTracking:"TCS-123",customer:{name:"X",phone:"0300",email:"a@b.c"},
      items:[{id:101,code:"AQ-101",name:"N",size:"M",qty:1,price:100}],subtotal:100,total:100,
      deliveryCharge:null,deliveryNote:"",paymentMethod:"Cash on Delivery",createdAt:"2026-01-01"};
    const t=A.trackingPayload(o,"a".repeat(64));
    assert.ok(!("customer" in t)); assert.ok(!JSON.stringify(t).includes("a@b.c"));
    assert.strictEqual(t.courierTracking,"TCS-123"); });
  await ok("stock decrements grouped per size", () => {
    const d=A.stockDecrements([{id:2,size:"M",qty:2},{id:2,size:"S",qty:1},{id:1,size:"Unstitched",qty:3},{id:2,size:"M",qty:1}]);
    assert.strictEqual(JSON.stringify(d),JSON.stringify([{id:1,sizes:{Unstitched:3,S:0,M:0,L:0}},{id:2,sizes:{Unstitched:0,S:1,M:3,L:0}}])); });
  await ok("applyStockDecrement exact + floor", () => {
    const stock={Unstitched:5,S:2,M:3,L:0};
    assert.strictEqual(JSON.stringify(A.applyStockDecrement(stock,{Unstitched:5,S:0,M:3,L:0})),
      JSON.stringify({Unstitched:0,S:2,M:0,L:0}));
    assert.strictEqual(A.applyStockDecrement(stock,{Unstitched:0,S:3,M:0,L:0}),null); /* not enough S */
    assert.strictEqual(A.applyStockDecrement(stock,{Unstitched:0,S:0,M:0,L:1}),null); /* L already 0 */ });
  await ok("createOrder uid + fulfilment fields", () => {
    const cust={name:"Test",phone:"03000000000",city:"Lahore",address:"Test address here",note:"",email:""};
    const guest=A.createOrder(cust,[]); /* empty catalog: no items to order */
    assert.strictEqual(guest.uid,null); assert.strictEqual(guest.courierTracking,"");
    assert.strictEqual(guest.confirmationNote,""); assert.strictEqual(guest.status,"Pending");
    const signed=A.createOrder(cust,[],{uid:"uid-123"});
    assert.strictEqual(signed.uid,"uid-123");
    const retry=A.createOrder(cust,[],{uid:"uid-123",id:guest.id});
    assert.strictEqual(retry.id,guest.id); /* deterministic id for outbox retry */ });
  await ok("outbox match = same phone + cart only", () => {
    const order={customer:{phone:"0300-0000000"},items:[{id:1,size:"M",qty:1},{id:2,size:"S",qty:2}]};
    assert.ok(A.outboxMatches(order,{phone:"+92 300 0000000"},[{id:2,size:"S",qty:2},{id:1,size:"M",qty:1}]));
    assert.ok(!A.outboxMatches(order,{phone:"03011111111"},[{id:1,size:"M",qty:1},{id:2,size:"S",qty:2}]));
    assert.ok(!A.outboxMatches(order,{phone:"03000000000"},[{id:1,size:"M",qty:2},{id:2,size:"S",qty:2}])); });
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
    ["rules_version = '2'","match /orders/","match /tracking/","match /users/","match /messages/","match /inventory/","email_verified","newsletter","getAfter","orderQtyFor","courierTracking","confirmationNote","resource.data.uid == request.auth.uid"].forEach(s=>assert.ok(r.includes(s),"missing "+s));
    const setup=fs.readFileSync(path.join(root,"docs/FIREBASE-SETUP.md"),"utf8");
    assert.ok(setup.includes("match /inventory/"),"setup rules copy synced"); });
  await ok("sitemap + canonical", () => { const s=fs.readFileSync(path.join(root,"sitemap.xml"),"utf8");
    assert.ok(!s.includes("Product.html?id="),"no product URLs while catalog empty");
    assert.ok(s.includes("Shop.html?category=winter")&&s.includes("Shop.html?category=summer"));
    assert.ok(fs.readFileSync(path.join(root,"index.html"),"utf8").includes('rel="canonical"')); });
  console.log(`\nAll ${pass} tests passed.`);
})().catch(e => { console.error("FAIL:", e.message); process.exit(1); });
