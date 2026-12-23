const fs=require("node:fs");
const path=require("node:path");
const {test}=require("node:test");

async function run(html) {
 const ok=(b,m)=>{if(!b)throw Error(m)};
 const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
 class Clock extends Date {constructor(...a){super(...(a.length?a:[2026,11,19,12]));}}
 function setup(writeText){
  const nodes=new Map(),storage=[],document={documentElement:{},getElementById(id){
    if(!nodes.has(id))nodes.set(id,{value:id==="dress"?"a":"",events:{},setAttribute(){},addEventListener(e,fn){this.events[e]=fn;},focus(){this.focused=true},select(){this.selected=true}});
    return nodes.get(id);
  }};
  new Function("document","navigator","localStorage","Date",script)(document,{language:"ar",clipboard:writeText?{writeText}:undefined},{getItem(){return "ar"},setItem(...args){storage.push(args)}},Clock);
  const el=id=>document.getElementById(id),fire=(id,e)=>el(id).events[e]({preventDefault(){}}),dates=(s,e)=>{el("start").value=s;el("end").value=e;fire("start","input");fire("end","input");};
  return {el,fire,dates,storage,document};
 }
 const copies=[],a=setup(async text=>{copies.push(text)}),{el,fire,dates}=a;
 ok(el("handoff").hidden&&el("copyHandoff").disabled,"Initial state");
 await fire("copyHandoff","click");ok(!copies.length,"No unchecked copy");
 dates("2026-12-20","2026-12-21");fire("form","submit");
 ok(!el("handoff").hidden&&el("handoffText").value.includes("2026-12-20")&&el("handoffText").value.includes("ليس تأكيد حجز"),"Arabic availability");
 await fire("copyHandoff","click");ok(copies[0]===el("handoffText").value&&el("handoffMessage").textContent.includes("لم تُرسل"),"Clipboard output");
 fire("language","click");
 ok(a.document.documentElement.dir==="ltr"&&el("handoffText").value.includes("not a booking confirmation")&&el("handoffText").value.includes("Wedding dress A"),"English keeps dates and outcome");
 ok(JSON.stringify(a.storage)==='[["msb_lang","en"]]',"Only language persisted");
 dates("2026-12-25","2026-12-26");ok(el("handoff").hidden&&el("handoffText").value==="","Date edit clears old result");
 fire("form","submit");ok(el("handoffText").value.includes("Unavailable:"),"Inclusive overlap");
 ok(!el("alternative").hidden&&el("alternativeText").textContent.includes("2026-12-30 — 2026-12-31"),"Next sample window keeps duration and excludes inclusive end");
 fire("language","click");ok(el("alternativeText").textContent.includes("فترة بديلة"),"Arabic alternative");
 fire("language","click");fire("useAlternative","click");
 ok(el("start").value==="2026-12-30"&&el("end").value==="2026-12-31"&&el("alternative").hidden&&el("handoffText").value.includes("Available in")&&el("check").focused,"Apply alternative and recompute result");
 dates("2026-12-25","2026-12-26");fire("form","submit");
 el("dress").value="b";fire("dress","input");ok(el("handoff").hidden,"Dress edit clears");
 fire("form","submit");ok(el("handoffText").value.includes("Wedding dress B")&&el("handoffText").value.includes("Available in"),"Other dress is free");
 for(const [s,e] of [["2026-12-18","2026-12-19"],["2026-12-22","2026-12-21"],["",""],["2027-02-29","2027-03-01"]]){
  dates(s,e);fire("form","submit");ok(el("handoff").hidden&&el("copyHandoff").disabled&&el("alternative").hidden&&el("useAlternative").disabled,"Invalid or past input stays hidden");
 }
 const b=setup();b.dates("2026-12-20","2026-12-20");b.fire("form","submit");await b.fire("copyHandoff","click");
 ok(b.el("handoffText").selected&&b.el("handoffText").focused&&b.el("handoffMessage").textContent.includes("اليدوي"),"Manual clipboard fallback");
 let reject;const c=setup(()=>new Promise((_,no)=>{reject=no}));
 c.dates("2026-12-20","2026-12-20");c.fire("form","submit");const p=c.fire("copyHandoff","click");
 c.dates("2026-12-21","2026-12-21");reject();await p;
 ok(c.el("handoff").hidden&&!c.el("handoffText").focused&&!c.el("handoffMessage").textContent,"Late clipboard rejection will not restore old text or focus");
}

test("rental preview creates and copies a bilingual demo-only handoff",()=>run(fs.readFileSync(path.join(__dirname,"..","rental-preview.html"),"utf8")));
