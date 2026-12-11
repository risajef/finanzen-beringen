"use strict";
const byId=id=>document.getElementById(id);
const number=v=>v==null||v===""?null:Number(v);
const fmt=(v,digits=0)=>v==null||!Number.isFinite(v)?"–":new Intl.NumberFormat("de-CH",{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(v);
const money=v=>v==null?"–":"CHF "+fmt(v);
const palette=["#96313c","#c08534","#40687b","#7561a7","#56805b","#b15475","#6f6e52","#4e8d95","#96553c","#344f8d"];
const state={finance:[],tasks:[],schools:[],sources:{},selected:new Set(["Bildung","Soziale Sicherheit","Allgemeine Verwaltung"])};

function parseCSV(raw){
  const records=[];let row=[],cell="",quoted=false;
  for(let i=0;i<raw.length;i++){
    const ch=raw[i];
    if(quoted){if(ch==='"'&&raw[i+1]==='"'){cell+='"';i++;}else if(ch==='"'){quoted=false;}else cell+=ch;}
    else if(ch==='"'){quoted=true;}
    else if(ch===','){row.push(cell);cell="";}
    else if(ch==='\n'){row.push(cell.replace(/\r$/,""));if(row.some(v=>v!==""))records.push(row);row=[];cell="";}
    else cell+=ch;
  }
  if(cell||row.length){row.push(cell);records.push(row);}
  const [headers,...data]=records;
  return data.map(values=>Object.fromEntries(headers.map((key,i)=>[key,values[i]||null])));
}
function card(label,value,extra){
  return '<article class="kpi"><div class="label">'+label+'</div><strong>'+value+'</strong><small>'+extra+'</small></article>';
}
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function graph(lines,{label="",unit="",budget=false}={}){
  const years=[...new Set(lines.flatMap(s=>s.points.map(p=>p.year)))].sort((a,b)=>a-b);
  const nums=lines.flatMap(s=>s.points.filter(p=>p.value!=null).map(p=>p.value));
  if(!nums.length)return '<p class="note">Für diese Auswahl sind keine Werte vorhanden.</p>';
  const W=1060,H=420,L=103,R=28,T=27,B=62;
  const lo0=Math.min(0,...nums),hi0=Math.max(0,...nums);
  const raw=(hi0-lo0||1)/6,mag=10**Math.floor(Math.log10(raw));
  const tick=[1,2,2.5,5,10].map(v=>v*mag).find(v=>v>=raw)||10*mag;
  const lo=Math.floor(lo0/tick)*tick,hi=Math.max(lo+tick,Math.ceil(hi0/tick)*tick),span=hi-lo;
  const ymin=years[0],ymax=years[years.length-1];
  const x=y=>L+(y-ymin)/Math.max(1,ymax-ymin)*(W-L-R);
  const y=v=>T+(hi-v)/span*(H-T-B);
  let svg='<svg role="img" aria-label="'+label+'" viewBox="0 0 '+W+' '+H+'">';
  if(budget && ymax>=2026){
    const bx=Math.max(L,x(2026)-(W-L-R)/Math.max(1,2*(ymax-ymin)));
    svg+='<rect x="'+bx+'" y="'+T+'" width="'+(W-R-bx)+'" height="'+(H-T-B)+'" fill="#f2f2f3"/>';
    svg+='<text x="'+(bx+10)+'" y="'+(T+16)+'" fill="#687682" font-size="12">Budget</text>';
  }
  for(let j=0;j<=Math.round(span/tick);j++){
    const v=lo+j*tick,pos=y(v);
    svg+='<line class="gridline'+(Math.abs(v)<tick/100?' zero-line':'')+'" x1="'+L+'" x2="'+(W-R)+'" y1="'+pos+'" y2="'+pos+'"/>';
    svg+='<text x="'+(L-12)+'" y="'+(pos+5)+'" text-anchor="end">'+fmt(v,Math.max(0,Math.min(6,-Math.floor(Math.log10(tick))+ (tick/mag===2.5?1:0))))+'</text>';
  }
  for(const s of lines){
    let group=[];
    const render=()=>{if(!group.length)return;
      if(group.length>1)svg+='<polyline fill="none" stroke="'+s.color+'" stroke-width="3" stroke-linejoin="round" points="'+group.map(p=>x(p.year)+','+y(p.value)).join(' ')+'"/>';
      for(const p of group){
        const title=esc(s.label+" · "+p.year+": "+fmt(p.value,unit.startsWith("Mio.")?6:2)+" "+unit+(p.raw!=null?" | Originalbetrag: "+money(p.raw):"")+(p.source?" · Quelle öffnen":""));
        const point='<circle class="chart-point" tabindex="0" aria-label="'+title+'" cx="'+x(p.year)+'" cy="'+y(p.value)+'" r="5" fill="'+s.color+'"><title>'+title+'</title></circle>';
        svg+=p.source&&/^https:\/\//.test(p.source)?'<a href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">'+point+'</a>':point;
      }
      group=[];
    };
    for(const p of s.points){if(p.value==null)render();else group.push(p);}render();
  }
  const step=Math.max(1,Math.ceil(years.length/12));
  years.forEach((year,i)=>{if(i%step===0||i===years.length-1)svg+='<text x="'+x(year)+'" y="'+(H-30)+'" text-anchor="middle">'+year+'</text>';});
  svg+='<text x="'+(W-R)+'" y="'+(H-12)+'" text-anchor="end" font-size="12">'+unit+'</text></svg>';
  const legend='<div class="legend">'+lines.map(s=>'<span style="--swatch:'+s.color+'">'+s.label+'</span>').join('')+'</div>';
  return svg+legend;
}
function adjusted(amount,year,real){
  if(amount==null||!Number.isFinite(amount))return null;
  if(!real)return amount;
  const index=number(state.finance.find(r=>String(r.jahr)===String(year))?.preisindex_2025_100);
  return index>0?amount*100/index:null;
}
function displayAmount(amount,row,per,real){
  const v=adjusted(amount,row.jahr,real),pop=number(row.einwohner);
  return v==null?null:per?(pop>0?v/pop:null):v/1e6;
}
function priceUnit(unit,real){return unit+(real?" · Preise 2025":" · nominal");}
const financeMetrics=[["jahresergebnis_chf","Jahresergebnis"],["fremdkapital_chf","Fremdkapital"],["finanzvermoegen_chf","Finanzvermögen"],["eigenkapital_chf","Eigenkapital"],["nettoschuld_i_chf","Nettoschuld I"],["gesamtaufwand_chf","Gesamtaufwand"],["gesamtertrag_chf","Gesamtertrag"]];
const financeSelected=new Set(["gesamtaufwand_chf","gesamtertrag_chf"]);
function financeChoices(){
 const box=byId("finance-options");box.replaceChildren();
 financeMetrics.forEach(([key,name],i)=>{
  const label=document.createElement("label"),input=document.createElement("input"),dot=document.createElement("span");
  input.type="checkbox";input.checked=financeSelected.has(key);
  input.addEventListener("change",()=>{input.checked?financeSelected.add(key):financeSelected.delete(key);financeView();});
  dot.textContent=" ● ";dot.style.color=palette[i];label.append(input,dot,document.createTextNode(name));box.append(label);
 });
 financeView();
}
function financeView(){
  const y2025=state.finance.find(r=>r.jahr==="2025");
  byId("headline").innerHTML=[
    card("Jahresergebnis 2025",money(number(y2025.jahresergebnis_chf)),"Ertragsüberschuss"),
    card("Nettoschuld I 2025",money(number(y2025.nettoschuld_i_chf)),"Fremdkapital minus Finanzvermögen"),
    card("Eigenkapital 2025",money(number(y2025.eigenkapital_chf)),"Bilanz per Jahresende"),
    card("Einwohner 2025",fmt(number(y2025.einwohner)),"Zählweise der Ausgangstabelle")
  ].join("");
  const per=byId("finance-unit").value==="perperson";
  const real=byId("finance-price").value==="real";
  const series=financeMetrics.flatMap(([key,label],i)=>financeSelected.has(key)?[{label,color:palette[i],points:state.finance.map(r=>({year:number(r.jahr),value:displayAmount(number(r[key])??(key==="nettoschuld_i_chf"&&r.jahr==="2026"?3092*5440:null),r,per,real),raw:number(r[key]),source:key==="nettoschuld_i_chf"&&r.jahr==="2026"?"https://www.beringen.ch/uploads/files/pdf/Beringen%20Online/Dokumente/Finanzen%20Dokumente/Finanzplan%202026-2029.pdf#page=17":r.quelle}))}]:[]);
  byId("finance-chart").innerHTML=graph(series,{label:"Finanzentwicklung",unit:priceUnit(per?"CHF pro Einwohner":"Mio. CHF",real),budget:true});
}
function tasksView(){
  const per=byId("tasks-unit").value==="perperson",real=byId("tasks-price").value==="real";
  const cats=[...new Set(state.tasks.map(r=>r.aufgabe))];
  const series=cats.filter(c=>state.selected.has(c)).map(c=>({label:c==="Finanzen und Steuern"?c+" (Nettoertrag)":c,color:palette[cats.indexOf(c)%palette.length],points:state.tasks.filter(r=>r.aufgabe===c).map(r=>{
    const finance=state.finance.find(f=>f.jahr===r.jahr)||{jahr:r.jahr};
    return {year:number(r.jahr),value:displayAmount(c==="Finanzen und Steuern"?-number(r.nettoaufwand_chf):number(r.nettoaufwand_chf),finance,per,real),raw:number(r.nettoaufwand_chf),source:r.quelle};
  })}));
  byId("tasks-chart").innerHTML=graph(series,{label:"Entwicklung des Nettoaufwands nach Aufgabe",unit:priceUnit(per?"CHF pro Einwohner":"Mio. CHF",real),budget:true});
}
function taskCheckboxes(){
  const cats=[...new Set(state.tasks.map(r=>r.aufgabe))],box=byId("task-options");box.replaceChildren();
  for(const [i,cat] of cats.entries()){
    const label=document.createElement("label"),input=document.createElement("input"),dot=document.createElement("span");
    input.type="checkbox";input.checked=state.selected.has(cat);
    input.addEventListener("change",()=>{input.checked?state.selected.add(cat):state.selected.delete(cat);tasksView();});
    dot.textContent=" ● ";dot.style.color=palette[i%palette.length];
    label.append(input,dot,document.createTextNode(cat));box.append(label);
  }
  tasksView();
}
const schoolFields=[
  ["Kindergarten","kindergarten_schueler","kindergarten_klassen"],
  ["Primarschule","primarschule_schueler","primarschule_klassen"],
  ["Realschule","realschule_schueler","realschule_klassen"],
  ["Sekundarschule","sekundarschule_schueler","sekundarschule_klassen"],
  ["Sonderklassen","sonderklassen_schueler","sonderklassen"]
];
function schoolsView(){
  const row=state.schools.find(r=>r.jahr===byId("school-year").value);
  const year=row.schuljahr,real=byId("school-price").value==="real";
  byId("school-headline").innerHTML=[
    card("Nettoaufwand pro Schüler",money(adjusted(number(row.kosten_pro_schueler_chf),row.jahr,real)),"Rechnung "+row.jahr+" / Schuljahr "+year),
    card("Nettoaufwand pro Klasse",money(adjusted(number(row.kosten_pro_klasse_chf),row.jahr,real)),"Inklusive Sonderklassen"),
    card("Schülerinnen und Schüler",fmt(number(row.schueler_total)),"Kantonale Schulstatistik"),
    card("Klassen",fmt(number(row.klassen_total)),"Nicht gleich Vollzeitpensen")
  ].join("");
  const tbody=schoolFields.map(([label,p,k])=>'<tr><td>'+label+'</td><td>'+fmt(number(row[p]))+'</td><td>'+fmt(number(row[k]))+'</td></tr>').join("");
  byId("school-table").innerHTML='<table><thead><tr><th>Schulstufe</th><th>Schüler</th><th>Klassen</th></tr></thead><tbody>'+tbody+'<tr><th>Total</th><th>'+fmt(number(row.schueler_total))+'</th><th>'+fmt(number(row.klassen_total))+'</th></tr></tbody></table>';
  const points=state.schools.map(r=>({year:number(r.jahr),value:adjusted(number(r.kosten_pro_schueler_chf),r.jahr,real),source:r.klassen_quelle||r.schueler_quelle}));
  byId("school-chart").innerHTML=graph([{label:"Nettoaufwand Bildung pro Schüler",color:palette[0],points}],{label:"Kostenentwicklung pro Schüler",unit:priceUnit("CHF pro Schüler",real)});
  byId("class-chart").innerHTML=graph([{label:"Nettoaufwand Bildung pro Klasse",color:palette[1],points:state.schools.map(r=>({year:number(r.jahr),value:adjusted(number(r.kosten_pro_klasse_chf),r.jahr,real),source:r.klassen_quelle||r.schueler_quelle}))}],{label:"Kostenentwicklung pro Klasse",unit:priceUnit("CHF pro Klasse",real)});
}
function sourceCard(text,url,subtitle){
  if(!url)return;const a=document.createElement("a");a.className="source";a.href=url;a.target="_blank";a.rel="noopener noreferrer";
  const title=document.createElement("strong");title.textContent=text;const small=document.createElement("small");small.textContent=subtitle;
  a.append(title,small);byId("sources").append(a);
}
function sourcesView(){
  const s=state.sources;for(const [year,url] of Object.entries(s.annual_accounts))sourceCard("Jahresrechnung "+year,url,"Gemeinde Beringen · Kopie auf Drive");
  sourceCard("Budget 2027",s.budget2027,"Gemeinde Beringen · PDF");
  sourceCard("Finanzplan 2027–2030",s.financial_plan2027_2030,"Gemeinde Beringen · PDF");
  sourceCard("Schulstatistik 2024/25",s.schools["2024/25"],"Verwaltungsbericht des Kantons Schaffhausen");
  sourceCard("Schulstatistik 2025/26",s.schools["2025/26"],"Verwaltungsbericht des Kantons Schaffhausen");
  sourceCard("Schulstatistik-Archiv",s.school_archive,"Kanton Schaffhausen · ältere Schuljahre");
  sourceCard("Ausgangstabelle «Bilanz»",s.original_table,"Google Sheets");
}
async function loadFile(url){
  const response=await fetch(url);
  if(!response.ok)throw new Error("Datei "+url+" konnte nicht geladen werden ("+response.status+").");
  return url.endsWith(".json")?response.json():parseCSV(await response.text());
}
async function comparison(){
 const data=await loadFile("data/gemeindevergleich.csv");
 const names=["Beringen","Thayngen","Neuhausen am Rheinfall","Neunkirch"];
 byId("comparison-chart").innerHTML=graph(names.map((name,i)=>({label:name,color:palette[i],points:data.filter(r=>r.gemeinde===name).map(r=>({year:number(r.jahr),value:number(r.nettoschuld_i_pro_einwohner_chf),source:r.quelle}))})),{label:"Nettoschuld I nach Gemeinde",unit:"CHF pro Einwohner"});
 byId("comparison-table").innerHTML="<table><thead><tr><th>Gemeinde</th><th>2023</th><th>2024</th></tr></thead><tbody>"+names.map(name=>"<tr><td>"+name+"</td>"+[2023,2024].map(y=>"<td>"+fmt(number(data.find(r=>r.gemeinde===name&&number(r.jahr)===y)?.nettoschuld_i_pro_einwohner_chf))+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
}
async function classComparison(){
 const data=await loadFile("data/klassenvergleich.csv");
 const names=[...new Set(data.map(r=>r.gemeinde))];
 byId("class-comparison").innerHTML=graph(names.map((name,i)=>({label:name,color:palette[i],points:data.filter(r=>r.gemeinde===name).map(r=>({year:number(r.jahr),value:r.gemeinde==="Beringen"&&number(r.klassen_total)!=null?number(r.klassen_total)*1000/number(state.finance.find(f=>f.jahr===r.jahr)?.einwohner):null,source:r.quelle}))})),{label:"Klassenzahlen im Gemeindevergleich",unit:"Klassen pro 1’000 Einwohner"});
}
async function planView(){
 const data=await loadFile("data/finanzplan.csv");
 const render=()=>{const per=byId("plan-unit").value==="perperson";const metrics=[["nettoschuld_pro_einwohner","Nettoschuld I",17],["darlehen_chf","Darlehensschulden",18],["verwaltungsvermoegen_abschreibbar_chf","Abzuschreibendes Verwaltungsvermögen",18],["jahresergebnis_chf","Jahresergebnis",9]];
 byId("plan-chart").innerHTML=graph(metrics.map(([key,label,page],i)=>({label,color:palette[i],points:data.map(r=>({year:number(r.jahr),value:key==="nettoschuld_pro_einwohner"?(per?number(r[key]):number(r[key])*number(r.einwohner)/1e6):(per?number(r[key])/number(r.einwohner):number(r[key])/1e6),source:r.quelle+"#page="+page}))})),{label:"Finanzplan 2026–2029",unit:per?"CHF pro Einwohner":"Mio. CHF"});};byId("plan-unit").addEventListener("change",render);render();
}
async function main(){
  try{
    const [finance,tasks,schools,sources]=await Promise.all([
      loadFile("data/finanzen.csv"),loadFile("data/nettoaufwand.csv"),
      loadFile("data/bildung.csv"),loadFile("data/quellen.json")
    ]);
    Object.assign(state,{finance,tasks,schools,sources});
    const options=byId("school-year");options.replaceChildren();
    state.schools.filter(r=>number(r.klassen_total)!=null).reverse().forEach(r=>{const option=document.createElement("option");option.value=r.jahr;option.textContent=r.schuljahr;options.append(option);});
    financeChoices();taskCheckboxes();schoolsView();sourcesView();await comparison();await classComparison();await planView();
    byId("finance-all").addEventListener("click",()=>{financeMetrics.forEach(([key])=>financeSelected.add(key));financeChoices();});
    byId("finance-reset").addEventListener("click",()=>{financeSelected.clear();financeSelected.add("gesamtaufwand_chf");financeSelected.add("gesamtertrag_chf");financeChoices();});
    byId("finance-unit").addEventListener("change",financeView);
    byId("finance-price").addEventListener("change",financeView);
    byId("tasks-price").addEventListener("change",tasksView);
    byId("school-price").addEventListener("change",schoolsView);
    byId("tasks-unit").addEventListener("change",tasksView);
    byId("school-year").addEventListener("change",schoolsView);
    byId("all-tasks").addEventListener("click",()=>{state.selected=new Set(state.tasks.map(x=>x.aufgabe));taskCheckboxes();});
    byId("default-tasks").addEventListener("click",()=>{state.selected=new Set(["Bildung","Soziale Sicherheit","Allgemeine Verwaltung"]);taskCheckboxes();});
  }catch(e){
    byId("headline").textContent="Die Datendateien konnten nicht geladen werden. Öffne das Dashboard über GitHub Pages, nicht direkt als lokale HTML-Datei.";
    console.error(e);
  }
}
main();
