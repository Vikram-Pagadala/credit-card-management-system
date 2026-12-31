export const GUIDE_KEY="cardatlas-guide-seen-v1";
export const STEPS=[
  {
    "title": "Welcome to CardAtlas",
    "body": "Explore the portfolio overview, statement period and reference date, plus ten workflow shortcuts. Only sample records are used. Do not enter actual card, banking or financial information.",
    "selector": "nav [data-view=\"dashboard\"]"
  },
  {
    "title": "Explore cards and limits",
    "body": "Open Card registry for the three sample aliases and masked endings. Limits & usage calculates sample outstanding balances and limit ratios across the example periods; not a credit score or credit advice.",
    "selector": "nav [data-view=\"cards\"]"
  },
  {
    "title": "Review statements and charges",
    "body": "Choose a statement period, open Statements to see charges, included fees and simulated entries, or Transaction register to search sample merchants and filter by card/category.",
    "selector": "nav [data-view=\"transactions\"]"
  },
  {
    "title": "Inspect due reminders",
    "body": "In Due reminders, adjust the reference date to see cleared, upcoming, due and overdue examples. No messages, alarms or background reminders are sent.",
    "selector": "nav [data-view=\"reminders\"]"
  },
  {
    "title": "Record a simulated entry",
    "body": "Choose December 2026 and a reference date on or after the last sample charge, select an example card, then enter an amount within its sample outstanding balance. Only a local record changes; no actual money moves.",
    "selector": "nav [data-view=\"payments\"]"
  },
  {
    "title": "Explore recurring flags, fees and points",
    "body": "Open Recurring flags to toggle a sample charge marker. Fees & points summarizes arbitrary sample charges and illustrative points; no subscriptions, actual benefits or financial services are involved.",
    "selector": "nav [data-view=\"recurring\"]"
  },
  {
    "title": "Analyze reports and history",
    "body": "Open Reports & exports, choose From date / To date, then Download filtered CSV or Print / Save as PDF. Reset report dates returns to the selected period. Activity history filters local activity; Restore sample records restores the sample data.",
    "selector": "nav [data-view=\"reports\"]"
  }
];

/** Stores only whether this quick guide has been dismissed. No personal information. */
/* Safe, non-modal spotlight. Only workflow navigation is automated. */
function createSpotlight(doc,win,dialog){
 let target=null,badge=null,timer=null,serial=0;
 const clear=()=>{serial++;if(timer!=null)win.clearTimeout?.(timer);target?.classList?.remove('guide-spotlight-target');badge?.remove?.();target=null;badge=null;};
 const position=()=>{if(!target||!badge)return;const r=target.getBoundingClientRect();if(r.bottom<0||r.top>win.innerHeight){badge.hidden=true;return}badge.hidden=false;badge.style.left=Math.max(8,Math.min(win.innerWidth-115,r.left+Math.min(30,r.width/2)))+'px';badge.style.top=(r.top>=42?Math.max(5,r.top-34):Math.min(win.innerHeight-34,r.bottom+6))+'px';badge.textContent=r.top>=42?'↓ Click here':'↑ Click here'};
 const show=(selector)=>{clear();const stamp=serial;timer=win.setTimeout(()=>{if(stamp!==serial||!dialog.open)return;const node=doc.querySelector?.(selector);if(!node||!node.getBoundingClientRect||node.getClientRects().length===0)return;target=node;target.classList.add('guide-spotlight-target');if(doc.createElement){badge=doc.createElement('span');badge.className='guide-spotlight-arrow';badge.setAttribute('aria-hidden','true');doc.body.append(badge)}target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const bounds=target.getBoundingClientRect(),panel=dialog.getBoundingClientRect?.();if(panel&&bounds.bottom>panel.top-12&&bounds.top<panel.bottom&&win.scrollBy){win.scrollBy({top:bounds.bottom-panel.top+30,behavior:'instant'})}position();},100)};
 win.addEventListener?.('scroll',position,true);win.addEventListener?.('resize',position);
 return {show,clear,focus(){target?.focus?.({preventScroll:true})},get target(){return target}};
}

