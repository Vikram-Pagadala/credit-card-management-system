/** Pure model for sample cards. No bank connections, payments or credit scoring. */
export const STORAGE_KEY="cardatlas.demo.v1";
export const DEMO_DATE="2026-12-26";
export const MAX_CENTS=100_000_000;
export const CARDS=Object.freeze([
 {id:"CARD-A",nickname:"Aurora Demo",mask:"•••• 0001",color:"aurora",limit:150000,network:"Sample network A"},
 {id:"CARD-B",nickname:"Orbit Sample",mask:"•••• 0002",color:"orbit",limit:125000,network:"Sample network B"},
 {id:"CARD-C",nickname:"Harbor Mock",mask:"•••• 0003",color:"harbor",limit:100000,network:"Sample network C"}
]);
export const PERIODS=Object.freeze([
 {id:"2026-10",label:"October 2026",start:"2026-10-01",end:"2026-10-31",due:"2026-11-20"},
 {id:"2026-11",label:"November 2026",start:"2026-11-01",end:"2026-11-30",due:"2026-12-20"},
 {id:"2026-12",label:"December 2026",start:"2026-12-01",end:"2026-12-31",due:"2027-01-20"}
]);
export const CATEGORIES=["Groceries","Transport","Subscriptions","Dining","Utilities","Sample fee","Education"];
const seedTransactions=[
 ["TX-01","CARD-A","2026-10-06","Example Market","Groceries",8500,false],
 ["TX-02","CARD-B","2026-10-13","Orbit Stream Demo","Subscriptions",1299,true],
 ["TX-03","CARD-C","2026-10-28","Sample Transit","Transport",4500,false],
 ["TX-04","CARD-A","2026-11-09","Sample Cafe","Dining",3200,false],
 ["TX-05","CARD-B","2026-11-16","Orbit Stream Demo","Subscriptions",1299,true],
 ["TX-06","CARD-C","2026-11-20","Example Utility","Utilities",9500,false],
 ["TX-07","CARD-A","2026-11-23","Arbitrary demo fee","Sample fee",500,false],
 ["TX-08","CARD-A","2026-12-03","Example Market","Groceries",12500,false],
 ["TX-09","CARD-B","2026-12-05","Sample Course","Education",18500,false],
 ["TX-10","CARD-C","2026-12-08","Sample Transit","Transport",6000,false],
 ["TX-11","CARD-B","2026-12-13","Orbit Stream Demo","Subscriptions",1299,true],
 ["TX-12","CARD-C","2026-12-15","Harbor Music Demo","Subscriptions",899,true],
 ["TX-13","CARD-A","2026-12-17","Sample Cafe","Dining",7100,false],
 ["TX-14","CARD-B","2026-12-19","Arbitrary demo fee","Sample fee",800,false],
 ["TX-15","CARD-C","2026-12-20","Example Utility","Utilities",11200,false]
].map(([id,card,date,merchant,category,cents,recurring])=>({id,card,date,merchant,category,cents,recurring}));
const seedPayments=[
 {id:"PAY-01",card:"CARD-A",period:"2026-10",cents:8500,date:"2026-11-15"},
 {id:"PAY-02",card:"CARD-B",period:"2026-10",cents:1299,date:"2026-11-15"},
 {id:"PAY-03",card:"CARD-C",period:"2026-10",cents:4500,date:"2026-11-15"},
 {id:"PAY-04",card:"CARD-A",period:"2026-11",cents:1000,date:"2026-12-19"}
];
export function validDate(date){
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const value=new Date(date+"T00:00:00Z");
 return !Number.isNaN(value.getTime())&&value.toISOString().slice(0,10)===date;
}
export function parseCents(text){
 if(typeof text!=="string"||!/^\d{1,7}(\.\d{1,2})?$/.test(text.trim()))throw new Error("Enter a positive amount with up to two decimals.");
 const [d,f=""]=text.trim().split(".");
 const cents=Number(d)*100+Number(f.padEnd(2,"0"));
 if(!Number.isSafeInteger(cents)||cents<1||cents>MAX_CENTS)throw new Error("Amount must be between ₹0.01 and ₹10,00,000.00.");
 return cents;
}
export function periodForDate(date){
 if(!validDate(date))throw new Error("Invalid demo date.");
 return PERIODS.find(p=>date>=p.start&&date<=p.end);
}
function validChoice(card,period){
 if(!CARDS.some(c=>c.id===card)||!PERIODS.some(p=>p.id===period))throw new Error("Unknown sample card or period.");
}
export function initialState(){
 return {version:1,selected:"2026-12",reference:DEMO_DATE,flags: Object.fromEntries(seedTransactions.map(t=>[t.id,t.recurring])),payments:seedPayments.map(p=>({...p})),history:[{type:"setup",text:"Sample example records loaded",date:"2026-12-26"}]};
}
export function transactions(state, period=state.selected, card="all"){
 if(!PERIODS.some(p=>p.id===period))throw new Error("Unknown period.");
 return seedTransactions.filter(t=>periodForDate(t.date)?.id===period&&(card==="all"||t.card===card)).map(t=>({...t,recurring:state.flags[t.id]}));
}
export function statement(state,card,period){
 validChoice(card,period);
 const rows=transactions(state,period,card);
 const charges=rows.reduce((sum,t)=>sum+t.cents,0);
 const fees=rows.filter(t=>t.category==="Sample fee").reduce((sum,t)=>sum+t.cents,0);
 const payment=state.payments.filter(p=>p.card===card&&p.period===period).reduce((sum,p)=>sum+p.cents,0);
 return {card,period,charges,fees,paid:payment,outstanding:charges-payment,points:rows.filter(t=>t.category!=="Sample fee").reduce((sum,t)=>sum+Math.floor(t.cents/100),0)};
}
export function statementRows(state,period=state.selected){return CARDS.map(c=>statement(state,c.id,period));}
export function utilization(state,card){
 const record=CARDS.find(c=>c.id===card);
 if(!record)throw new Error("Unknown card.");
 const balance=PERIODS.reduce((sum,p)=>sum+statement(state,card,p.id).outstanding,0);
 return {card,limit:record.limit,balance,available:record.limit-balance,percent:Math.round(balance*10000/record.limit)/100};
}
export function dueStatus(state,card,period){
 const info=statement(state,card,period), due=PERIODS.find(p=>p.id===period).due;
 if(info.outstanding===0)return {label:"Cleared (demo)",due,days:0,kind:"cleared"};
 const days=Math.round((Date.parse(due+"T00:00:00Z")-Date.parse(state.reference+"T00:00:00Z"))/86400000);
 return {label:days<0?`${-days} days overdue`:days===0?"Due today":`Due in ${days} days`,due,days,kind:days<0?"overdue":days<=7?"soon":"upcoming"};
}
export function setReference(state,date){
 if(!validDate(date)||date<"2026-10-01"||date>"2027-03-31")throw new Error("Choose a valid demo reference date between 2026-10-01 and 2027-03-31.");
 return {...state,reference:date};
}
export function selectPeriod(state,period){
 if(!PERIODS.some(p=>p.id===period))throw new Error("Unknown period.");
 return {...state,selected:period};
}
export function recordPayment(state,card,period,cents,date=state.reference){
 validChoice(card,period);
 const p=PERIODS.find(p=>p.id===period);
 const lastCharge=transactions(state,period,card).map(t=>t.date).sort().at(-1)||p.start;
 if(!validDate(date)||date<lastCharge||date>state.reference)throw new Error("Sample entry date must be on or after the last sample charge and not later than the reference date.");
 if(!Number.isSafeInteger(cents)||cents<1||cents>statement(state,card,period).outstanding)throw new Error("Sample entry must be positive and no greater than the demo outstanding amount.");
 if(state.payments.length>=500)throw new Error("Demo entry limit reached. Reset the example to continue.");
 const id="PAY-"+String(state.payments.length+1).padStart(2,"0");
 return {...state,payments:[...state.payments,{id,card,period,cents,date}],history:[...state.history.slice(-199),{type:"payment",date,text:`Recorded sample ${id} for ${card} / ${period} (no real payment)`}]};
}
export function toggleRecurring(state,id){
 const row=seedTransactions.find(t=>t.id===id);
 if(!row)throw new Error("Unknown demo transaction.");
 const flag=!state.flags[id];
 return {...state,flags:{...state.flags,[id]:flag},history:[...state.history.slice(-199),{type:"flag",date:state.reference,text:`${id} recurring flag ${flag?"enabled":"removed"}`}]};
}
export function categoryTotals(state,period=state.selected){
 const rows=transactions(state,period);
 return CATEGORIES.map(category=>({category,cents:rows.filter(t=>t.category===category).reduce((sum,t)=>sum+t.cents,0),count:rows.filter(t=>t.category===category).length})).filter(r=>r.count>0);
}
export function reportRows(state,period=state.selected,from='',to=''){
 if((from&&!validDate(from))||(to&&!validDate(to))||(from&&to&&from>to))throw new Error('Choose valid report dates: From must not be after To.');
 const rows=from||to?PERIODS.flatMap(p=>transactions(state,p.id)):transactions(state,period);
 return rows.filter(t=>(!from||t.date>=from)&&(!to||t.date<=to)).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
export function exportTransactions(state,period=state.selected,from='',to=''){
 const quote=x=>{let v=String(x);if(typeof x==='string'&&(/^[\s]*[=+\-@]/.test(v)||/^[\t\r\n]/.test(v)))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 return ["demo_id,card_alias,date,sample_merchant,category,amount_cents,recurring_flag,currency,amount_paise",...reportRows(state,period,from,to).map(t=>[t.id,t.card,t.date,t.merchant,t.category,t.cents,t.recurring,"INR",t.cents].map(quote).join(","))].join("\r\n")+"\r\n";
}
export function loadState(raw){
 const base=initialState();
 if(!raw)return base;
 try{
  const value=JSON.parse(raw);
  if(value.version!==1||!Array.isArray(value.payments)||value.payments.length<base.payments.length||value.payments.length>500||!Array.isArray(value.history)||value.history.length>200||!value.flags)throw new Error();
  let state={...selectPeriod(setReference(base,value.reference),value.selected),flags:{...base.flags}};
  for(const tx of seedTransactions){if(typeof value.flags[tx.id]!=="boolean")throw new Error();state.flags[tx.id]=value.flags[tx.id];}
  if(JSON.stringify(value.payments.slice(0,base.payments.length))!==JSON.stringify(base.payments))throw new Error();
  // Replay only valid synthetic payment records. Reference may have moved backwards;
  // use each saved entry's date for replay, then restore the display date.
  for(const pay of value.payments.slice(base.payments.length)){
   state=setReference(state,pay.date);
   const next=recordPayment(state,pay.card,pay.period,pay.cents,pay.date);
   if(next.payments.at(-1).id!==pay.id)throw new Error();
   state=next;
  }
  const history=value.history;
  if(history.some(row=>!["setup","payment","flag"].includes(row.type)||!validDate(row.date)||typeof row.text!=="string"||row.text.length>150))throw new Error();
  return {...setReference(state,value.reference),history:history.map(row=>({type:row.type,date:row.date,text:row.text}))};
 }catch{return base;}
}
export function money(cents){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(cents/100);}

/** Dashboard figures reconcile to the selected sample statement and current local due status. */
export function dashboardCharts(state){
 const selected=statementRows(state).reduce((sum,row)=>({paid:sum.paid+row.paid,outstanding:sum.outstanding+row.outstanding,charges:sum.charges+row.charges}),{paid:0,outstanding:0,charges:0});
 const due=["cleared","overdue","soon","upcoming"].map(kind=>({label:kind,value:PERIODS.flatMap(period=>CARDS.map(card=>dueStatus(state,card.id,period.id))).filter(status=>status.kind===kind).length}));
 return {selected,usage:CARDS.map(card=>({...utilization(state,card.id),label:card.nickname})),due};
}
