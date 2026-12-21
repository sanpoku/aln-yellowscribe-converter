const form=document.querySelector("#convert-form");
const input=document.querySelector("#aln-url");
const previewBtn=document.querySelector("#preview-btn");
const downloadBtn=document.querySelector("#download-btn");
const errorBox=document.querySelector("#error");
const results=document.querySelector("#results");
let currentUrl="";
function showError(message){errorBox.textContent=message;errorBox.hidden=false;results.hidden=true;}
function setBusy(button,busy,label){button.disabled=busy;button.dataset.label ||= button.textContent;button.textContent=busy?label:button.dataset.label;}
form.addEventListener("submit",async event=>{
  event.preventDefault();errorBox.hidden=true;results.hidden=true;
  const url=input.value.trim();if(!url)return;
  currentUrl=url;setBusy(previewBtn,true,"Analyse en cours…");
  try{
    const response=await fetch("/api/preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Analyse impossible.");
    document.querySelector("#list-title").textContent=data.title||"Liste ALN";
    document.querySelector("#total-points").textContent=data.points??"—";
    document.querySelector("#faction-name").textContent=data.faction||"Faction inconnue";
    document.querySelector("#unit-count").textContent=data.units.length+" unités détectées";
    const warnings=[...(data.warnings||[]),...data.units.flatMap(u=>u.warnings||[])];
    const warningsBox=document.querySelector("#warnings");
    warningsBox.hidden=!warnings.length;
    warningsBox.textContent=warnings.length?"À vérifier : "+[...new Set(warnings)].join(" · "):"";
    document.querySelector("#unit-list").innerHTML=data.units.map(unit=>`<article class="unit"><div><strong>${escapeHtml(unit.name)}</strong><small>${escapeHtml(unit.category||"Unité")} · ${unit.models} figurine(s) · ${unit.weapons.length} arme(s)</small></div><span class="unit-points">${unit.points} pts</span></article>`).join("");
    results.hidden=false;results.scrollIntoView({behavior:"smooth",block:"start"});
  }catch(error){showError(error.message);}
  finally{setBusy(previewBtn,false);}
});
downloadBtn.addEventListener("click",async()=>{
  if(!currentUrl)return;setBusy(downloadBtn,true,"Préparation du fichier…");
  try{
    const response=await fetch("/api/convert",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:currentUrl})});
    if(!response.ok){const data=await response.json();throw new Error(data.error||"Conversion impossible.");}
    const blob=await response.blob();const disposition=response.headers.get("Content-Disposition")||"";
    const match=disposition.match(/filename="([^"]+)"/);
    const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=match?.[1]||"liste-aln.rosz";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(link.href);
  }catch(error){showError(error.message);}
  finally{setBusy(downloadBtn,false);}
});
function escapeHtml(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
