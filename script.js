/* SmartStock BI — standalone browser demo.
   Data is persisted in localStorage. No server or external libraries required. */
"use strict";
const $ = (selector) => document.querySelector(selector);
const STORAGE_KEY = "smartstock-bi-demo-v1";
const formatNumber = (n) => new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 }).format(n);
const money = (n) => "EGP " + formatNumber(n);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const dateKey = (d = new Date()) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
};
const shortDate = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const randomId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function sampleData() {
  const products = [
    {id:"p1",sku:"EL-001",name:"Wireless Keyboard",category:"Accessories",stock:20,reorder:15,price:850,cost:530},
    {id:"p2",sku:"EL-002",name:"Wireless Mouse",category:"Accessories",stock:8,reorder:10,price:420,cost:240},
    {id:"p3",sku:"EL-003",name:"USB-C Cable",category:"Cables",stock:32,reorder:12,price:180,cost:90},
    {id:"p4",sku:"EL-004",name:"Bluetooth Headphones",category:"Audio",stock:14,reorder:5,price:1200,cost:760},
    {id:"p5",sku:"EL-005",name:"Power Bank 10,000 mAh",category:"Power",stock:4,reorder:7,price:950,cost:610},
    {id:"p6",sku:"EL-006",name:"Laptop Stand",category:"Accessories",stock:18,reorder:6,price:620,cost:350},
    {id:"p7",sku:"EL-007",name:"USB Hub",category:"Cables",stock:11,reorder:5,price:550,cost:310},
    {id:"p8",sku:"EL-008",name:"Portable Speaker",category:"Audio",stock:6,reorder:6,price:1100,cost:690},
    {id:"p9",sku:"EL-009",name:"Fast Charger",category:"Power",stock:25,reorder:8,price:490,cost:275}
  ];
  // Historical sample transactions are already reflected in the starting stock snapshot.
  const sales = [];
  let id = 1;
  const history = [
    [[0,2],[2,3],[7,1]], [[1,3],[5,2],[2,2]], [[3,2],[2,5],[4,1]],
    [[0,3],[8,4],[6,2]], [[3,1],[1,4],[4,2]], [[0,2],[7,2],[2,5]],
    [[1,3],[8,2],[3,1],[5,2]]
  ];
  history.forEach((day,i) => day.forEach(([p,q]) => {
    const product=products[p];
    sales.push({id:"s"+id++,productId:product.id,name:product.name,date:daysAgo(6-i),quantity:q,price:product.price,cost:product.cost});
  }));
  return {products,sales};
}
let storageAvailable = true;
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(saved && Array.isArray(saved.products) && Array.isArray(saved.sales)) return saved;
  } catch { storageAvailable = false; }
  return sampleData();
}
let data=loadData();
function saveData() {
  try {localStorage.setItem(STORAGE_KEY, JSON.stringify(data));}
  catch {storageAvailable=false;}
}
saveData();
let page="dashboard";
let toastTimer;
function toast(message) {
  const t=$("#toast"); t.textContent=message; t.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),3500);
}
const low = p => p.stock <= p.reorder;
const initials = p => p.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
const keyDays = () => Array.from({length:7},(_,i)=>daysAgo(6-i));
const lastWeek = () => {
  const dates=new Set(keyDays());
  return data.sales.filter(s=>dates.has(s.date));
};
const revenue = sales => sales.reduce((sum,s)=>sum+s.quantity*s.price,0);
const profit = sales => sales.reduce((sum,s)=>sum+s.quantity*(s.price-s.cost),0);
const units = sales => sales.reduce((sum,s)=>sum+s.quantity,0);
function productMetrics(product) {
  const sales = lastWeek().filter(s=>s.productId===product.id);
  const sold=units(sales);
  const average=sold/7;
  const forecast=Math.ceil(average*7 - 1e-9);
  return {product,sold,average,forecast,revenue:revenue(sales),suggested:Math.max(0,forecast+product.reorder-product.stock)};
}
function stat(label,value,note,symbol,warning=false) {
  return '<div class="stat '+(warning?'warning':'')+'"><div class="stat-top"><span>'+esc(label)+'</span><span class="stat-symbol" aria-hidden="true">'+esc(symbol)+'</span></div><div class="stat-value">'+esc(value)+'</div><div class="stat-note">'+esc(note)+'</div></div>';
}
function setPage(newPage) {
  if(!["dashboard","inventory","sales","analytics"].includes(newPage))newPage="dashboard";
  page=newPage;
  document.querySelectorAll(".page").forEach(el=>el.hidden=el.id!==page);
  document.querySelectorAll(".nav-link").forEach(el=>{
    const selected=el.dataset.page===page;
    el.classList.toggle("active",selected);
    if(selected)el.setAttribute("aria-current","page"); else el.removeAttribute("aria-current");
  });
  $("#breadcrumb").textContent={dashboard:"Overview",inventory:"Inventory",sales:"Sales",analytics:"BI & Forecast"}[page];
  $(".sidebar").classList.remove("open");
  renderAll();window.scrollTo(0,0);
}
function renderDashboard() {
  const week=lastWeek(), alerts=data.products.filter(low);
  $("#nav-alerts").textContent=alerts.length||"";
  const stockValue=data.products.reduce((sum,p)=>sum+p.stock*p.cost,0);
  $("#stats").innerHTML=stat("Sales revenue",money(revenue(week)),"Last 7 days","↗")+
    stat("Gross profit",money(profit(week)),"Revenue − product cost","◉")+
    stat("Inventory value",money(stockValue),"Current stock at cost","▤")+
    stat("Low-stock items",String(alerts.length),data.products.length+" products monitored","!",true);
  const days=keyDays(), values=days.map(day=>revenue(week.filter(s=>s.date===day)));
  const max=Math.max(1000,Math.ceil(Math.max(...values)/1000)*1000);
  $("#sales-chart").innerHTML='<div class="axis">'+[1,.75,.5,.25,0].map(n=>'<span>'+formatNumber(max*n)+'</span>').join("")+'</div><div class="chart-main"><div class="chart-grid"></div><div class="bars">'+values.map((v,i)=>'<div class="bar-wrap" title="'+esc(shortDate(days[i])+": "+money(v))+'"><div class="chart-bar" role="img" aria-label="'+money(v)+'" style="--bar-height:'+v/max*100+'%"></div></div>').join("")+'</div><div class="chart-labels">'+days.map(d=>'<span>'+shortDate(d)+'</span>').join("")+'</div></div>';
  $("#low-stock-list").innerHTML=alerts.length?alerts.slice(0,4).map(p=>'<div class="alert-item"><span class="product-icon">'+esc(initials(p))+'</span><div class="item-details"><strong>'+esc(p.name)+'</strong><small>Reorder level: '+p.reorder+'</small></div><span class="stock-count">'+p.stock+' left</span></div>').join(""):'<div class="empty">All products are above their reorder levels.</div>';
  const top=data.products.map(productMetrics).filter(m=>m.sold>0).sort((a,b)=>b.sold-a.sold).slice(0,4);
  $("#top-products").innerHTML=top.length?top.map(m=>productBar(m.product.name,m.sold+" units",m.sold/top[0].sold,money(m.revenue),false)).join(""):'<div class="empty">Record a sale to see product trends.</div>';
  $("#recent-sales").innerHTML=data.sales.length?[...data.sales].reverse().slice(0,4).map(s=>'<div class="mini-row"><span class="product-icon">↗</span><div class="item-details"><strong>'+esc(s.name)+'</strong><small>'+shortDate(s.date)+' · '+s.quantity+' units</small></div><div class="amount">'+money(s.price*s.quantity)+'</div></div>').join(""):'<div class="empty">No sales recorded.</div>';
}
function productBar(name,detail,fraction,amount,showAmount=true) {
  return '<div class="mini-row"><div class="item-details"><strong>'+esc(name)+'</strong><small>'+esc(detail)+'</small><div class="progress-mini"><div style="width:'+Math.max(0,Math.min(100,fraction*100))+'%"></div></div></div>'+(showAmount?'<span class="amount">'+esc(amount)+'</span>':'')+'</div>';
}
function renderInventory() {
  const category=$("#category-filter");
  const selected=category.value;
  category.innerHTML='<option value="">All categories</option>'+[...new Set(data.products.map(p=>p.category))].sort().map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join("");
  if([...category.options].some(o=>o.value===selected))category.value=selected;
  const query=$("#product-search").value.trim().toLowerCase();
  const stock=$("#stock-filter").value;
  const products=data.products.filter(p=>(p.name+" "+p.sku+" "+p.category).toLowerCase().includes(query)&&(!category.value||p.category===category.value)&&(!stock||(stock==="low"?low(p):!low(p))));
  $("#inventory-body").innerHTML=products.length?products.map(p=>'<tr><td><div class="cell-product"><span class="product-icon">'+esc(initials(p))+'</span><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.sku)+'</small></div></div></td><td>'+esc(p.category)+'</td><td><strong>'+p.stock+'</strong></td><td>'+p.reorder+'</td><td>'+money(p.price)+'</td><td><span class="pill '+(low(p)?'low':'ok')+'">'+(p.stock===0?'Out of stock':low(p)?'Low stock':'Healthy')+'</span></td><td><div class="actions"><button class="action-small" data-action="restock" data-id="'+esc(p.id)+'">Restock</button><button class="action-small" data-action="sale" data-id="'+esc(p.id)+'" '+(p.stock===0?'disabled':'')+'>Sell</button></div></td></tr>').join(""):'<tr><td colspan="7" class="empty">No matching products.</td></tr>';
  $("#inventory-footer").textContent=products.length+" of "+data.products.length+" products";
}
function renderSales() {
  const query=$("#sales-search").value.trim().toLowerCase();
  const sales=[...data.sales].reverse().filter(s=>(s.name+" "+s.date).toLowerCase().includes(query));
  $("#sale-stats").innerHTML=stat("Total revenue",money(revenue(data.sales)),"All transactions","↗")+stat("Gross profit",money(profit(data.sales)),"Revenue − product cost","◉")+stat("Units sold",formatNumber(units(data.sales)),data.sales.length+" transactions","⇄");
  $("#sales-body").innerHTML=sales.length?sales.map(s=>'<tr><td>'+shortDate(s.date)+'</td><td><strong>'+esc(s.name)+'</strong></td><td>'+s.quantity+'</td><td>'+money(s.price)+'</td><td>'+money(s.price*s.quantity)+'</td><td>'+money((s.price-s.cost)*s.quantity)+'</td></tr>').join(""):'<tr><td colspan="6" class="empty">No matching transactions.</td></tr>';
  $("#sales-footer").textContent=sales.length+" of "+data.sales.length+" transactions";
}
function forecastRows() {return data.products.map(productMetrics).sort((a,b)=>b.suggested-a.suggested || b.sold-a.sold);}
function renderAnalytics() {
  const week=lastWeek(), rows=forecastRows(), total=rows.reduce((s,m)=>s+m.forecast,0), reorder=rows.filter(m=>m.suggested>0).length;
  $("#analytics-stats").innerHTML=stat("7-day sales",money(revenue(week)),"Recorded revenue","↗")+stat("Forecast demand",formatNumber(total)+" units","Next 7 days","◫")+stat("Reorder suggestions",String(reorder),"Products needing replenishment","!",true);
  $("#forecast-body").innerHTML=rows.map(m=>'<tr><td><strong>'+esc(m.product.name)+'</strong></td><td>'+m.sold+'</td><td>'+m.average.toFixed(1)+'</td><td>'+m.forecast+'</td><td>'+m.product.stock+'</td><td><span class="pill '+(m.suggested?'low':'ok')+'">'+(m.suggested?m.suggested+' units':'None')+'</span></td></tr>').join("");
  const sorted=[...rows].sort((a,b)=>b.revenue-a.revenue).filter(m=>m.revenue>0);
  $("#revenue-products").innerHTML=sorted.length?sorted.map(m=>productBar(m.product.name,m.sold+" units",m.revenue/sorted[0].revenue,money(m.revenue))).join(""):'<div class="empty">No revenue in the last 7 days.</div>';
}
function renderAll() {renderDashboard();renderInventory();renderSales();renderAnalytics();}
let formMode="sale";
function field(label,name,type="text",attrs="") {return '<label class="field">'+label+'<input name="'+name+'" type="'+type+'" '+attrs+' required></label>';}
function optionList(selected,onlyAvailable) {
  return data.products.filter(p=>!onlyAvailable||p.stock>0).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+' ('+p.stock+' in stock)</option>').join("");
}
function openDialog(mode,id) {
  formMode=mode;
  $("#form-error").textContent="";
  const fields=$("#dialog-fields");
  if(mode==="add") {
    $("#dialog-title").textContent="Add product";
    $("#submit-action").textContent="Add to inventory";
    fields.innerHTML=field("Product name","name","text",'maxlength="70" placeholder="e.g. Mechanical Keyboard"')+
      '<div class="fields-two">'+field("SKU","sku","text",'maxlength="30" placeholder="EL-010"')+field("Category","category","text",'maxlength="40" placeholder="Accessories"')+'</div>'+
      '<div class="fields-two">'+field("Starting stock","stock","number",'min="0" max="1000000" step="1" value="10"')+field("Reorder level","reorder","number",'min="0" max="1000000" step="1" value="5"')+'</div>'+
      '<div class="fields-two">'+field("Unit cost (EGP)","cost","number",'min="0" max="1000000" step="0.01"')+field("Sell price (EGP)","price","number",'min="0.01" max="1000000" step="0.01"')+'</div>';
  } else {
    const sale=mode==="sale";
    if(sale&&!data.products.some(p=>p.stock>0)){toast("No stock available. Restock a product first.");return;}
    $("#dialog-title").textContent=sale?"Record sale":"Restock product";
    $("#submit-action").textContent=sale?"Confirm sale":"Add stock";
    fields.innerHTML='<label class="field">Product<select name="productId" id="dialog-product" required>'+optionList(id,sale)+'</select></label>'+
      field(sale?"Quantity sold":"Quantity to add","quantity","number",'min="1" max="1000000" step="1" value="1"')+
      '<div class="sale-preview" id="dialog-preview" aria-live="polite"></div>';
    $("#dialog-product").addEventListener("change",updatePreview);
    fields.querySelector("[name=quantity]").addEventListener("input",updatePreview);
    updatePreview();
  }
  $("#action-dialog").showModal();
}
function updatePreview() {
  const p=data.products.find(p=>p.id===$("#dialog-product").value);
  const qty=Number($("#dialog-fields [name=quantity]").value)||0;
  if(!p)return;
  if(formMode==="sale") {
    $("#dialog-fields [name=quantity]").max=p.stock;
    $("#dialog-preview").textContent="Available: "+p.stock+" units · Sale total: "+money(p.price*qty)+" · Remaining: "+(p.stock-qty);
  } else {$("#dialog-preview").textContent="Current stock: "+p.stock+" · After restock: "+(p.stock+qty);}
}
$("#action-form").addEventListener("submit",e=>{
  e.preventDefault();const v=Object.fromEntries(new FormData(e.target));const error=$("#form-error");
  if(formMode==="add") {
    const name=v.name.trim(),sku=v.sku.trim(),category=v.category.trim(),stock=Number(v.stock),reorder=Number(v.reorder),price=Number(v.price),cost=Number(v.cost);
    if(!name||!sku||!category){error.textContent="Please enter a product name, SKU and category.";return;}
    if(data.products.some(p=>p.sku.toLowerCase()===sku.toLowerCase())){error.textContent="A product with that SKU already exists.";return;}
    if(!Number.isInteger(stock)||stock<0||!Number.isInteger(reorder)||reorder<0||!Number.isFinite(cost)||cost<0||!Number.isFinite(price)||price<=0){error.textContent="Please enter valid quantities and prices.";return;}
    data.products.push({id:randomId(),name,sku,category,stock,reorder,price,cost});toast(name+" added to inventory.");
  } else {
    const p=data.products.find(p=>p.id===v.productId),q=Number(v.quantity);
    if(!p||!Number.isInteger(q)||q<=0){error.textContent="Enter a positive whole-number quantity.";return;}
    if(formMode==="sale"){
      if(q>p.stock){error.textContent="Not enough stock. Available: "+p.stock;return;}
      p.stock-=q;
      data.sales.push({id:randomId(),productId:p.id,name:p.name,date:dateKey(),quantity:q,price:p.price,cost:p.cost});
      toast("Sale recorded. "+p.name+": "+p.stock+" left."+(low(p)?" Low-stock alert!":""));
    }else{p.stock+=q;toast("Restocked "+p.name+". New quantity: "+p.stock);}
  }
  saveData();renderAll();$("#action-dialog").close();
});
$("#close-dialog").addEventListener("click",()=>$("#action-dialog").close());
$("#cancel-dialog").addEventListener("click",()=>$("#action-dialog").close());
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]");
  if(nav){setPage(nav.dataset.page);return;}
  const action=e.target.closest("[data-action]");
  if(action){if(action.dataset.action==="low-stock"){$("#stock-filter").value="low";$("#product-search").value="";$("#category-filter").value="";setPage("inventory");}else openDialog(action.dataset.action,action.dataset.id);}
});
$(".brand").addEventListener("click",e=>{e.preventDefault();setPage("dashboard");});
$("#menu-toggle").addEventListener("click",()=>$(".sidebar").classList.toggle("open"));
["product-search","category-filter","stock-filter"].forEach(id=>$("#"+id).addEventListener(id==="product-search"?"input":"change",renderInventory));
$("#sales-search").addEventListener("input",renderSales);
$("#reset-demo").addEventListener("click",()=>{if(confirm("Reset all products and transactions to the original sample data?")){data=sampleData();saveData();$("#product-search").value="";$("#category-filter").value="";$("#stock-filter").value="";$("#sales-search").value="";renderAll();setPage("dashboard");toast("Sample data restored.");}});
function csvCell(value) {
  let s=String(value);
  if(typeof value==="string"&&/^[=+\-@\t\r]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function downloadCSV(name,headers,rows) {
  const csv="\uFEFF"+[headers,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("CSV report downloaded.");
}
$("#export-inventory").addEventListener("click",()=>downloadCSV("smartstock_inventory.csv",["SKU","Product","Category","On hand","Reorder level","Cost EGP","Price EGP","Status"],data.products.map(p=>[p.sku,p.name,p.category,p.stock,p.reorder,p.cost,p.price,low(p)?"Low stock":"Healthy"])));
$("#export-sales").addEventListener("click",()=>downloadCSV("smartstock_sales.csv",["Date","Product","Quantity","Unit price EGP","Revenue EGP","Gross profit EGP"],data.sales.map(s=>[s.date,s.name,s.quantity,s.price,s.quantity*s.price,s.quantity*(s.price-s.cost)])));
$("#export-forecast").addEventListener("click",()=>downloadCSV("smartstock_forecast.csv",["Product","Units sold past 7 days","Average daily","Forecast next 7 days","On hand","Suggested reorder"],forecastRows().map(m=>[m.product.name,m.sold,m.average.toFixed(2),m.forecast,m.product.stock,m.suggested])));
$("#today").textContent=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
setPage("dashboard");
if(!storageAvailable)toast("Browser storage is unavailable; changes will last only in this session.");