import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STORAGE_KEY,CARDS,PERIODS,initialState,loadState,transactions,statement,statementRows,utilization,dueStatus,setReference,selectPeriod,recordPayment,toggleRecurring,categoryTotals,exportTransactions,parseCents,validDate,periodForDate,dashboardCharts,money,reportRows} from "./model.js";
test("calendar and period dates reject impossible values",()=>{
 for(const d of ["2026-02-29","2026-13-12","2026-12-32","2026-1-01","not a date"])assert.equal(validDate(d),false);
 assert.equal(validDate("2028-02-29"),true);
 assert.equal(periodForDate("2026-12-31").id,"2026-12");
 assert.throws(()=>periodForDate("2026-02-30"));
 assert.throws(()=>setReference(initialState(),"2027-04-01"));
});
test("exact amounts reject invalid cent precision and bounds",()=>{
 assert.equal(parseCents("12.01"),1201); assert.equal(parseCents("0.01"),1);
 for(const input of ["-1","0","1.234","1e2","abc","1000000.01",""])assert.throws(()=>parseCents(input));
});
test("all sample period statements reconcile exact cents, fees and points",()=>{
 const state=initialState();
 for(const p of PERIODS)for(const r of statementRows(state,p.id)){
  assert.equal(r.outstanding,r.charges-r.paid);
  assert.ok(r.fees<=r.charges);assert.ok(r.outstanding>=0);assert.ok(Number.isSafeInteger(r.outstanding));
 }
 const item=statement(state,"CARD-B","2026-12");
 assert.equal(item.charges,20599);
 assert.equal(item.fees,800);
 assert.equal(item.points,197);
});
test("utilization ratio and statements balance across all fixed periods",()=>{
 const state=initialState();
 for(const card of CARDS){
  const u=utilization(state,card.id);
  assert.equal(u.balance,PERIODS.reduce((s,p)=>s+statement(state,card.id,p.id).outstanding,0));
  assert.equal(u.available,u.limit-u.balance);
  assert.equal(u.percent,Math.round(u.balance*10000/u.limit)/100);
 }
 assert.throws(()=>utilization(state,"bad"));
});
test("due date statuses include cleared, overdue, due today, and due soon",()=>{
 const state=initialState();
 assert.equal(dueStatus(state,"CARD-A","2026-10").kind,"cleared");
 assert.equal(dueStatus(state,"CARD-A","2026-11").kind,"overdue");
 assert.equal(dueStatus(setReference(state,"2027-01-20"),"CARD-A","2026-12").label,"Due today");
 assert.equal(dueStatus(setReference(state,"2027-01-14"),"CARD-A","2026-12").kind,"soon");
});
test("simulated payment locks bounds and preserves other statements",()=>{
 const state=initialState(), after=recordPayment(state,"CARD-A","2026-12",1001);
 assert.equal(statement(after,"CARD-A","2026-12").outstanding,statement(state,"CARD-A","2026-12").outstanding-1001);
 assert.deepEqual(statement(after,"CARD-B","2026-12"),statement(state,"CARD-B","2026-12"));
 assert.throws(()=>recordPayment(state,"CARD-A","2026-12",0));
 assert.throws(()=>recordPayment(state,"CARD-A","2026-12",9999999));
 assert.throws(()=>recordPayment(state,"CARD-A","2026-12",2.5));
 assert.throws(()=>recordPayment(state,"CARD-A","2026-12",100,"2026-12-31"));
 assert.throws(()=>recordPayment(setReference(state,"2026-12-01"),"CARD-A","2026-12",100));
 assert.throws(()=>recordPayment(state,"bad","2026-12",100));
 assert.equal(state.payments.length,4);
});
test("recurring flags affect only local flags, category reporting and export remain exact",()=>{
 const state=initialState(),after=toggleRecurring(state,"TX-08");
 assert.equal(transactions(after).find(t=>t.id==="TX-08").recurring,true);
 assert.equal(transactions(state).find(t=>t.id==="TX-08").recurring,false);
 assert.deepEqual(statementRows(after),statementRows(state));
 assert.equal(categoryTotals(after).reduce((s,r)=>s+r.cents,0),statementRows(after).reduce((s,r)=>s+r.charges,0));
 const csv=exportTransactions(after);assert.match(csv,/amount_cents,recurring_flag/);assert.match(csv,/"12500","true"/);assert.match(csv,/currency,amount_paise/);assert.match(csv,/"INR","12500"/);
 assert.throws(()=>toggleRecurring(state,"missing"));
});
test("storage validates records, preserves valid changes and resets tampering",()=>{
 let state=toggleRecurring(recordPayment(initialState(),"CARD-A","2026-12",1001),"TX-08");
 state=setReference(selectPeriod(state,"2026-11"),"2026-11-01");
 assert.deepEqual(loadState(JSON.stringify(state)),state);
 assert.deepEqual(loadState("invalid"),initialState());
 const forged=structuredClone(state);forged.payments.at(-1).cents=99999999;
 assert.deepEqual(loadState(JSON.stringify(forged)),initialState());
});
test("saved sample entries reload together or fall back to the complete seed",()=>{
 const storage=new Map();
 const reload=raw=>{
  storage.set(STORAGE_KEY,raw);
  return loadState(storage.get(STORAGE_KEY));
 };
 const first=recordPayment(initialState(),"CARD-A","2026-12",1001);
 const second=recordPayment(first,"CARD-A","2026-12",250);
 // Moving the display date back after a payment is a valid user action.
 const saved=setReference(toggleRecurring(second,"TX-08"),"2026-11-01");
 const restored=reload(JSON.stringify(saved));
 assert.deepEqual(restored,saved);
 assert.equal(statement(restored,"CARD-A","2026-12").paid,1251);

 const seed=initialState();
 assert.deepEqual(reload('{"payments":'),seed);
 assert.deepEqual(reload(JSON.stringify({...saved,reference:"2026-11-31"})),seed);
 for(const [reason,change] of [
  ["duplicate ID",{id:first.payments.at(-1).id}],
  ["unknown ID",{id:"PAY-999"}],
  ["unknown card",{card:"CARD-X"}],
  ["unknown period",{period:"2026-09"}],
  ["impossible date",{date:"2026-12-32"}],
  ["before last charge",{date:"2026-12-16"}],
  ["negative amount",{cents:-1}],
  ["overpayment after the first entry",{cents:statement(seed,"CARD-A","2026-12").outstanding}]
 ]){
  const corrupt=structuredClone(saved);
  Object.assign(corrupt.payments.at(-1),change);
  // No partial replay: neither the first payment nor the changed flag survives.
  assert.deepEqual(reload(JSON.stringify(corrupt)),seed,reason);
 }
});
test("static assets and app controls exist; no full-number or bank credential fields",()=>{
 const html=readFileSync(new URL("./index.html",import.meta.url),"utf8"), js=readFileSync(new URL("./app.js",import.meta.url),"utf8");
 for(const match of js.matchAll(/\$\("([\w-]+)"\)/g))assert.ok(html.includes(`id="${match[1]}"`),match[1]);
 assert.match(html,/href="mark.svg"/);assert.match(html,/type="module" src="app\.js\?v=20261231-report-final&amp;design=20270101-hero"/);
 assert.doesNotMatch(html,/<input[^>]+(?:card-number|cvv|bank-account)/i);
 assert.doesNotMatch(html.split('id="workspace-shell"')[1],/<input[^>]+password/i);
 assert.match(html,/<input id="access-password" type="password" autocomplete="off" required>/);
 assert.equal((html.match(/<input[^>]+type="password"/g)||[]).length,1);
});
test("entry module wires ten workflows, filters, demo payment, flag, history and reset via simulated DOM",async()=>{
 class E{constructor(id){this.id=id;this.value="";this.innerHTML="";this.textContent="";this.hidden=false;this.dataset={};this.events={};}addEventListener(n,f){this.events[n]=f;}setAttribute(){}removeAttribute(){}emit(event,target=this){this.events[event]?.({target,preventDefault(){}});}}
 const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
 const elements=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new E(m[1])]));
 const views=["dashboard","cards","usage","statements","transactions","reminders","payments","recurring","rewards","reports","history"].map(id=>elements.get(id));
 const nav=views.map(v=>Object.assign(new E(v.id),{dataset:{view:v.id}})),brand=new E("brand");
 let persisted,downloaded;
 const old=Object.fromEntries(["document","localStorage","window"].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const put=(key,value)=>Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 put("document",{getElementById:id=>elements.get(id),querySelector:()=>brand,querySelectorAll:s=>s===".view"?views:nav,body:{appendChild(){}},createElement:()=>({click(){downloaded=this;},remove(){}})});
 put("localStorage",{getItem:()=>null,setItem:(_,v)=>persisted=v});put("window",{confirm:()=>true});
 const oldTimeout=globalThis.setTimeout,oldClear=globalThis.clearTimeout;globalThis.setTimeout=()=>0;globalThis.clearTimeout=()=>{};
 const $=id=>elements.get(id),go=id=>$("dashboard").emit("click",{closest:()=>({dataset:{jump:id}})});
 try{
  await import("./app.js?smoke");
  assert.equal(($("quick").innerHTML.match(/data-jump=/g)||[]).length,10);assert.equal(($("card-insights").innerHTML.match(/insight-card/g)||[]).length,3);assert.match($("card-insights").innerHTML,/Statement reconciliation/);
  go("cards");assert.equal($("dashboard-hero").hidden,true);assert.match($("card-list").innerHTML,/Aurora Demo/);
  go("usage");assert.match($("usage-output").innerHTML,/Illustrative difference/);
  go("statements");assert.match($("statement-output").innerHTML,/Sample fee included/);
  go("transactions");$("tx-category").value="Groceries";$("tx-category").emit("change");
  assert.match($("tx-output").innerHTML,/Example Market/);assert.doesNotMatch($("tx-output").innerHTML,/Orbit Stream Demo/);
  go("reminders");assert.match($("reminder-output").innerHTML,/overdue/);
  go("payments");$("payment-amount").value="-1";$("payment-form").emit("submit");assert.match($("payment-error").textContent,/positive/);
  $("payment-amount").value="10.01";$("payment-form").emit("submit");assert.match($("payment-list").innerHTML,/₹10\.01/);
  assert.equal(statement(loadState(persisted),"CARD-A","2026-12").paid,1001);go("dashboard");assert.equal($("dashboard-hero").hidden,false);assert.match($("card-insights").innerHTML,/₹10\.01/);
  go("recurring");$("recurring-output").emit("click",{closest:()=>({dataset:{flag:"TX-08"}})});assert.equal(loadState(persisted).flags["TX-08"],true);
  go("rewards");assert.match($("reward-output").innerHTML,/Illustrative points/);
  go("reports");assert.match($("report-output").innerHTML,/Groceries/);$("export").emit("click");
  assert.equal(downloaded.download,"cardatlas-sample-2026-12.csv");assert.match(await (await fetch(downloaded.href)).text(),/amount_cents/);URL.revokeObjectURL(downloaded.href);
  go("history");$("history-filter").value="flag";$("history-filter").emit("change");assert.match($("history-output").innerHTML,/TX-08/);assert.doesNotMatch($("history-output").innerHTML,/PAY-05/);
  $("reset").emit("click");assert.deepEqual(loadState(persisted),initialState());
 }finally{for(const [key,d] of Object.entries(old)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];}globalThis.setTimeout=oldTimeout;globalThis.clearTimeout=oldClear;}
});

