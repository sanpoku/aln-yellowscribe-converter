const form=document.querySelector("#convert-form");
const input=document.querySelector("#aln-url");
const previewBtn=document.querySelector("#preview-btn");
const downloadBtn=document.querySelector("#download-btn");
const errorBox=document.querySelector("#error");
const results=document.querySelector("#results");
let currentUrl="";

function showError(message){
  errorBox.textContent=message;
  errorBox.hidden=false;
  results.hidden=true;
}
function setBusy(button,busy,label){
  button.disabled=busy;
  button.dataset.label ||= button.textContent;
  button.textContent=busy?label:button.dataset.label;
}
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

form.addEventListener("submit",event=>{
  event.preventDefault();
  document.querySelector("#catalogue-preview-btn").click();
});
downloadBtn.addEventListener("click",async()=>{
  if(!currentUrl)return;
  setBusy(downloadBtn,true,"Préparation du fichier…");
  try{
    const response=await fetch("/api/convert",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({url:currentUrl})
    });
    if(!response.ok){
      const data=await response.json();
      throw new Error(data.error||"Conversion impossible.");
    }
    const blob=await response.blob();
    const disposition=response.headers.get("Content-Disposition")||"";
    const match=disposition.match(/filename="([^"]+)"/);
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    link.download=match?.[1]||"liste-aln.rosz";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }catch(error){
    showError(error.message);
  }finally{
    setBusy(downloadBtn,false);
  }
});

// Universal catalogue mode
const catalogueFile=document.querySelector("#catalogue-file");
const catalogueConfig=document.querySelector("#catalogue-config");
const inspectBtn=document.querySelector("#catalogue-inspect-btn");
const cataloguePreviewBtn=document.querySelector("#catalogue-preview-btn");
const catalogueDownloadBtn=document.querySelector("#catalogue-download-btn");
const catalogueError=document.querySelector("#catalogue-error");
const catalogueSummary=document.querySelector("#catalogue-summary");
const catalogueReport=document.querySelector("#catalogue-report");
let catalogueReady=false;