const TARGETS=[["#period", "Click the Statement period selector to change the sample period."], ["#period", "Click Statement period to change the period you are exploring; these card aliases are sample-only."], ["#tx-search", "Click Transaction search, then type a sample merchant name or transaction ID."], ["#reference", "Click Reference date and choose a date to inspect local due reminders."], ["#payment-card", "Click the sample card selector, then review the sample outstanding balance. Never enter actual card details."], ["#recurring-output [data-flag]", "Click the highlighted recurring flag only if you want to change this local sample record."], ["#export", "Set From date and To date, then click the highlighted Download filtered CSV button or Print / Save as PDF."]];
export function initWalkthrough(doc=document, store=globalThis.localStorage) {
  const byId=id=>doc.getElementById(id);
  const dialog=byId("walkthrough-dialog"), opener=byId("walkthrough-open");
  if(!dialog || !opener || typeof dialog.showModal!=="function") return null;
  let index=0,returnFocus=opener;
  const win=doc.defaultView||globalThis, spotlight=createSpotlight(doc,win,dialog);
  const navigate=()=>{const step=STEPS[index];const nav=doc.querySelector?.(step.selector);nav?.click?.();spotlight.show(TARGETS[index][0]);};
  const markSeen=()=>{try{store?.setItem(GUIDE_KEY,"seen");}catch{/* optional browser storage */}};
  const render=()=>{
    const step=STEPS[index];
    byId("walkthrough-step").textContent=`Quick guide · Step ${index+1} of ${STEPS.length}`;
    byId("walkthrough-title").textContent=step.title;
    byId("walkthrough-body").textContent=step.body+" "+TARGETS[index][1];
    byId("walkthrough-progress").style.width=`${(index+1)/STEPS.length*100}%`;
    byId("walkthrough-back").disabled=index===0;
    byId("walkthrough-next").textContent=index===STEPS.length-1?"Finish":"Next";
  };
  const open=()=>{index=0;returnFocus=opener;render();if(!dialog.open)(dialog.show?dialog.show():dialog.showModal());if(dialog.show&&doc.getElementById("workspace-shell"))navigate();byId("walkthrough-next").focus();};
  const close=()=>{spotlight.clear();markSeen();if(dialog.open)dialog.close();};
  opener.addEventListener("click",open);
  byId("walkthrough-close").addEventListener("click",close);
  byId("walkthrough-skip").addEventListener("click",close);
  byId("walkthrough-back").addEventListener("click",()=>{if(index>0){index--;render();if(dialog.show)navigate();}});
  byId("walkthrough-next").addEventListener("click",()=>{if(index===STEPS.length-1){close();return;}index++;render();if(dialog.show)navigate();});
  byId("walkthrough-explore").addEventListener("click",()=>{
    const target=dialog.show?spotlight.target:doc.querySelector(STEPS[index].selector);
    if(target)returnFocus=target;
    close();
    if(target&&dialog.show){target.focus({preventScroll:true});return;}
    if(target){const menu=byId("workspace-menu");if(target.closest?.("#workspace-nav")&&menu?.getAttribute("aria-expanded")==="false")menu.click();target.click();target.focus();}
  });
  dialog.addEventListener("cancel",event=>{event.preventDefault();close();});
  dialog.addEventListener("close",()=>{spotlight.clear();markSeen();returnFocus.focus();});
  byId("access-signout")?.addEventListener("click",close);
  doc.addEventListener?.("keydown",event=>{if(dialog.open&&event.key==="Escape"){event.preventDefault();close();}});
  let seen=false;try{seen=store?.getItem(GUIDE_KEY)==="seen";}catch{/* still open for current visit */}
  if(!seen){if(doc.getElementById('workspace-shell')?.hidden&&typeof doc.addEventListener==='function')doc.addEventListener('workspace:enter',open,{once:true});else open();}
  return {open,close};
}
if(typeof document!=="undefined"){
  let storage;try{storage=globalThis.localStorage;}catch{/* optional */}
  initWalkthrough(document,storage??null);
}
