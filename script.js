const DISTRICTS = [
"Ranchi","Jamshedpur / Tata","Dhanbad","Bokaro","Deoghar","Hazaribagh","Giridih","Ramgarh",
"Medininagar / Daltonganj","Phusro","Chirkunda","Gumla","Lohardaga","Khunti","Simdega",
"Chaibasa","Jhumri Tilaiya","Sahibganj","Dumka","Pakur","Godda","Chatra","Koderma","Latehar","Garhwa"
];

const CATEGORIES = ["Water Supply","Electricity","Roads & Infrastructure","Sanitation","Public Safety","Healthcare","Education","Transport"];
const KEYWORDS = {
  "Water Supply":["water","drain","pipe","tap","irrigation","leak","flood","sewage"],
  "Electricity":["electric","power","street light","transformer","current","pole"],
  "Roads & Infrastructure":["road","pothole","bridge","street","footpath","building","culvert"],
  "Sanitation":["garbage","waste","toilet","clean","sanitation","dump"],
  "Public Safety":["crime","unsafe","accident","police","streetlight","security","danger"],
  "Healthcare":["hospital","health","clinic","medicine","ambulance","doctor"],
  "Education":["school","college","teacher","student","classroom","education"],
  "Transport":["bus","traffic","transport","auto","vehicle","parking","railway"]
};

let reports = JSON.parse(localStorage.getItem("jci_reports") || "[]");
let selectedSolutionId = null;
let files = [];
let recognition = null;
let map, marker;

const $ = id => document.getElementById(id);
const save = () => localStorage.setItem("jci_reports", JSON.stringify(reports));
const uid = () => "JH-" + new Date().getFullYear() + "-" + Math.random().toString(36).slice(2,7).toUpperCase();
const fmtDate = d => new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date(d));

function populateDistricts(){
  $("district").innerHTML = '<option value="">Select district</option>' + DISTRICTS.map(d=>`<option>${d}</option>`).join("");
  $("categoryFilter").innerHTML = '<option value="">All departments</option>' + CATEGORIES.map(c=>`<option>${c}</option>`).join("");
}
function categorize(text){
  const t = text.toLowerCase();
  let best = "Public Administration", score = 0;
  for(const [cat, words] of Object.entries(KEYWORDS)){
    const s = words.reduce((n,w)=>n+(t.includes(w)?1:0),0);
    if(s>score){score=s;best=cat}
  }
  return CATEGORIES.includes(best) ? best : "Public Safety";
}
function priority(text){ return /urgent|danger|accident|emergency|unsafe|flood/i.test(text) ? "High" : "Normal"; }

function renderStats(){
  $("statTotal").textContent=reports.length;
  $("statProgress").textContent=reports.filter(r=>r.status==="In Progress").length;
  $("statResolved").textContent=reports.filter(r=>r.status==="Resolved").length;
}
function renderReports(){
  const q=$("searchReports").value.toLowerCase().trim(), sf=$("statusFilter").value, cf=$("categoryFilter").value;
  const filtered=reports.filter(r=>(!q || `${r.id} ${r.description} ${r.district} ${r.category}`.toLowerCase().includes(q))&&(!sf||r.status===sf)&&(!cf||r.category===cf));
  $("reportsGrid").innerHTML=filtered.length ? filtered.map(r=>{
    const cls=r.status.toLowerCase().replace(" ","-");
    return `<article class="report-card">
      <div class="report-top"><span class="tracking-id">${r.id}</span><span class="pill status-${cls}">${r.status}</span></div>
      <h3>${escapeHTML(r.category)}</h3>
      <p>${escapeHTML(r.description.slice(0,190))}${r.description.length>190?"…":""}</p>
      <div class="report-meta"><span class="pill">${escapeHTML(r.district || "Map location")}</span><span class="pill">${r.priority} priority</span></div>
      <small>${fmtDate(r.createdAt)}</small>
      <div class="report-footer"><span class="solution-badge">${r.solution?"✓ Solution added":"Solution pending"}</span><button class="btn small" onclick="openSolution('${r.id}')">Add Solution</button></div>
    </article>`;
  }).join("") : `<div class="form-card"><strong>No reports found.</strong><p>Change the filters or submit a new civic issue.</p></div>`;
}
function escapeHTML(s=""){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));}

function initMap(){
  map=L.map("map").setView([23.3441,85.3096],7);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
  map.on("click",e=>setMapLocation(e.latlng.lat,e.latlng.lng));
}
function setMapLocation(lat,lng){
  $("latitude").value=lat.toFixed(6);$("longitude").value=lng.toFixed(6);
  if(marker) marker.setLatLng([lat,lng]); else marker=L.marker([lat,lng]).addTo(map);
}
$("geoBtn").addEventListener("click",()=>{
  if(!navigator.geolocation){toast("Geolocation is not supported by this browser.");return}
  navigator.geolocation.getCurrentPosition(pos=>{
    setMapLocation(pos.coords.latitude,pos.coords.longitude);map.setView([pos.coords.latitude,pos.coords.longitude],15);
  },()=>toast("Location permission was not granted."));
});