function invalidateCataloguePreview(){
  catalogueReady=false;
  catalogueDownloadBtn.disabled=true;
}
function showCatalogueError(message){
  catalogueError.textContent=message;
  catalogueError.hidden=false;
  catalogueDownloadBtn.disabled=true;
  catalogueReady=false;
}
function currentCatalogueFile(){
  return catalogueFile.files?.[0]||null;
}
function readCatalogueConfig(){
  const raw=catalogueConfig.value.trim();
  if(!raw)return {};
  let value;
  try{value=JSON.parse(raw);}
  catch{throw new Error("Le champ de correspondances doit contenir un JSON valide.");}
  if(!value||typeof value!=="object"||Array.isArray(value)){
    throw new Error("Le champ de correspondances doit contenir un objet JSON.");
  }
  return value;
}
function catalogueHeaders(includeConfig=true){
  const headers={"Content-Type":"application/zip"};
  if(includeConfig){
    const config=readCatalogueConfig();
    if(Object.keys(config).length){
      headers["X-ArmyBridge-Config"]="uri:"+encodeURIComponent(JSON.stringify(config));
    }
  }
  return headers;
}
function appendCatalogueText(parent,tag,value,className){
  const element=document.createElement(tag);
  if(className)element.className=className;
  element.textContent=String(value??"");
  parent.appendChild(element);
  return element;
}
function appendCatalogueList(parent,items,className){
  if(!items?.length)return;
  const list=document.createElement("ul");
  if(className)list.className=className;
  for(const item of items)appendCatalogueText(list,"li",item);
  parent.appendChild(list);
}
function prepareCatalogueRequest(){
  const file=currentCatalogueFile();
  if(!file)throw new Error("Sélectionne d’abord un pack de catalogue au format ZIP.");
  return {file,headers:catalogueHeaders()};
}
async function postCatalogue(endpoint,withListUrl,includeConfig=true){
  const file=currentCatalogueFile();
  let url=endpoint;
  let requestOptions;
  if(withListUrl){
    const alnUrl=input.value.trim();
    if(!alnUrl)throw new Error("Colle d’abord le lien public de ta liste ALN dans le champ situé au-dessus.");
    if(file){
      url+="?url="+encodeURIComponent(alnUrl);
      requestOptions={method:"POST",headers:catalogueHeaders(includeConfig),body:file};
    }else{
      url=endpoint.replace("/api/catalogue/preview","/api/catalogue/auto-preview")
        .replace("/api/catalogue/convert","/api/catalogue/auto-convert");
      requestOptions={
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({url:alnUrl,config:includeConfig?readCatalogueConfig():{}})
      };
    }
  }else{
    if(!file)throw new Error("Ajoute un pack ZIP si tu souhaites inspecter un catalogue manuellement.");
    requestOptions={method:"POST",headers:catalogueHeaders(includeConfig),body:file};
  }
  const response=await fetch(url,requestOptions);
  const contentType=response.headers.get("Content-Type")||"";
  if(!response.ok){
    let message="La requête catalogue a échoué.";
    if(contentType.includes("application/json")){
      const data=await response.json();
      message=data.error||message;
      if(data.issues?.length)message+=" "+data.issues.map(issue=>issue.message||issue.code||issue.unit||"").filter(Boolean).join(" · ");
    }else{
      const body=await response.text();
      if(body)message=body;
    }
    throw new Error(message);
  }
  return {response,data:contentType.includes("application/json")?await response.json():null};
}
function renderCatalogueSummary(data){
  catalogueSummary.replaceChildren();
  appendCatalogueText(catalogueSummary,"strong",data.catalogue?.name||"Catalogue importé");
  appendCatalogueText(catalogueSummary,"p",
    `Système : ${data.gameSystem?.name||"Warhammer 40,000 11e édition"} · Révision ${data.catalogue?.revision||"?"} · ${data.libraryCount??0} bibliothèque(s) · ${data.unitCount??0} entrée(s)`);
  if(data.unitNames?.length)appendCatalogueList(catalogueSummary,data.unitNames,"catalogue-name-list");
  catalogueSummary.hidden=false;
}
function renderCatalogueReport(data){
  catalogueSummary.replaceChildren();
  const factionNames=(data.selectedFactions||[]).map(item=>item.name).filter(Boolean);
  appendCatalogueText(catalogueSummary,"strong",
    factionNames.length>1?"Liste multi-factions":(data.catalogue?.name||factionNames[0]||"Catalogue"));
  appendCatalogueText(catalogueSummary,"p",
    `${factionNames.length>1?factionNames.join(" · "):(data.selectedFaction||data.faction||"Faction non identifiée")} · ${data.points??"?"} points · ${data.units?.length||0} unité(s) analysée(s)`);
  if(data.catalogueSource)appendCatalogueText(catalogueSummary,"p","Source : "+data.catalogueSource.name+" · "+data.catalogueSource.license+" · révision "+data.catalogueSource.revision);
  catalogueSummary.hidden=false;

  catalogueReport.replaceChildren();
  const pointsAudit=data.pointsAudit;
  if(pointsAudit?.summary){
    const summary=pointsAudit.summary;
    appendCatalogueText(catalogueReport,"strong",
      `Contrôle des points officiels : ${summary.verifiedMatches||0} vérifiée(s) · ${summary.mismatches||0} écart(s) · ${summary.unverifiable||0} non vérifiable(s)`,
      "points-audit-summary");
  }
  for(const [unitIndex,unit] of (data.units||[]).entries()){
    const article=document.createElement("article");
    article.className="catalogue-unit";
    const factionIssue=(unit.issues||[]).some(issue=>
      ["ambiguous_unit_faction","unresolved_unit_faction","faction_catalogue_load_failed","faction_resolution_failed","catalogue_discovery_incomplete"].includes(issue.code)
    );
    const status=unit.ready?"Correspondance complète":unit.matched?"Correspondance partielle":
      (factionIssue?"Faction non résolue":"Introuvable dans le catalogue");
    appendCatalogueText(article,"strong",unit.unit||"Unité sans nom");
    appendCatalogueText(article,"span",status,unit.ready?"status-ready":"status-warning");
    const pointResult=pointsAudit?.results?.[unitIndex];
    if(pointResult){
      const auditLabels={
        verified_match:"Points officiels vérifiés",
        mismatch:"Écart avec les points officiels",
        unverifiable_missing_reference:"Référence officielle non intégrée",
        unverifiable_missing_faction_reference:"Faction non identifiée pour l’audit des points",
        unverifiable_model_count:"Format d’unité absent de la référence officielle",
        unverifiable_unit_ordinal:"Rang de cette unité absent de la grille officielle",
        unverifiable_wargear:"Coût de l’équipement non vérifiable",
        unverifiable_invalid_aln_points:"Coût ALN absent ou invalide",
        unverifiable_invalid_model_count:"Nombre de figurines invalide"
      };
      let auditLine=auditLabels[pointResult.status]||"Points non vérifiables";
      const officialBreakdown=Number(pointResult.wargearSurchargePoints)>0 &&
        Number.isSafeInteger(pointResult.basePoints)
        ? ` (base ${pointResult.basePoints} + équipement ${pointResult.wargearSurchargePoints})`
        : "";
      if(pointResult.status==="verified_match"){
        auditLine+=` · ${pointResult.actualPoints} pts${officialBreakdown}`;
      }else if(pointResult.status==="mismatch"){
        const delta=pointResult.delta>0?"+"+pointResult.delta:String(pointResult.delta);
        auditLine+=` · ALN ${pointResult.actualPoints} pts / officiel ${pointResult.expectedPoints} pts${officialBreakdown} (${delta})`;
      }else if(pointResult.actualPoints!==null && pointResult.actualPoints!==undefined){
        auditLine+=` · ALN ${pointResult.actualPoints} pts`;
      }
      appendCatalogueText(article,"p",auditLine,
        pointResult.status==="verified_match"?"points-audit-verified":
          pointResult.status==="mismatch"?"points-audit-mismatch":"points-audit-unverifiable");
    }
    if(unit.faction)appendCatalogueText(article,"p","Catalogue : "+unit.faction,"catalogue-model");
    const routingLabels={
      unit_keyword:"Faction identifiée sur la fiche ALN",
      chapter_keyword:"Chapitre identifié sur la fiche ALN",
      chapter_roster_default:"Chapitre repris du contexte de la liste",
      roster_default:"Faction reprise du contexte de la liste",
      explicit_override:"Faction imposée par la configuration",
      catalogue_signature:"Faction identifiée par correspondance unique dans les catalogues"
    };
    if(routingLabels[unit.routingMethod]){
      appendCatalogueText(article,"p",routingLabels[unit.routingMethod],"catalogue-model");
    }
    for(const model of unit.models||[]){
      const modelLine=`${model.count} × ${model.name}`;
      appendCatalogueText(article,"p",modelLine,"catalogue-model");
      if(model.equipment?.length){
        appendCatalogueList(article,model.equipment.map(item=>`${item.count} × ${item.name}`),"catalogue-equipment");
      }
    }
    const issueLabels={
      ambiguous_unit_faction:"Plusieurs factions correspondent aux mots-clés ou au profil de cette unité",
      unresolved_unit_faction:"Aucune faction autonome n’a pu être identifiée pour cette unité",
      catalogue_discovery_incomplete:"Tous les catalogues n’ont pas pu être inspectés ; l’identification reste incertaine",
      faction_catalogue_load_failed:"Impossible de charger le catalogue de cette faction",
      faction_resolution_failed:"La résolution de cette faction a échoué",
      unit_not_found:"Unité absente du catalogue fourni",
      models_not_found:"Aucune figurine correspondante dans le catalogue",
      unresolved_models:"Composition de figurines à corriger",
      unmatched_equipment:"Équipement non reconnu",
      ambiguous_equipment:"Équipement attribuable à plusieurs figurines",
      catalogue_constraints_or_warnings:"Une contrainte du catalogue n’est pas respectée",
      unmatched_enhancement:"Amélioration conservée comme note ALN (effet non appliqué)",
      ambiguous_enhancement:"Amélioration ambiguë conservée comme note ALN (effet non appliqué)",
      duplicate_enhancement:"Amélioration déjà sélectionnée dans l’équipement"
    };
    for(const issue of unit.issues||[]){
      const details=Array.isArray(issue.details)?issue.details:null;
      appendCatalogueText(article,"p",issueLabels[issue.code]||issue.message||issue.code||"Élément à vérifier","catalogue-issue");
      if(issue.enhancement)appendCatalogueText(article,"p",issue.enhancement,"catalogue-issue");
      if(issue.candidates?.length){
        appendCatalogueText(article,"p",
          "Factions possibles : "+issue.candidates.map(item=>item.name||item.id).join(", "),
          "catalogue-issue");
      }
      if(details?.length){
        const messages=details.map(item=>{
          if(typeof item==="string")return item;
          const name=item.name||item.modelName||item.sourceName||item.reason||"Élément";
          const reason=item.reason?": "+item.reason:"";
          const candidates=item.candidateModelNames?.length
            ? " (figurines possibles : "+item.candidateModelNames.join(", ")+")"
            : "";
          const factionCandidates=item.candidates?.length
            ? " (factions possibles : "+item.candidates.map(candidate=>candidate.name||candidate.id).join(", ")+")"
            : "";
          return name+reason+candidates+factionCandidates;
        });
        appendCatalogueList(article,messages,"catalogue-issue-list");
      }
    }
    catalogueReport.appendChild(article);
  }
  for(const issue of data.rosterIssues||[]){
    const article=document.createElement("article");
    article.className="catalogue-unit";
    appendCatalogueText(article,"strong","Validation de la liste complète");
    appendCatalogueText(article,"span","À corriger","status-warning");
    appendCatalogueText(article,"p",issue.message||issue.code||"La liste n’a pas passé la validation finale.","catalogue-issue");
    catalogueReport.appendChild(article);
  }
  catalogueReport.hidden=false;
}

