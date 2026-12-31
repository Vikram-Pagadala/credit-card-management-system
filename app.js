import {STORAGE_KEY,CARDS,PERIODS,CATEGORIES,initialState,loadState,transactions,statement,statementRows,utilization,dueStatus,setReference,selectPeriod,recordPayment,toggleRecurring,categoryTotals,exportTransactions,reportRows,money,parseCents,dashboardCharts} from "./model.js?v=20261231-report-range";
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const labels={dashboard:"Dashboard",cards:"Card registry",usage:"Limits & usage",statements:"Statements",transactions:"Transactions",reminders:"Due reminders",payments:"Simulated payments",recurring:"Recurring flags",rewards:"Fees & points",reports:"Reports & export",history:"Activity history"};
const shortcuts=[
 ["cards","▤","Card registry","Browse invented card aliases"],
 ["usage","◒","Limits & usage","Inspect sample balance ratios"],
 ["statements","▧","Statements","Review each period summary"],
 ["transactions","☷","Transaction register","Search and filter sample charges"],
 ["reminders","◷","Due reminders","Simulate due and overdue dates"],
 ["payments","✓","Simulated payments","Record a local sample entry"],
 ["recurring","↻","Recurring flags","Change sample subscription flags"],
 ["rewards","✧","Fees & points","Review arbitrary sample rules"],
 ["reports","▥","Reports & CSV","Analyze categories and export"],
 ["history","◫","Activity history","Filter local activity"]
];
let state,storage=true,view="dashboard",timer;
try{state=loadState(localStorage.getItem(STORAGE_KEY));}catch{state=initialState();storage=false;}
const cardName=id=>CARDS.find(c=>c.id===id)?.nickname||id;
const periodName=id=>PERIODS.find(p=>p.id===id)?.label||id;
const option=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;
const badge=info=>`<span class="badge ${info.kind}">${esc(info.label)}</span>`;
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));storage=true;}catch{storage=false;}}
function toast(message,kind="info"){$("toast").textContent=message+(storage?"":" Browser storage unavailable; changes may not persist.");$("toast").hidden=false;globalThis.PortfolioMotion?.feedback($("toast"),kind==="success"&&!storage?"info":kind);clearTimeout(timer);timer=setTimeout(()=>$("toast").hidden=true,5000);}
function switchView(next){if(!Object.hasOwn(labels,next))return;view=next;$("dashboard-hero").hidden=view!=="dashboard";for(const section of document.querySelectorAll(".view"))section.hidden=section.id!==view;for(const button of document.querySelectorAll("[data-view]")){if(button.dataset.view===view)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");}$("crumb").textContent=labels[view];render();}
function cardHTML(card,mini=false){const usage=utilization(state,card.id);return `<article class="card ${card.color}"><div class="card-top"><span>${card.id}</span><span>SAMPLE</span></div><h3>${card.nickname}</h3><p class="mask">${card.mask}</p><p>${mini?"Sample balance":"Sample balance"}: ${money(usage.balance)}</p>${mini?"":`<p>Sample limit: ${money(card.limit)}</p><p>${card.network}</p>`}</article>`;}
function dueRows(){return PERIODS.flatMap(period=>CARDS.map(card=>({card:card.id,period:period.id,...dueStatus(state,card.id,period.id),outstanding:statement(state,card.id,period.id).outstanding}))).sort((a,b)=>a.due.localeCompare(b.due)||a.card.localeCompare(b.card));}
function renderCardInsights(){
 const d=dashboardCharts(state),s=d.selected;
 const row=(label,display,portion,i)=>`<div class="chart-row"><span>${esc(label)}</span><div class="chart-track" aria-hidden="true"><i class="tone-${i}" style="width:${Math.max(0,Math.min(portion,100))}%"></i></div><strong>${esc(display)}</strong></div>`;
 const panel=(title,sub,content)=>`<article class="insight-card"><h2>${title}</h2><p>${sub}</p>${content}</article>`;
 const dueLabels={cleared:"Cleared",overdue:"Overdue",soon:"Due within 7 days",upcoming:"Upcoming"};
 const count=d.due.reduce((sum,r)=>sum+r.value,0);
 $("card-insights").innerHTML=panel("Statement reconciliation",periodName(state.selected)+" · sample INR",s.charges?row("Recorded sample",money(s.paid),100*s.paid/s.charges,0)+row("Outstanding",money(s.outstanding),100*s.outstanding/s.charges,1):'<p class="chart-empty">No sample charges this period.</p>')+
 panel("Sample limit usage","All periods · not credit scoring",d.usage.map((r,i)=>row(r.label,r.percent.toFixed(2)+"%",r.percent,i)).join("")||'<p class="chart-empty">No sample cards.</p>')+
 panel("Due status overview","All statements · "+esc(state.reference),count?d.due.map((r,i)=>row(dueLabels[r.label],r.value,100*r.value/count,i)).join(""):'<p class="chart-empty">No statements.</p>');
}
function renderDashboard(){
 renderCardInsights();
 const sums=statementRows(state).reduce((a,r)=>({charges:a.charges+r.charges,outstanding:a.outstanding+r.outstanding,paid:a.paid+r.paid}),{charges:0,outstanding:0,paid:0});
 const due=dueRows().filter(row=>row.kind==="overdue"||row.kind==="soon").length;
 const priorId=PERIODS[PERIODS.findIndex(p=>p.id===state.selected)-1]?.id;
 const prior=priorId?CARDS.reduce((a,c)=>{const r=statement(state,c.id,priorId);return {charges:a.charges+r.charges,outstanding:a.outstanding+r.outstanding,paid:a.paid+r.paid}}, {charges:0,outstanding:0,paid:0}):null;
 const comparison=k=>prior?' · prior '+money(prior[k]):' · prior unavailable';
 $("metrics").innerHTML=[["Selected charges",money(sums.charges),"Sample period charges"+comparison("charges")],["Demo outstanding",money(sums.outstanding),"Selected period only"+comparison("outstanding")],["Recorded entries",money(sums.paid),"No actual payment"+comparison("paid")],["Due / overdue",due,"Across sample periods"]].map((m,i)=>`<article class="metric ${i===1?"highlight":""}"><span>${m[0]}</span><strong>${m[1]}</strong><small>${m[2]}</small></article>`).join("");
 $("dash-cards").innerHTML=CARDS.map(c=>cardHTML(c,true)).join("");
 const open=dueRows().filter(r=>r.outstanding>0).slice(0,4);
 $("dash-reminders").innerHTML=open.map(r=>`<div class="row"><div><strong>${cardName(r.card)} · ${periodName(r.period)}</strong><small>${r.due} · ${money(r.outstanding)}</small></div>${badge(r)}</div>`).join("")||"<p>No sample outstanding statements.</p>";
}
function renderCards(){$("card-list").innerHTML=CARDS.map(c=>cardHTML(c)).join("");}
function renderUsage(){$("usage-output").innerHTML=CARDS.map(c=>{const u=utilization(state,c.id);return `<article class="usage-row"><div><strong>${c.nickname}</strong><small>${c.mask}</small></div><div class="progress" role="img" aria-label="${u.percent}% illustrative utilization"><span style="width:${Math.max(0,Math.min(100,u.percent))}%"></span></div><div class="pct">${u.percent.toFixed(2)}%</div><div class="details"><span>Sample limit <strong>${money(u.limit)}</strong></span><span>Demo outstanding <strong>${money(u.balance)}</strong></span><span>Illustrative difference <strong>${money(u.available)}</strong></span></div></article>`;}).join("");}
function table(headers,rows){return `<table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${headers.length}">No matching sample records.</td></tr>`}</tbody></table>`;}
function renderStatements(){
 $("statement-output").innerHTML=`<div class="heading"><div><p class="eyebrow">${periodName(state.selected)}</p><h2>Sample statements</h2></div></div>`+table(["Sample card","Charges","Sample fee included","Demo entries","Outstanding","Due date","Local status"],statementRows(state).map(r=>{const d=dueStatus(state,r.card,r.period);return [cardName(r.card),money(r.charges),money(r.fees),money(r.paid),money(r.outstanding),d.due,badge(d)];}));
}
function renderTransactions(){
 const card=$("tx-card").value||"all",category=$("tx-category").value||"all",query=$("tx-search").value.trim().toLowerCase();
 const rows=transactions(state,state.selected,card).filter(t=>(category==="all"||t.category===category)&&[t.id,t.merchant,t.category].some(s=>s.toLowerCase().includes(query)));
 $("tx-output").innerHTML=table(["Sample ID","Date","Sample card","Merchant","Category","Charge","Recurring flag"],rows.map(t=>[t.id,t.date,cardName(t.card),esc(t.merchant),esc(t.category),money(t.cents),t.recurring?"Flagged":"—"]));
}
function renderReminders(){$("reminder-output").innerHTML=table(["Sample card","Sample period","Due date","Outstanding","Local reminder"],dueRows().map(r=>[cardName(r.card),periodName(r.period),r.due,money(r.outstanding),badge(r)]));}
function renderPayments(){
 const card=$("payment-card").value||CARDS[0].id;
 const info=statement(state,card,state.selected);$("payment-outstanding").textContent=periodName(state.selected)+" · demo outstanding "+money(info.outstanding);
 const rows=state.payments.filter(p=>p.period===state.selected);
 $("payment-list").innerHTML=table(["Entry","Card","Demo date","Amount"],rows.map(p=>[esc(p.id),cardName(p.card),esc(p.date),money(p.cents)]));
}
function renderRecurring(){$("recurring-output").innerHTML=table(["Sample ID","Merchant","Card","Amount","Local flag","Action"],transactions(state).map(t=>[t.id,esc(t.merchant),cardName(t.card),money(t.cents),t.recurring?'<span class="badge cleared">Recurring</span>':"Not flagged",`<button class="secondary" data-flag="${t.id}" aria-label="${t.recurring?"Remove":"Mark"} recurring flag for ${t.id}">${t.recurring?"Remove flag":"Mark recurring"}</button>`]));}
function renderRewards(){$("reward-output").innerHTML=table(["Sample card","Period charges","Sample fees (included)","Illustrative points"],statementRows(state).map(r=>[cardName(r.card),money(r.charges),money(r.fees),r.points]));}
const range=()=>[$("report-from").value||"",$("report-to").value||""];
function renderReports(){
 const [from,to]=range(),status=$("report-status"),preview=$("report-preview");
 let rows;try{rows=reportRows(state,state.selected,from,to);status.textContent=rows.length+" matching sample charges";$("export").disabled=false;$("report-print-button").disabled=false;}catch(error){status.textContent=error.message;$("export").disabled=true;$("report-print-button").disabled=true;preview.innerHTML="";$("report-output").innerHTML="";return;}
 const sum=rows.reduce((a,t)=>a+t.cents,0),group=CATEGORIES.map(category=>({category,cents:rows.filter(t=>t.category===category).reduce((a,t)=>a+t.cents,0),count:rows.filter(t=>t.category===category).length})).filter(r=>r.count);
 $("report-output").innerHTML='<div class="heading"><h2>Category charge breakdown</h2><strong>'+money(sum)+'</strong></div>'+group.map(r=>'<div class="report-row"><div>'+esc(r.category)+'<small>'+r.count+' sample record(s)</small></div><div class="progress" role="img" aria-label="'+esc(r.category)+' '+money(r.cents)+'"><span style="width:'+(sum?r.cents/sum*100:0)+'%"></span></div><strong>'+money(r.cents)+'</strong></div>').join("")||"";
 const rangeText=from||to?(from||"Any start")+" to "+(to||"Any end"):periodName(state.selected);
 preview.innerHTML='<h2>CardAtlas · Charge report</h2><p>Range: '+esc(rangeText)+' · INR (₹)</p><div class="report-summary"><span>Entries: '+rows.length+'</span><span>Total charges: '+money(sum)+'</span></div><div class="report-table" tabindex="0" role="region" aria-label="Report data table">'+table(["Date","Sample card","Merchant","Category","Charge (INR)"],rows.map(t=>[esc(t.date),esc(cardName(t.card)),esc(t.merchant),esc(t.category),money(t.cents)]))+'</div>';
}
function printReport(){const preview=document.getElementById("report-preview"),slot=document.getElementById("report-print");if(!preview||!slot||!window.print)return;slot.innerHTML=preview.innerHTML;document.body.classList.add("report-printing");const finish=()=>{document.body.classList.remove("report-printing");slot.innerHTML="";};window.addEventListener("afterprint",finish,{once:true});try{window.print();}catch(error){finish();throw error;}}
function renderHistory(){const filter=$("history-filter").value||"all";const events=state.history.map((event,i)=>({...event,seq:i+1})).filter(e=>filter==="all"||e.type===filter);$("history-output").innerHTML=table(["Sequence","Reference date","Type","Event"],events.map(e=>[e.seq,esc(e.date),esc(e.type),esc(e.text)]));}
function render(){
 $("period").value=state.selected;$("reference").value=state.reference;
 ({dashboard:renderDashboard,cards:renderCards,usage:renderUsage,statements:renderStatements,transactions:renderTransactions,reminders:renderReminders,payments:renderPayments,recurring:renderRecurring,rewards:renderRewards,reports:renderReports,history:renderHistory})[view]();
}
function download(){const blob=new Blob([exportTransactions(state,state.selected,...range())],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="cardatlas-sample-"+state.selected+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Synthetic CSV downloaded; amounts are integer paise.");}
$("period").innerHTML=PERIODS.map(p=>option(p.id,p.label)).join("");
$("payment-card").innerHTML=CARDS.map(c=>option(c.id,c.nickname)).join("");$("payment-card").value=CARDS[0].id;
$("tx-card").innerHTML=option("all","All sample cards")+CARDS.map(c=>option(c.id,c.nickname)).join("");$("tx-card").value="all";
$("tx-category").innerHTML=option("all","All categories")+CATEGORIES.map(c=>option(c,c)).join("");$("tx-category").value="all";
$("quick").innerHTML=shortcuts.map(([id,icon,title,desc])=>`<button type="button" data-jump="${id}"><span aria-hidden="true">${icon}</span><strong>${title}</strong><small>${desc}</small></button>`).join("");
$("period").addEventListener("change",e=>{state=selectPeriod(state,e.target.value);save();$("payment-error").textContent="";render();});
$("reference").addEventListener("change",e=>{try{state=setReference(state,e.target.value);save();render();}catch(error){render();toast(error.message,"error");}});
for(const button of document.querySelectorAll("[data-view]"))button.addEventListener("click",()=>switchView(button.dataset.view));
document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();switchView("dashboard");});
$("dashboard").addEventListener("click",e=>{const btn=e.target.closest("[data-jump]");if(btn)switchView(btn.dataset.jump);});
for(const id of ["tx-card","tx-category"])$(id).addEventListener("change",renderTransactions);
$("tx-search").addEventListener("input",renderTransactions);
$("payment-card").addEventListener("change",renderPayments);
$("payment-form").addEventListener("submit",e=>{e.preventDefault();try{state=recordPayment(state,$("payment-card").value,state.selected,parseCents($("payment-amount").value));save();$("payment-error").textContent="";$("payment-amount").value="";renderPayments();toast("Recorded the simulated entry only; no real payment.","success");}catch(error){$("payment-error").textContent=error.message;}});
$("recurring-output").addEventListener("click",e=>{const btn=e.target.closest("[data-flag]");if(btn){state=toggleRecurring(state,btn.dataset.flag);save();renderRecurring();toast("Local sample recurring flag updated.","success");}});
$("history-filter").addEventListener("change",renderHistory);
$("export").addEventListener("click",download);
for(const id of ["report-from","report-to"])$(id).addEventListener("change",renderReports);$("report-reset").addEventListener("click",()=>{$("report-from").value="";$("report-to").value="";renderReports()});$("report-print-button").addEventListener("click",printReport);
$("reset").addEventListener("click",()=>{if(!window.confirm("Reset all local CardAtlas sample entries and flags?"))return;state=initialState();save();$("tx-search").value="";$("tx-card").value="all";$("tx-category").value="all";$("payment-amount").value="";$("payment-error").textContent=""; $("report-from").value="";$("report-to").value="";$("history-filter").value="all";switchView("dashboard");toast("Sample records restored.","success");});
switchView("dashboard");if(!storage)toast("Temporary browser session.");