document.querySelectorAll(".loc-tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".loc-tab").forEach(b=>b.classList.remove("active"));btn.classList.add("active");
  $("mapPanel").classList.toggle("hidden",btn.dataset.location!=="map");$("manualPanel").classList.toggle("hidden",btn.dataset.location!=="manual");
  if(map) setTimeout(()=>map.invalidateSize(),100);
}));

function renderPreviews(){
  $("previewGrid").innerHTML=files.map((f,i)=>{
    const url=URL.createObjectURL(f), media=f.type.startsWith("video")?`<video src="${url}" controls preload="metadata"></video>`:`<img src="${url}" alt="Evidence preview">`;
    return `<div class="preview">${media}<button type="button" class="remove-file" onclick="removeFile(${i})" aria-label="Remove ${escapeHTML(f.name)}">×</button><span>${escapeHTML(f.name)}</span></div>`;
  }).join("");
}
function addFiles(list){
  const allowed=["image/jpeg","image/png","image/heic","video/mp4","video/quicktime","video/x-msvideo"];
  const incoming=[...list];
  const bad=incoming.find(f=>!allowed.includes(f.type) && !/\.(jpg|jpeg|png|heic|mp4|mov|avi)$/i.test(f.name));
  if(bad){toast("Unsupported file type.");return}
  if(incoming.some(f=>f.size>50*1024*1024)){toast("Each file must be 50 MB or smaller.");return}
  files=[...files,...incoming];renderPreviews();
}
window.removeFile=i=>{files.splice(i,1);renderPreviews()};
$("evidenceInput").addEventListener("change",e=>addFiles(e.target.files));
["dragenter","dragover"].forEach(ev=>$("dropzone").addEventListener(ev,e=>{e.preventDefault();$("dropzone").classList.add("dragover")}));
["dragleave","drop"].forEach(ev=>$("dropzone").addEventListener(ev,e=>{e.preventDefault();$("dropzone").classList.remove("dragover")}));
$("dropzone").addEventListener("drop",e=>addFiles(e.dataTransfer.files));

$("micBtn").addEventListener("click",()=>{
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){toast("Speech recognition is not supported. Try Chrome or Edge.");return}
  if(recognition){recognition.stop();return}
  recognition=new SpeechRecognition();recognition.lang=$("voiceLanguage").value;recognition.interimResults=true;recognition.continuous=true;
  $("micBtn").classList.add("recording");$("micBtn").setAttribute("aria-pressed","true");$("recordingStatus").textContent="Listening…";
  recognition.onresult=e=>{
    let finalText="";
    for(let i=e.resultIndex;i<e.results.length;i++) finalText+=e.results[i][0].transcript;
    if(e.results[e.results.length-1].isFinal) $("description").value=($("description").value+" "+finalText).trim();
  };
  recognition.onerror=()=>stopRecognition("Voice input stopped.");
  recognition.onend=()=>stopRecognition("Voice input");
  recognition.start();
});
function stopRecognition(status){if(recognition){recognition=null;$("micBtn").classList.remove("recording");$("micBtn").setAttribute("aria-pressed","false");$("recordingStatus").textContent=status;}}

$("issueForm").addEventListener("submit",e=>{
  e.preventDefault();
  const desc=$("description").value.trim();
  if(!desc){$("formError").textContent="Please enter a problem description."; $("description").focus(); return}
  if(!$("latitude").value && !$("district").value && !$("address").value.trim()){ $("formError").textContent="Please select a map location or enter a manual address."; return}
  $("formError").textContent="";
  const category=categorize(desc + " " + ($("address").value||"") + " " + ($("district").value||""));
  const report={id:uid(),createdAt:new Date().toISOString(),fullName:$("fullName").value.trim(),description:desc,district:$("district").value,address:$("address").value.trim(),lat:$("latitude").value,lng:$("longitude").value,category,priority:priority(desc),status:"Pending",solution:""};
  reports.unshift(report);save();renderAll();$("issueForm").reset();files=[];renderPreviews();toast(`Problem submitted. Tracking ID: ${report.id}`);location.hash="reports";
});

