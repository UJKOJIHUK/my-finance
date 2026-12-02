const KEY = "my-finance-pwa-v1";
const defaults = {
  transactions: [],
  categories: [
    {id:crypto.randomUUID(),name:"Продукты",type:"expense"},
    {id:crypto.randomUUID(),name:"Транспорт",type:"expense"},
    {id:crypto.randomUUID(),name:"Жильё",type:"expense"},
    {id:crypto.randomUUID(),name:"Развлечения",type:"expense"},
    {id:crypto.randomUUID(),name:"Здоровье",type:"expense"},
    {id:crypto.randomUUID(),name:"Покупки",type:"expense"},
    {id:crypto.randomUUID(),name:"Зарплата",type:"income"},
    {id:crypto.randomUUID(),name:"Подработка",type:"income"},
    {id:crypto.randomUUID(),name:"Подарки",type:"income"}
  ],
  theme: "system"
};
let data = loadData();
let currentType = "expense";
let categoryType = "expense";
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("ru-RU",{style:"currency",currency:"RUB",maximumFractionDigits:2}).format(n);
const dateToday = () => new Date().toISOString().slice(0,10);
const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function loadData(){try{const saved=JSON.parse(localStorage.getItem(KEY));return saved?{...defaults,...saved}:structuredClone(defaults)}catch{return structuredClone(defaults)}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function monthKey(date){return date.slice(0,7)}
function render(){
  const income=data.transactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expenses=data.transactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  $("balance").textContent=money(income-expenses);$("income").textContent=money(income);$("expenses").textContent=money(expenses);
  const now=new Date(), key=now.toISOString().slice(0,7);
  $("monthLabel").textContent=now.toLocaleDateString("ru-RU",{month:"long",year:"numeric"});
  const monthly=data.transactions.filter(t=>monthKey(t.date)===key);
  const mi=monthly.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const me=monthly.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  $("monthIncome").textContent=money(mi);$("monthExpenses").textContent=money(me);$("donutTotal").textContent=money(me);
  const grouped={};monthly.filter(t=>t.type==="expense").forEach(t=>grouped[t.category]=(grouped[t.category]||0)+t.amount);
  const entries=Object.entries(grouped).sort((a,b)=>b[1]-a[1]);
  const palette=["#5275e8","#20a77a","#f2a64a","#d86d8d","#8c6ad9","#39a6bd","#a1b64b","#e07845"];
  let acc=0;const stops=entries.map(([name,val],i)=>{const start=acc;acc+=me?val/me*100:0;return `${palette[i%palette.length]} ${start}% ${acc}%`});
  $("donut").style.background=entries.length?`conic-gradient(${stops.join(",")})`:"conic-gradient(var(--line) 0 100%)";
  $("categoryStats").innerHTML=entries.length?entries.slice(0,5).map(([name,val],i)=>`<div class="cat-stat"><i class="swatch" style="background:${palette[i%palette.length]}"></i><span>${escapeHTML(name)}</span><b>${money(val)}</b></div>`).join(""):'<div class="empty-small">Пока нет расходов за этот месяц</div>';
  const filter=$("filter").value;
  const list=data.transactions.filter(t=>filter==="all"||t.type===filter).sort((a,b)=>b.date.localeCompare(a.date)||b.created-b.created);
  $("transactions").innerHTML=list.length?list.map(t=>`<div class="transaction" data-id="${t.id}"><div class="transaction-icon">${t.type==="income"?"↗":"↘"}</div><div class="transaction-main"><div class="transaction-name">${escapeHTML(t.category)}</div><div class="transaction-sub">${new Date(t.date+"T12:00:00").toLocaleDateString("ru-RU")}${t.note?" · "+escapeHTML(t.note):""}</div></div><div class="transaction-amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</div></div>`).join(""):'<div class="empty-state">Операций пока нет.<br>Добавьте первый доход или расход.</div>';
  $("categoryChips").innerHTML=data.categories.map(c=>`<span class="chip">${c.type==="income"?"↗":"↘"} ${escapeHTML(c.name)}</span>`).join("");
  applyTheme();
}
function applyTheme(){if(data.theme==="system")document.documentElement.removeAttribute("data-theme");else document.documentElement.dataset.theme=data.theme}
function openTransaction(type="expense",item=null){
  currentType=item?.type||type;$("transactionTitle").textContent=item?"Изменить операцию":"Новая операция";
  $("transactionId").value=item?.id||"";$("amount").value=item?.amount??"";
  $("date").value=item?.date||dateToday();$("note").value=item?.note||"";
  document.querySelectorAll(".type-option").forEach(b=>b.classList.toggle("active",b.dataset.type===currentType));
  fillCategories(item?.category);$("deleteTransaction").classList.toggle("hidden",!item);
  $("transactionDialog").showModal();setTimeout(()=>$("amount").focus(),100);
}
function fillCategories(selected){const list=data.categories.filter(c=>c.type===currentType);$("category").innerHTML=list.map(c=>`<option value="${escapeHTML(c.name)}">${escapeHTML(c.name)}</option>`).join("");if(selected&&list.some(c=>c.name===selected))$("category").value=selected}
document.querySelectorAll("[data-type]").forEach(b=>b.addEventListener("click",()=>{currentType=b.dataset.type;document.querySelectorAll("[data-type]").forEach(x=>x.classList.toggle("active",x===b));fillCategories()}));
$("addExpense").onclick=()=>openTransaction("expense");$("addIncome").onclick=()=>openTransaction("income");
$("transactionForm").addEventListener("submit",e=>{if(e.submitter?.value==="cancel")return;e.preventDefault();const amount=Number($("amount").value);if(!Number.isFinite(amount)||amount<=0){toast("Введите сумму больше нуля");return}if(!$("category").value){toast("Сначала добавьте категорию");return}
 const id=$("transactionId").value;const item={id:id||crypto.randomUUID(),type:currentType,amount,category:$("category").value,date:$("date").value,note:$("note").value.trim(),created:Date.now()};
 if(id){const i=data.transactions.findIndex(t=>t.id===id);if(i>=0)data.transactions[i]=item}else data.transactions.push(item);
 $("transactionDialog").close();save();toast("Операция сохранена")});
$("deleteTransaction").onclick=()=>{const id=$("transactionId").value;if(confirm("Удалить эту операцию?")){data.transactions=data.transactions.filter(t=>t.id!==id);$("transactionDialog").close();save();toast("Операция удалена")}};
$("transactions").addEventListener("click",e=>{const row=e.target.closest(".transaction");if(row){const item=data.transactions.find(t=>t.id===row.dataset.id);if(item)openTransaction(item.type,item)}});
$("filter").onchange=render;
$("manageCategories").onclick=()=>{categoryType="expense";renderCategoryManager();$("categoriesDialog").showModal()};
document.querySelectorAll("[data-cat-type]").forEach(b=>b.addEventListener("click",()=>{categoryType=b.dataset.catType;document.querySelectorAll("[data-cat-type]").forEach(x=>x.classList.toggle("active",x===b));renderCategoryManager()}));
function renderCategoryManager(){$("categoryList").innerHTML=data.categories.filter(c=>c.type===categoryType).map(c=>`<div class="manage-row"><span>${escapeHTML(c.name)}</span><button data-rename="${c.id}">Изменить</button><button data-remove="${c.id}" aria-label="Удалить">×</button></div>`).join("")||'<div class="empty-small">Категорий пока нет</div>'}
$("categoryList").addEventListener("click",e=>{const rename=e.target.closest("[data-rename]");const remove=e.target.closest("[data-remove]");if(rename){const c=data.categories.find(x=>x.id===rename.dataset.rename);const next=prompt("Новое название категории",c.name)?.trim();if(next&&next!==c.name){const old=c.name;c.name=next;data.transactions.forEach(t=>{if(t.type===c.type&&t.category===old)t.category=next});save();renderCategoryManager()}}if(remove){const id=remove.dataset.remove;const c=data.categories.find(x=>x.id===id);if(confirm(`Удалить категорию «${c.name}»? Старые операции сохранятся.`)){data.categories=data.categories.filter(x=>x.id!==id);save();renderCategoryManager()}}});
$("addCategoryBtn").onclick=()=>{const name=$("newCategory").value.trim();if(!name)return;if(data.categories.some(c=>c.type===categoryType&&c.name.toLowerCase()===name.toLowerCase())){toast("Такая категория уже есть");return}data.categories.push({id:crypto.randomUUID(),name,type:categoryType});$("newCategory").value="";save();renderCategoryManager();toast("Категория добавлена")};
$("themeBtn").onclick=()=>{data.theme=data.theme==="system"?"dark":data.theme==="dark"?"light":"system";save();toast("Тема: "+({system:"как на iPhone",dark:"тёмная",light:"светлая"}[data.theme]))};
if("serviceWorker"in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
render();