test("dashboard charts reconcile sample charges and due counts, update after a simulated entry",()=>{
 const state=initialState(),chart=dashboardCharts(state);
 assert.equal(chart.selected.paid+chart.selected.outstanding,chart.selected.charges);
 assert.equal(chart.due.reduce((sum,row)=>sum+row.value,0),CARDS.length*PERIODS.length);
 const next=dashboardCharts(recordPayment(state,"CARD-A","2026-12",1001));
 assert.equal(next.selected.paid,chart.selected.paid+1001);
 assert.equal(next.selected.outstanding,chart.selected.outstanding-1001);
 assert.equal(next.usage[0].balance,chart.usage[0].balance-1001);
});

test('public workspace entry and sample slot rules',async()=>{
 const M=await import('./workspace.mjs');
 assert.equal(M.credentialsMatch(' Admin@cardatlas.com ','Admin#9999','cardatlas'),true);
 assert.equal(M.credentialsMatch('admin@cardatlas.com','Admin#3696','cardatlas'),false);
 assert.equal(M.credentialsMatch('admin@cardatlas.com','wrong','cardatlas'),false);
 assert.equal(M.credentialsMatch('person@example.com','Admin#9999','cardatlas'),false);
 const topics=['First review','Second review','Third review'],now=new Date(2027,2,1,10),today=M.dayOffset(0,now);
 const rows=M.seedReviews(topics,now);
 assert.equal(today,'2027-03-01');assert.equal(rows.length,3);
 assert.deepEqual(M.reviewCounts(rows,today),{upcoming:2,scheduled:2,completed:1,cancelled:0});
 assert.equal(M.validDate('2027-02-29'),false);
 const added=M.scheduleReview(rows,{topic:topics[0],date:'2027-03-05',time:'09:00',channel:'Online review'},topics,today);
 assert.equal(added.length,4);assert.equal(rows.length,3);
 assert.throws(()=>M.scheduleReview(added,{topic:topics[1],date:'2027-03-05',time:'09:00',channel:'Online review'},topics,today),/reserved/);
 assert.throws(()=>M.scheduleReview(rows,{topic:topics[1],date:'2027-02-28',time:'09:00',channel:'Online review'},topics,today),/Choose/);
 const cancelled=M.setReviewStatus(added,added[3].id,'Cancelled');
 assert.equal(cancelled[3].status,'Cancelled');
 assert.throws(()=>M.setReviewStatus(cancelled,added[3].id,'Completed'),/no longer/);
 assert.deepEqual(M.restoreReviews(JSON.stringify(cancelled),topics,now),cancelled);
 assert.deepEqual(M.restoreReviews('[{"id":1,"topic":"<script>"}]',topics,now),rows);
});
test('workspace form, sign-out, planner transitions, persistence and reset via DOM controls',async()=>{
 const {initWorkspace}=await import('./workspace.mjs');
 class El{
   constructor(id=''){this.id=id;this.hidden=false;this.value='';this.children=[];this.dataset={};this.events={};this.textContent='';this.classList={toggle(){}};}
   setAttribute(){} addEventListener(type,fn){this.events[type]=fn} focus(){} scrollIntoView(){} append(...children){this.children.push(...children)}
   replaceChildren(...children){this.children=children;if(children[0]?.value)this.value=children[0].value}
   fire(type){this.events[type]?.({preventDefault(){}})}
 }
 const ids=['access-home','workspace-shell','access-form','access-fill','access-reveal','access-fill-status','access-email','access-password','access-error','access-signout','main','review-topic','review-channel','review-time','review-date','review-status','review-counts','review-list','review-form','review-reset','review-planner','planner-link'];
 const els=new Map(ids.map(id=>[id,new El(id)])),el=id=>els.get(id);
 el('access-home').dataset={product:'cardatlas',topics:'["A","B","C"]'};el('workspace-shell').hidden=true;
 let eventCount=0;
 const doc={getElementById:el,createElement:()=>new El(),querySelector:()=>null,dispatchEvent(){eventCount++;}};
 const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
 const win={localStorage:memory(),sessionStorage:memory(),location:{hash:''},addEventListener(){},confirm:()=>true,scrollTo(){},setTimeout(){}};
 initWorkspace(doc,win);
 assert.equal(el('workspace-shell').hidden,true);assert.equal(el('access-home').hidden,false);
 assert.equal(el('access-password').type,'password');el('access-reveal').fire('click');assert.equal(el('access-password').type,'text');assert.equal(el('access-reveal').textContent,'Hide password');el('access-reveal').fire('click');assert.equal(el('access-password').type,'password');
 el('access-error').textContent='Previous validation message';
 el('access-fill').fire('click');
 assert.equal(el('access-email').value,'admin@cardatlas.com');assert.equal(el('access-password').value,'Admin#9999');
 assert.equal(el('access-error').textContent,'');assert.equal(el('access-fill-status').hidden,false);assert.equal(el('access-fill-status').textContent,'Sample account details filled.');assert.equal(el('workspace-shell').hidden,true);
 el('access-email').fire('input');assert.equal(el('access-fill-status').hidden,true);
 assert.equal(win.sessionStorage.getItem('cardatlas-public-access-v1'),null);assert.equal(eventCount,0);
 el('access-email').value='admin@cardatlas.com';el('access-password').value='Invalid';el('access-form').fire('submit');
 assert.equal(el('workspace-shell').hidden,true);assert.match(el('access-error').textContent,/public workspace account/);
 el('access-password').value='Admin#9999';el('access-form').fire('submit');
 assert.equal(el('workspace-shell').hidden,false);assert.equal(el('access-home').hidden,true);assert.equal(el('access-password').value,'');assert.equal(eventCount,1);
 assert.equal(win.sessionStorage.getItem('cardatlas-public-access-v1'),'1');
 assert.ok(el('review-list').children.length>=3);
 el('review-form').fire('submit');
 assert.equal(el('review-list').children.length,4);
 assert.match(el('review-status').textContent,/No invitation sent/);
 assert.equal(JSON.parse(win.localStorage.getItem('cardatlas-reviews-v1')).length,4);
 el('review-form').fire('submit');
 assert.equal(el('review-list').children.length,4);assert.match(el('review-status').textContent,/already reserved/);
 const scheduled=el('review-list').children.find(row=>row.children[1]);
 scheduled.children[1].children[0].fire('click');
 assert.match(el('review-status').textContent,/Completed local review/);
 el('review-reset').fire('click');assert.equal(el('review-list').children.length,3);
 el('access-signout').fire('click');
 assert.equal(el('workspace-shell').hidden,true);assert.equal(el('access-home').hidden,false);assert.equal(win.sessionStorage.getItem('cardatlas-public-access-v1'),null);
 const stored=win.localStorage.getItem('cardatlas-reviews-v1');assert.ok(stored);assert.doesNotMatch(stored,/Admin#9999|admin@/i);
});

 test("INR formatting is Indian grouped and exact to paise",()=>{assert.equal(money(12345678),"₹1,23,456.78");assert.equal(money(1),"₹0.01");});

test("inclusive range report, totals, no rows and CSV match",()=>{const s=initialState(),all=reportRows(s,s.selected,"2026-10-01","2026-12-31"),first=all[0].date,exact=reportRows(s,s.selected,first,first);assert.ok(exact.length>0);assert.ok(exact.every(r=>r.date===first));assert.equal(exportTransactions(s,s.selected,first,first).trim().split(/\r?\n/).length,exact.length+1);assert.equal(reportRows(s,s.selected,"2030-01-01","2030-01-01").length,0);assert.throws(()=>reportRows(s,s.selected,"2026-12-31","2026-10-01"));assert.throws(()=>reportRows(s,s.selected,"2026-02-30",""));const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");assert.match(html,/report-print-button/);assert.match(html,/id="report-print"/);});

test("native print is scoped to report markup",async()=>{const fs=await import('node:fs');const css=fs.readFileSync('apple-ui.css','utf8'),html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8');assert.match(css,/body\.report-printing>\*:not\(\.report-print-root\)/);assert.match(css,/@media print/);assert.match(html,/id="report-print"/);assert.match(app,/window\.print\(\)/);assert.match(app,/preview\.innerHTML/);assert.match(app,/afterprint/);assert.match(fs.readFileSync("apple-ui.js","utf8"),/closest\(\x27\.report-preview\x27\)/);});
