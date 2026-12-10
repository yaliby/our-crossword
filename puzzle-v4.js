"use strict";
const WIDTH=19, HEIGHT=12;
const keysFor=(r,c,d,len)=>Array.from({length:len},(_,i)=>d==="a"?r*WIDTH+c-i:(r+i)*WIDTH+c);
const clues=[
[1,"a",7,18,9,"הסדרה שלנו",0,18,"a"],
[2,"d",6,3,2,"השם האהוב עלייך",0,12,"d"],
[3,"d",0,17,12,"התאריך הרשמי",0,10,"d"],
[4,"d",5,13,4,"הצד שלך במיטה",2,17,"a"],
[5,"d",1,11,3,"השם של אבא שלך",2,16,"d"],
[6,"a",4,12,9,"הדמות האהובה שלך בקופה ראשית",5,16,"a"],
[7,"a",2,15,10,"איפה הצעתי לך לצאת בפעם הראשונה?",2,5,"d"],
[8,"d",4,1,4,"זו הופעה ____",2,2,"d"],
[9,"a",6,18,19,"שיר שאנחנו אוהבים",4,18,"a"],
[10,"d",5,11,5,"עבורי את",6,16,"a"],
[11,"d",2,8,6,"ב־24",6,14,"d"],
[12,"a",1,17,4,"אני לא יודע להכין",7,11,"a"],
[13,"a",5,17,4,"איפה היה הדייט הראשון שלנו?",8,5,"a"],
[14,"a",4,3,3,"משבעת המינים",8,3,"d"],
[15,"a",5,13,9,"רוטב לפסטה",9,15,"a"],
[16,"d",2,10,3,"הייתי מביא לך",9,8,"d"],
[17,"a",7,8,8,"חוויה ראשונה",11,14,"a"],
[18,"d",6,14,4,"האדם הראשון שהכרת מהמשפחה שלי",4,18,"d"]
].map(([n,d,r,c,len,label,oldR,oldC,oldD])=>({n,d,label,keys:keysFor(r,c,d,len),previousKeys:keysFor(oldR,oldC,oldD,len)}));
const $=id=>document.getElementById(id), grid=$("grid"), word=$("word"), list=$("clueList"), storageKey="our-crossword-layout-v2";
const cells=new Map, starts=new Map, buttons=new Map;
for(const q of clues){
  const k=q.keys[0];
  if(!starts.has(k))starts.set(k,[]);
  starts.get(k).push(q.n);
  for(const key of q.keys){if(!cells.has(key))cells.set(key,[]);cells.get(key).push(q)}
}
const nums=new Map([...starts].map(([k,nn])=>[k,nn.join("/")]));
const toPlainLetter=ch=>({"ך":"כ","ם":"מ","ן":"נ","ף":"פ","ץ":"צ"}[ch]||ch);
const validLetter=value=>typeof value==="string"&&/^[א-תa-zA-Z0-9]$/.test(value);
let letters={}, canSave=true;
try{
  const current=localStorage.getItem(storageKey);
  if(current!==null){
    const saved=JSON.parse(current)||{};
    for(const k of cells.keys())if(validLetter(saved[k]))letters[k]=saved[k];
  }else{
    const previous=JSON.parse(localStorage.getItem("our-crossword-layout-v1")||"{}")||{};
    const matching=new Map(), conflicts=new Set();
    for(const q of clues)q.keys.forEach((k,i)=>{
      const ch=previous[q.previousKeys[i]];
      if(!validLetter(ch))return;
      if(matching.has(k)&&toPlainLetter(matching.get(k))!==toPlainLetter(ch))conflicts.add(k);
      else if(!matching.has(k)||ch!==toPlainLetter(ch))matching.set(k,ch);
    });
    for(const [k,ch] of matching)if(!conflicts.has(k))letters[k]=ch;
    localStorage.setItem(storageKey,JSON.stringify(letters));
  }
}catch{}
let chosen=clues[0], active=0;
const nameOf=d=>d==="a"?"מאוזן":"מאונך";
const clean=s=>Array.from(s.normalize("NFKC").replace(/[^א-תA-Za-z0-9]/g,""));
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(letters))}catch{canSave=false;$("storageInfo").textContent="ההתקדמות לא תישמר לאחר סגירת הדף."}queueReveal()}
function paint(){
const total=Object.keys(letters).length;
$("progress").max=cells.size;$("progress").value=total;
$("progressText").textContent=total+" מתוך "+cells.size;
$("status").textContent=total===cells.size?"מילאתם את כל המשבצות!":"מקלידים אותיות בלי רווחים.";
for(const [k,el] of buttons){const qs=cells.get(k);el.classList.toggle("on",qs.includes(chosen));el.classList.toggle("here",chosen.keys[active]===k);el.lastChild.textContent=letters[k]||"";el.setAttribute("aria-label", "משבצת"+(nums.has(k)?" "+nums.get(k):"")+(letters[k]?" · "+letters[k]:" · ריקה"))}
for(let i=0;i<word.children.length;i++){const el=word.children[i];el.classList.toggle("active",i===active);if(el.value!==(letters[chosen.keys[i]]||""))el.value=letters[chosen.keys[i]]||""}
for(const b of list.querySelectorAll("button")){const isCurrent=Number(b.dataset.n)===chosen.n;b.classList.toggle("current",isCurrent);b.setAttribute("aria-current",isCurrent?"true":"false")}
}
function focusAt(i){active=Math.max(0,Math.min(i,chosen.keys.length-1));const el=word.children[active];if(el){el.focus({preventScroll:true});el.select();}paint()}
function renderWord(){
word.replaceChildren();
$("tag").textContent=chosen.n+" "+nameOf(chosen.d)+" · "+chosen.keys.length+" אותיות";
$("prompt").textContent=chosen.label;
chosen.keys.forEach((key,i)=>{
const el=document.createElement("input");el.type="text";el.className="letter";el.autocomplete="off";el.autocapitalize="off";el.spellcheck=false;el.setAttribute("aria-label","אות "+(i+1)+" מתוך "+chosen.keys.length);el.value=letters[key]||"";
el.addEventListener("focus",()=>{active=i;paint();el.select()});
const enter=raw=>{const chars=clean(raw);if(!chars.length){delete letters[key];persist();paint();return}chars.slice(0,chosen.keys.length-i).forEach((ch,n)=>letters[chosen.keys[i+n]]=ch);persist();focusAt(i+chars.length)};
el.addEventListener("input",e=>{if(!e.isComposing)enter(el.value)});
el.addEventListener("compositionend",()=>enter(el.value));
el.addEventListener("paste",e=>{e.preventDefault();enter(e.clipboardData?.getData("text")||"")});
el.addEventListener("keydown",e=>{if(e.key==="Backspace"){e.preventDefault();if(letters[key]){delete letters[key];persist();paint()}else if(i){delete letters[chosen.keys[i-1]];persist();focusAt(i-1)}}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();focusAt(i+(e.key==="ArrowLeft"?1:-1))}else if(e.key==="Enter"){e.preventDefault();move(1,true)}});
word.append(el);
});
}
function renderClues(){
$("across").setAttribute("aria-selected",chosen.d==="a");$("down").setAttribute("aria-selected",chosen.d==="d");
$("clue-panel").setAttribute("aria-labelledby",chosen.d==="a"?"across":"down");
list.replaceChildren();
for(const q of clues.filter(q=>q.d===chosen.d)){
const li=document.createElement("li"), b=document.createElement("button");b.type="button";b.dataset.n=q.n;
const no=document.createElement("b"), title=document.createElement("span"), len=document.createElement("small");no.textContent=q.n;title.textContent=q.label;len.textContent="("+q.keys.length+")";b.append(no,title,len);li.append(b);list.append(li);
b.onclick=()=>{choose(q,0,true);if(innerWidth<=740)$("prompt").scrollIntoView({block:"nearest",behavior:"instant"})};
}
}
function choose(q,i=0,focus=false){const changedDirection=chosen.d!==q.d||!list.children.length;chosen=q;active=i;renderWord();if(changedDirection)renderClues();if(focus)focusAt(i);else paint()}
function move(n,focus=false){const qs=clues.filter(q=>q.d===chosen.d);choose(qs[(qs.indexOf(chosen)+n+qs.length)%qs.length],0,focus)}
for(let k=0;k<HEIGHT*WIDTH;k++){
if(!cells.has(k)){const el=document.createElement("div");el.className="void";el.setAttribute("aria-hidden","true");grid.append(el);continue}
const el=document.createElement("button");el.type="button";el.className="square";
const above=k-WIDTH, left=k-1, entries=cells.get(k);
if(cells.has(above)&&!entries.some(q=>q.d==="d"&&q.keys.includes(above)))el.classList.add("divider-top");
if(k%WIDTH!==0&&cells.has(left)&&!entries.some(q=>q.d==="a"&&q.keys.includes(left)))el.classList.add("divider-left");
if(nums.has(k)){const n=document.createElement("small");n.textContent=nums.get(k);if(starts.get(k).length>1)n.classList.add("double-number");n.setAttribute("aria-hidden","true");el.append(n)}
el.append(document.createElement("span"));el.onclick=()=>{const qs=cells.get(k);let q=qs.includes(chosen)?chosen:qs.find(x=>x.d===chosen.d)||qs[0];if(q===chosen&&chosen.keys[active]===k&&qs.length>1)q=qs.find(x=>x!==chosen);choose(q,q.keys.indexOf(k),true)};buttons.set(k,el);grid.append(el);
}
$("across").onclick=()=>choose(clues.find(q=>q.d==="a"));
$("down").onclick=()=>choose(clues.find(q=>q.d==="d"));
$("prev").onclick=()=>move(-1,true);$("next").onclick=()=>move(1,true);
$("reset").onclick=()=>{if(confirm("לנקות את כל האותיות שמילאתם?")){letters={};persist();choose(clues[0]);}};
const stableKeys=[...cells.keys()].sort((a,b)=>a-b);
const boardKey=()=>stableKeys.map(k=>toPlainLetter(letters[k]||"")).join("");
const revealDialog=$("reveal"), revealPhoto=$("revealPhoto"), feedback=$("answerFeedback");
let revealTimer=0, attempt=0, lastSolved="", encryptedPhoto;
const reduceMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function setFeedback(message){feedback.textContent=message;feedback.hidden=!message}
async function getEncryptedPhoto(){
  if(!encryptedPhoto)encryptedPhoto=fetch("reveal-v2.bin").then(r=>{
    if(!r.ok)throw Error("Could not fetch reveal");
    return r.arrayBuffer();
  }).then(b=>{
    const bytes=new Uint8Array(b);
    if(bytes.length<=44)throw Error("Invalid reveal file");
    return bytes;
  }).catch(e=>{encryptedPhoto=undefined;throw e});
  return encryptedPhoto;
}
async function openPhoto(guess,bytes){
  const keyMaterial=await crypto.subtle.importKey("raw",new TextEncoder().encode(guess),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt:bytes.slice(0,16),iterations:240000,hash:"SHA-256"},keyMaterial,{name:"AES-GCM",length:256},false,["decrypt"]);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(16,28)},key,bytes.slice(28));
}
function celebrate(){
  if(reduceMotion())return;
  for(let i=0;i<34;i++){
    const angle=(i/34)*Math.PI*2;
    const radius=110+(i*83)%270, e=document.createElement("i");
    e.className="sparkle";e.setAttribute("aria-hidden","true");
    e.style.setProperty("--x",Math.cos(angle)*radius+"px");
    e.style.setProperty("--y",Math.sin(angle)*radius+"px");
    e.style.setProperty("--rotate",i*39+"deg");
    e.style.setProperty("--spark-color",["#f6cc86","#f7aecf","#f7e3e9"][i%3]);
    e.style.setProperty("--spark-delay",(i%6)*22+"ms");
    revealDialog.append(e);e.addEventListener("animationend",()=>e.remove(),{once:true});
  }
}
function queueReveal(){
  clearTimeout(revealTimer);
  const id=++attempt, guess=boardKey();
  if(guess.length!==stableKeys.length){lastSolved="";setFeedback("");return;}
  if(guess===lastSolved)return;
  setFeedback("");
  revealTimer=setTimeout(async()=>{
    let bytes;
    try{bytes=await getEncryptedPhoto();}
    catch{if(id===attempt)setFeedback("לא הצלחנו לטעון. נסו לרענן את הדף.");return;}
    let photo;
    try{photo=await openPhoto(guess,bytes);}
    catch{if(id===attempt)setFeedback("לא כל האותיות נכונות עדיין.");return;}
    if(id!==attempt)return;
    const url=URL.createObjectURL(new Blob([photo],{type:"image/webp"}));
    revealPhoto.src=url;
    try{await revealPhoto.decode();}
    catch{URL.revokeObjectURL(url);if(id===attempt)setFeedback("לא הצלחנו להציג את התמונה. נסו לרענן.");return;}
    if(id!==attempt){URL.revokeObjectURL(url);return;}
    lastSolved=guess;
    if(!reduceMotion()){
      for(const [k,tile] of buttons){tile.style.setProperty("--tile-delay",((k%19)+(Math.floor(k/19))*2)*9+"ms");tile.classList.add("finish-tile");}
      await new Promise(r=>setTimeout(r,620));
      for(const tile of buttons.values())tile.classList.remove("finish-tile");
    }
    if(id!==attempt){URL.revokeObjectURL(url);return;}
    revealDialog.showModal();celebrate();
    try{document.activeElement.blur();$("revealClose").focus({preventScroll:true});}catch{}
  },220);
}
$("revealClose").onclick=()=>revealDialog.close();
revealDialog.addEventListener("close",()=>{
  URL.revokeObjectURL(revealPhoto.src);revealPhoto.removeAttribute("src");
  revealDialog.querySelectorAll(".sparkle").forEach(e=>e.remove());
});
choose(chosen);
queueReveal();