catalogueFile.addEventListener("change",()=>{
  invalidateCataloguePreview();
  catalogueError.hidden=true;
  catalogueSummary.hidden=true;
  catalogueReport.hidden=true;
});
catalogueConfig.addEventListener("input",invalidateCataloguePreview);
input.addEventListener("input",invalidateCataloguePreview);

inspectBtn.addEventListener("click",async()=>{
  catalogueError.hidden=true;
  invalidateCataloguePreview();
  setBusy(inspectBtn,true,"Inspection…");
  try{
    const {data}=await postCatalogue("/api/catalogue/inspect",false,false);
    renderCatalogueSummary(data);
  }catch(error){
    showCatalogueError(error.message);
  }finally{
    setBusy(inspectBtn,false);
  }
});

cataloguePreviewBtn.addEventListener("click",async()=>{
  catalogueError.hidden=true;
  invalidateCataloguePreview();
  setBusy(cataloguePreviewBtn,true,"Correspondances…");
  try{
    const {data}=await postCatalogue("/api/catalogue/preview",true);
    renderCatalogueReport(data);
    catalogueReady=data.ok===true;
    catalogueDownloadBtn.disabled=!catalogueReady;
    if(!catalogueReady){
      appendCatalogueText(catalogueReport,"p",
        "L’export est bloqué tant que les unités, figurines, équipements et améliorations ne sont pas tous associés sans ambiguïté.",
        "catalogue-blocked");
    }
  }catch(error){
    showCatalogueError(error.message);
  }finally{
    setBusy(cataloguePreviewBtn,false);
  }
});

catalogueDownloadBtn.addEventListener("click",async()=>{
  if(!catalogueReady)return;
  catalogueError.hidden=true;
  setBusy(catalogueDownloadBtn,true,"Génération…");
  try{
    const {response}=await postCatalogue("/api/catalogue/convert",true);
    const blob=await response.blob();
    const disposition=response.headers.get("Content-Disposition")||"";
    const match=disposition.match(/filename="([^"]+)"/);
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    link.download=match?.[1]||"liste-aln.rosz";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }catch(error){
    showCatalogueError(error.message);
  }finally{
    setBusy(catalogueDownloadBtn,false);
    catalogueDownloadBtn.disabled=!catalogueReady;
  }
});