function renderTracking(r){
  if(!r){$("trackingResult").className="tracking-result empty";$("trackingResult").textContent="No report found for that tracking ID.";return}
  const steps=["Pending","Under Review","In Progress","Resolved"], idx=steps.indexOf(r.status);
  $("trackingResult").className="tracking-result";
  $("trackingResult").innerHTML=`<div class="report-top"><div><span class="tracking-id">${r.id}</span><h3>${escapeHTML(r.category)}</h3></div><span class="pill status-${r.status.toLowerCase().replace(" ","-")}">${r.status}</span></div>
  <p>${escapeHTML(r.description)}</p><div class="tracking-steps">${steps.map((s,i)=>`<span class="${i<=idx?"done":""}">${i+1}. ${s}</span>`).join("")}</div><small>Submitted ${fmtDate(r.createdAt)} • ${escapeHTML(r.district||"Map location")}</small>`;
}
$("trackBtn").addEventListener("click",()=>renderTracking(reports.find(r=>r.id.toLowerCase()===$("trackingInput").value.trim().toLowerCase())));

window.openSolution=id=>{selectedSolutionId=id;$("solutionText").value=reports.find(r=>r.id===id)?.solution||"";$("solutionModal").classList.remove("hidden");$("solutionText").focus()};
function closeModal(){$("solutionModal").classList.add("hidden");selectedSolutionId=null}
$("closeModal").addEventListener("click",closeModal);
$("solutionModal").addEventListener("click",e=>{if(e.target.id==="solutionModal")closeModal()});
$("saveSolution").addEventListener("click",()=>{
  const r=reports.find(x=>x.id===selectedSolutionId), text=$("solutionText").value.trim();
  if(!r||!text){toast("Enter resolution details.");return}
  r.solution=text;r.solutionLanguage=$("solutionLanguage").value;r.status="Resolved";r.resolvedAt=new Date().toISOString();save();renderAll();closeModal();toast("Solution saved and report marked Resolved.");
});

$("searchReports").addEventListener("input",renderReports);$("statusFilter").addEventListener("change",renderReports);$("categoryFilter").addEventListener("change",renderReports);

const translations={
  en:{navHome:"Home",navReport:"Report Issue",navTracking:"Tracking",navReports:"Submitted Reports",eyebrow:"CITIZEN • UNIVERSITY • INDUSTRY • GOVERNMENT",heroTitle:"Turn local problems into <span>real solutions.</span>",heroText:"A transparent digital space to report civic challenges, route them to the right department, track progress, and connect communities with innovators.",reportBtn:"Report a Problem",viewReports:"View Reports",issues:"Issues",progress:"In Progress",resolved:"Resolved",builtBy:"Built for Smart India Hackathon",reportTitle:"Tell us what needs attention.",reportSub:"Every field is optional except the issue description and location."},
  hi:{navHome:"होम",navReport:"समस्या दर्ज करें",navTracking:"ट्रैकिंग",navReports:"दर्ज समस्याएँ",eyebrow:"नागरिक • विश्वविद्यालय • उद्योग • सरकार",heroTitle:"स्थानीय समस्याओं को <span>वास्तविक समाधान</span> में बदलें।",heroText:"नागरिक समस्याएँ दर्ज करें, सही विभाग तक पहुँचाएँ और समाधान की प्रगति देखें।",reportBtn:"समस्या दर्ज करें",viewReports:"रिपोर्ट देखें",issues:"समस्याएँ",progress:"प्रगति में",resolved:"समाधान",builtBy:"स्मार्ट इंडिया हैकाथॉन के लिए",reportTitle:"बताइए किस समस्या पर ध्यान चाहिए।",reportSub:"समस्या विवरण और स्थान आवश्यक हैं।"},
  ta:{navHome:"முகப்பு",navReport:"பிரச்சினையை பதிவு செய்",navTracking:"கண்காணிப்பு",navReports:"சமர்ப்பித்த அறிக்கைகள்",eyebrow:"குடிமக்கள் • பல்கலைக்கழகம் • தொழில் • அரசு",heroTitle:"உள்ளூர் பிரச்சினைகளை <span>உண்மையான தீர்வுகளாக</span> மாற்றுங்கள்.",heroText:"குடிமக்கள் பிரச்சினைகளை பதிவு செய்து, சரியான துறைக்கு அனுப்பி, தீர்வு முன்னேற்றத்தை கண்காணிக்கலாம்.",reportBtn:"பிரச்சினையை பதிவு செய்",viewReports:"அறிக்கைகளை காண்க",issues:"பிரச்சினைகள்",progress:"முன்னேற்றத்தில்",resolved:"தீர்க்கப்பட்டது",builtBy:"ஸ்மார்ட் இந்தியா ஹேக்கத்தானுக்காக",reportTitle:"எதில் கவனம் தேவை என்பதை கூறுங்கள்.",reportSub:"பிரச்சினை விளக்கமும் இருப்பிடமும் அவசியம்."}
};
$("interfaceLanguage").addEventListener("change",()=>{
  const t=translations[$("interfaceLanguage").value];
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.innerHTML=t[el.dataset.i18n]||el.innerHTML});
  document.documentElement.lang=$("interfaceLanguage").value;
});
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),3500)}
function renderAll(){renderStats();renderReports()}
populateDistricts();initMap();renderAll();
