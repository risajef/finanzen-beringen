"use strict";
const assetUrl = document.currentScript.src;
const byId=id=>document.getElementById(id);
const number=v=>v==null||v===""?null:Number(v);
const fmt=(v,digits=0)=>v==null||!Number.isFinite(v)?"–":new Intl.NumberFormat("de-CH",{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(v);
const money=v=>v==null?"–":"CHF "+fmt(v);
const quotient=(amount,denominator)=>amount!=null&&denominator>0?amount/denominator:null;
const palette = Array.from({ length: 10 }, (_, index) => `var(--series-${index + 1})`);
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
    svg+='<rect x="'+bx+'" y="'+T+'" width="'+(W-R-bx)+'" height="'+(H-T-B)+'" class="chart-budget"/>';
    svg+='<text x="'+(bx+10)+'" y="'+(T+16)+'" font-size="12">Budget</text>';
  }
  for(let j=0;j<=Math.round(span/tick);j++){
    const v=lo+j*tick,pos=y(v);
    svg+='<line class="gridline'+(Math.abs(v)<tick/100?' zero-line':'')+'" x1="'+L+'" x2="'+(W-R)+'" y1="'+pos+'" y2="'+pos+'"/>';
    svg+='<text x="'+(L-12)+'" y="'+(pos+5)+'" text-anchor="end">'+fmt(v,Math.max(0,Math.min(6,-Math.floor(Math.log10(tick))+ (tick/mag===2.5?1:0))))+'</text>';
  }
  const coordinates=p=>x(p.year)+','+y(p.value);
  const polyline=(points,color)=>'<polyline fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" points="'+points.map(coordinates).join(' ')+'"/>';
  for(const s of lines){
    const first=s.points.find(p=>p.value!=null);
    if(first&&s.connectFrom?.year===first.year-1)svg+=polyline([s.connectFrom,first],s.color);
  }
  for(const s of lines){
    let group=[];
    const render=()=>{if(!group.length)return;
      if(group.length>1)svg+=polyline(group,s.color);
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
const balanceMetrics=[
  ["finanzvermoegen_chf","Finanzvermögen"],
  ["verwaltungsvermoegen_chf","Verwaltungsvermögen"],
  ["fremdkapital_chf","Fremdkapital"],
  ["eigenkapital_chf","Eigenkapital"],
  ["nettoschuld_i_chf","Nettoschuld I"]
];
const financeMetrics=[
  ["jahresergebnis_chf","Jahresergebnis"],...balanceMetrics,
  ["nettoschuld_hrm1_chf","Nettoschuld (HRM1)"],["eigenkapital_hrm1_chf","Eigenkapital (HRM1)"],
  ["gesamtaufwand_chf","Gesamtaufwand"],["gesamtertrag_chf","Gesamtertrag"]
];
const defaultFinance=["jahresergebnis_chf","nettoschuld_i_chf","nettoschuld_hrm1_chf"];
const financeSelected=new Set(defaultFinance);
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
  const latest=state.finance.filter(r=>r.art==="Rechnung").at(-1);
  byId("headline").innerHTML=[
    card("Jahresergebnis "+latest.jahr,money(number(latest.jahresergebnis_chf)),number(latest.jahresergebnis_chf)>=0?"Ertragsüberschuss":"Aufwandüberschuss"),
    card("Nettoschuld I "+latest.jahr,money(number(latest.nettoschuld_i_chf)),"Fremdkapital minus Finanzvermögen"),
    card("Eigenkapital "+latest.jahr,money(number(latest.eigenkapital_chf)),"Bilanz per Jahresende"),
    card("Einwohner "+latest.jahr,fmt(number(latest.einwohner)),"Gemeinderechnung")
  ].join("");
  const per=byId("finance-unit").value==="perperson";
  const real=byId("finance-price").value==="real";
  const series=financeMetrics.flatMap(([key,label],i)=>{
    if(!financeSelected.has(key))return [];
    const isBalance=balanceMetrics.some(([field])=>field===key)||key.includes("_hrm1_");
    const points=state.finance.map(row=>{
      const raw=number(row[key]);
      return {year:number(row.jahr),value:displayAmount(raw,row,per,real),raw,source:isBalance?row.bilanz_quelle:row.quelle};
    });
    return [{key,label,color:palette[i],points}];
  });
  const seriesFor=key=>series.find(line=>line.key===key);
  const lastPoint=key=>seriesFor(key)?.points.findLast(point=>point.value!=null);
  for(const [current,historical] of [
    ["nettoschuld_i_chf","nettoschuld_hrm1_chf"],["eigenkapital_chf","eigenkapital_hrm1_chf"]
  ]){
    const line=seriesFor(current);
    if(line)line.connectFrom=lastPoint(historical);
  }
  const netDebtSeries=seriesFor("nettoschuld_i_chf");
  if(netDebtSeries&&!real){
    const points=state.plan.filter(row=>state.finance.some(finance=>finance.jahr===row.jahr&&finance.art==="Budget")).map(row=>{
      const debt=number(row.nettoschuld_pro_einwohner);
      return {year:number(row.jahr),value:per?debt:debt*number(row.einwohner)/1e6,source:row.quelle+"#page=17"};
    });
    series.push({label:"Nettoschuld I (Budget)",color:netDebtSeries.color,points,connectFrom:lastPoint("nettoschuld_i_chf")});
  }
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
function schoolCostSeries(denominator,real){
  const rows=[...state.schools.map(row=>({...row,gemeinde:"Beringen"})),...state.peers.filter(row=>row.gemeinde!=="Beringen")];
  const names=[...new Set(rows.map(row=>row.gemeinde))];
  return names.map((name,i)=>({
    label:name,color:palette[i],
    points:rows.filter(row=>row.gemeinde===name).map(row=>{
      const cost=quotient(number(row.bildungs_nettoaufwand_chf),number(row[denominator]));
      return {year:number(row.jahr),value:adjusted(cost,row.jahr,real),source:row.bildungs_quelle};
    })
  })).filter(series=>series.points.some(point=>point.value!=null));
}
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
  byId("school-chart").innerHTML=graph(schoolCostSeries("schueler_total",real),{label:"Kostenentwicklung pro Schüler nach Gemeinde",unit:priceUnit("CHF pro Schüler",real)});
  byId("class-chart").innerHTML=graph(schoolCostSeries("klassen_total",real),{label:"Kostenentwicklung pro Klasse nach Gemeinde",unit:priceUnit("CHF pro Klasse",real)});
  byId("school-year-sources").replaceChildren(
    sourceLink("Jahresrechnung",row.bildungs_quelle),document.createTextNode(" · "),sourceLink("Schulstatistik",row.klassen_quelle)
  );
}
function sourceLink(label,url){
  const link=document.createElement("a");
  link.textContent=label;link.href=url;link.target="_blank";link.rel="noopener noreferrer";
  return link;
}
function sourceCard(text,url,subtitle){
  if(!url)return;const a=document.createElement("a");a.className="source";a.href=url;a.target="_blank";a.rel="noopener noreferrer";
  const title=document.createElement("strong");title.textContent=text;const small=document.createElement("small");small.textContent=subtitle;
  a.append(title,small);byId("sources").append(a);
}
function sourcesView(){
  const s=state.sources;
  for(const [year,url] of Object.entries(s.annual_accounts).reverse()){
    sourceCard("Rechnung "+year,url,year>=2019?"Gemeinde Beringen · PDF":"Kanton Schaffhausen · Grunddaten");
  }
  sourceCard("Budget 2027",s.budget2027,"Gemeinde Beringen · PDF");
  sourceCard("Finanzplan 2027–2030",s.financial_plan2027_2030,"Gemeinde Beringen · PDF");
  sourceCard("Schulstatistik-Archiv",s.school_archive,"Kanton Schaffhausen");
  sourceCard("Landesindex der Konsumentenpreise",s.consumer_price_index,"Bundesamt für Statistik · Jahresmittel");
  for(const [year,url] of Object.entries(s.comparison_population)){
    sourceCard("Einwohnerzahlen "+year,url,"Kanton Schaffhausen");
  }
}
async function loadFile(url){
  const response=await fetch(new URL(url, assetUrl));
  if(!response.ok)throw new Error("Datei "+url+" konnte nicht geladen werden ("+response.status+").");
  return url.endsWith(".json")?response.json():parseCSV(await response.text());
}
function budgetComparison(finance, budgets) {
  const accounts = new Map(finance
    .filter(row => row.art === "Rechnung" && number(row.jahresergebnis_chf) !== null)
    .map(row => [row.jahr, row]));
  const years = budgets.filter(budget => accounts.has(budget.jahr)).map(budget => {
    const account = accounts.get(budget.jahr);
    const planned = number(budget.budget_chf);
    const actual = number(account.jahresergebnis_chf);
    return { year: Number(budget.jahr), planned, actual, difference: actual - planned,
      budgetSource: budget.quelle, accountSource: account.quelle };
  });
  if (!years.length) {
    byId("budget-summary").textContent = "Es liegen keine Jahre mit Budget und Rechnung vor.";
    return;
  }
  const better = years.filter(row => row.difference > 0).length;
  const average = years.reduce((sum, row) => sum + row.difference, 0) / years.length;
  byId("budget-summary").textContent = `In ${better} von ${years.length} Jahren lag die Rechnung über dem Budget. Die durchschnittliche Differenz betrug ${money(average)}.`;
  byId("budget-chart").innerHTML = graph([
    { label: "Budget", color: palette[1], points: years.map(row => ({ year: row.year, value: row.planned, source: row.budgetSource })) },
    { label: "Rechnung", color: palette[0], points: years.map(row => ({ year: row.year, value: row.actual, source: row.accountSource })) },
  ], { label: "Budget und Rechnung im Vergleich", unit: "CHF · nominal" });
  const linkedAmount = (amount, source) => `<a href="${esc(source)}">${fmt(amount, 2)}</a>`;
  byId("budget-table").innerHTML = [...years].reverse().map(row =>
    `<tr><th scope="row">${row.year}</th><td>${linkedAmount(row.planned, row.budgetSource)}</td><td>${linkedAmount(row.actual, row.accountSource)}</td><td>${fmt(row.difference, 2)}</td></tr>`
  ).join("");
}
function comparison(id,data,metrics,defaultMetric,units){
  const names=[...new Set(data.map(row=>row.gemeinde))];
  const years=[...new Set(data.map(row=>row.jahr))].sort();
  const metric=byId(id+"-metric"),unit=byId(id+"-unit"),year=byId(id+"-year");
  if(metric){
    for(const [key,label] of metrics)metric.add(new Option(label,key));
    metric.value=defaultMetric;
  }
  for(const [key,label] of units)unit.add(new Option(label,key));
  for(const value of [...years].reverse())year.add(new Option(value,value));
  const render=()=>{
    const [key,label,sourceKey]=metrics.find(([field])=>field===(metric?.value??defaultMetric));
    const unitLabel=units.find(([field])=>field===unit.value)[1];
    const value=row=>{
      const raw=number(row?.[key]);
      if(raw==null)return null;
      if(unit.value==="million")return raw/1e6;
      return quotient(raw,number(row[unit.value]));
    };
    byId(id+"-chart").innerHTML=graph(names.map((name,i)=>({
      label:name,color:palette[i],
      points:years.map(y=>{
        const row=data.find(r=>r.gemeinde===name&&r.jahr===y);
        return {year:number(y),value:value(row),raw:number(row?.[key]),source:row?.[sourceKey]};
      })
    })),{label:label+" nach Gemeinde",unit:unitLabel});
    const rows=names.map(name=>{
      const row=data.find(r=>r.gemeinde===name&&r.jahr===year.value);
      const sources=[["Rechnung",row?.[sourceKey]]];
      if(unit.value==="einwohner")sources.push(["Einwohner",row?.einwohner_quelle]);
      if(unit.value==="schueler_total"||unit.value==="klassen_total")sources.push(["Schulstatistik",row?.schulstatistik_quelle]);
      const links=sources.filter(([,url])=>url).map(([title,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+title+'</a>').join(" · ");
      return "<tr><th scope=\"row\">"+esc(name)+"</th><td>"+fmt(value(row),unit.value==="million"?3:0)+"</td><td>"+links+"</td></tr>";
    }).join("");
    byId(id+"-table").innerHTML="<table><caption>"+label+" · "+year.value+"</caption><thead><tr><th>Gemeinde</th><th>"+unitLabel+"</th><th>Quellen</th></tr></thead><tbody>"+rows+"</tbody></table>";
  };
  for(const select of [metric,unit,year])select?.addEventListener("change",render);
  render();
}
function classComparison(data){
 const names=[...new Set(data.map(r=>r.gemeinde))];
 byId("class-comparison").innerHTML=graph(names.map((name,i)=>({
   label:name,color:palette[i],
   points:data.filter(row=>row.gemeinde===name).map(row=>({
     year:number(row.jahr),value:quotient(number(row.klassen_total),number(row.einwohner)/1000),source:row.quelle
   }))
 })),{label:"Klassen pro 1’000 Einwohner im Gemeindevergleich",unit:"Klassen pro 1’000 Einwohner"});
}
function planView(data){
 const render=()=>{const per=byId("plan-unit").value==="perperson";const metrics=[["nettoschuld_pro_einwohner","Nettoschuld I",17],["darlehen_chf","Darlehensschulden",18],["verwaltungsvermoegen_abschreibbar_chf","Abzuschreibendes Verwaltungsvermögen",18],["jahresergebnis_chf","Jahresergebnis",9]];
 byId("plan-chart").innerHTML=graph(metrics.map(([key,label,page],i)=>({label,color:palette[i],points:data.map(r=>({year:number(r.jahr),value:key==="nettoschuld_pro_einwohner"?(per?number(r[key]):number(r[key])*number(r.einwohner)/1e6):(per?number(r[key])/number(r.einwohner):number(r[key])/1e6),source:r.quelle+"#page="+page}))})),{label:"Finanzplan 2027–2030 mit Budget 2026",unit:per?"CHF pro Einwohner":"Mio. CHF"});};byId("plan-unit").addEventListener("change",render);render();
}
async function residenceView(){
  const target=byId("residence-comparison");
  if(!target)return;
  try{
    const data=await loadFile("data/schueler_wohnort.csv");
    const max=Math.max(...data.map(r=>number(r.schueler_durchschnitt_gerundet)));
    target.innerHTML='<table><thead><tr><th>Gemeinde</th><th>Ø Schüler</th><th>Vergleich</th><th>Quelle</th></tr></thead><tbody>'+data.map(r=>{
      const v=number(r.schueler_durchschnitt_gerundet);
      return '<tr><th scope="row">'+esc(r.gemeinde)+'</th><td>'+fmt(v)+'</td><td><meter min="0" max="'+max+'" value="'+v+'" aria-label="'+esc(r.gemeinde)+'"></meter></td><td><a href="'+esc(r.quelle)+'">PDF</a></td></tr>';
    }).join("")+'</tbody></table>';
  }catch(e){target.textContent="Wohnortstatistik konnte nicht geladen werden.";console.error(e);}
}
async function reservesView(){
 const target=byId("reserve-table");
 if(!target)return;
 try{
  const data=await loadFile("data/reserven.csv");
  const names=[...new Set(data.map(r=>r.gemeinde))];
  for(const [id,key,label] of [["reserve-chart","reserven_ende_chf","Finanzpolitische Reserven per Jahresende"],["reserve-result-chart","ergebnis_neutralisierte_bestandsveraenderung_chf","Ergebnis bei neutralisierter Reservebestandsveränderung"]]){
   byId(id).innerHTML=graph(names.map((name,i)=>({label:name,color:palette[i],points:data.filter(r=>r.gemeinde===name).map(r=>({year:number(r.jahr),value:number(r[key])/1e6,raw:number(r[key]),source:r.quelle}))})),{label,unit:"Mio. CHF"});
  }
  target.innerHTML='<table><thead><tr><th>Jahr</th><th>Gemeinde</th><th>Reserven Ende (CHF)</th><th>Veränderung (CHF)</th><th>Publiziertes Ergebnis (CHF)</th><th>Rechnerisch neutralisiert (CHF)</th><th>Quelle</th></tr></thead><tbody>'+data.map(r=>'<tr><td>'+esc(r.jahr)+'</td><th scope="row">'+esc(r.gemeinde)+'</th>'+["reserven_ende_chf","veraenderung_chf","jahresergebnis_chf","ergebnis_neutralisierte_bestandsveraenderung_chf"].map(k=>'<td>'+fmt(number(r[k]),2)+'</td>').join("")+'<td><a href="'+esc(r.quelle)+'">PDF</a></td></tr>').join("")+'</tbody></table>';
 }catch(e){target.textContent="Reservedaten konnten nicht geladen werden.";console.error(e);}
}
async function main(){
  try{
    const [finance,tasks,schools,sources,peers,classes,plan,budgets]=await Promise.all([
      loadFile("data/finanzen.csv"),loadFile("data/nettoaufwand.csv"),
      loadFile("data/bildung.csv"),loadFile("data/quellen.json"),
      loadFile("data/gemeindevergleich.csv"),loadFile("data/klassenvergleich.csv"),loadFile("data/finanzplan.csv"),
      loadFile("data/budgetvergleich.csv")
    ]);
    Object.assign(state,{finance,tasks,schools,sources,plan,peers});
    const options=byId("school-year");options.replaceChildren();
    state.schools.filter(r=>number(r.klassen_total)!=null).reverse().forEach(r=>{const option=document.createElement("option");option.value=r.jahr;option.textContent=r.schuljahr;options.append(option);});
    financeChoices();taskCheckboxes();schoolsView();sourcesView();classComparison(classes);planView(plan);
    budgetComparison(finance, budgets);
    reservesView();
    residenceView();
    const financeComparisonMetrics=[["jahresergebnis_chf","Jahresergebnis","ergebnis_quelle"],
      ...balanceMetrics.map(([key,label])=>[key,label,"bilanz_quelle"])];
    const amountUnits=[["einwohner","CHF pro Einwohner"],["million","Mio. CHF"]];
    comparison("comparison",peers,financeComparisonMetrics,"nettoschuld_i_chf",amountUnits);
    comparison("school-comparison",peers,[["bildungs_nettoaufwand_chf","Nettoaufwand Bildung","bildungs_quelle"]],
      "bildungs_nettoaufwand_chf",[...amountUnits,["schueler_total","CHF pro Schüler"],["klassen_total","CHF pro Klasse"]]);
    byId("finance-all").addEventListener("click",()=>{financeMetrics.forEach(([key])=>financeSelected.add(key));financeChoices();});
    byId("finance-reset").addEventListener("click",()=>{financeSelected.clear();defaultFinance.forEach(key=>financeSelected.add(key));financeChoices();});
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
