"use strict";
const clues=[
[1,"a",0,18,9,"הסדרה שלנו"],[4,"a",2,17,4,"הצד שלך במיטה"],[6,"a",2,11,11,"השותף של אנטולי בקצבייה"],[9,"a",4,18,19,"שיר שאנחנו אוהבים"],[10,"a",6,16,5,"עבורי את"],[12,"a",7,11,4,"אני לא יודע להכין"],[13,"a",8,5,4,"איפה היה הדייט הראשון שלנו?"],[15,"a",9,15,9,"רוטב לפסטה"],[17,"a",11,14,8,"חוויה ראשונה"],
[2,"d",0,12,2,"השם האהוב עלייך"],[3,"d",0,10,12,"התאריך הרשמי"],[5,"d",2,16,3,"השם של אבא שלך"],[7,"d",2,5,10,"איפה הצעתי לך לצאת בפעם הראשונה?"],[8,"d",2,2,4,"זו הופעה ____"],[9,"d",4,18,4,"האדם הראשון שהכרת מהמשפחה שלי"],[11,"d",6,14,6,"ב־24"],[14,"d",8,3,3,"משבעת המינים"],[16,"d",9,8,3,"הייתי מביא לך"]
].map(([n,d,r,c,len,label])=>({n,d,label,keys:Array.from({length:len},(_,i)=>d==="a"?r*19+c-i:(r+i)*19+c)}));
const $=id=>document.getElementById(id), grid=$("grid"), word=$("word"), list=$("clueList"), storageKey="our-crossword-layout-v1";
const cells=new Map, nums=new Map, buttons=new Map;
for(const q of clues){nums.set(q.keys[0],q.n); for(const k of q.keys){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)}}
let letters={}, canSave=true;
try{const saved=JSON.parse(localStorage.getItem(storageKey)||"{}")||{};for(const k of cells.keys())if(typeof saved[k]==="string" && /^[א-תa-zA-Z0-9]$/.test(saved[k]))letters[k]=saved[k]}catch{}
let chosen=clues[0], active=0;
const nameOf=d=>d==="a"?"מאוזן":"מאונך";
const clean=s=>Array.from(s.normalize("NFKC").replace(/[^א-תA-Za-z0-9]/g,""));
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(letters))}catch{canSave=false;$("storageInfo").textContent="ההתקדמות לא תישמר לאחר סגירת הדף."}}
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
for(let k=0;k<12*19;k++){
if(!cells.has(k)){const el=document.createElement("div");el.className="void";el.setAttribute("aria-hidden","true");grid.append(el);continue}
const el=document.createElement("button");el.type="button";el.className="square";
if(nums.has(k)){const n=document.createElement("small");n.textContent=nums.get(k);n.setAttribute("aria-hidden","true");el.append(n)}
el.append(document.createElement("span"));el.onclick=()=>{const qs=cells.get(k);let q=qs.includes(chosen)?chosen:qs.find(x=>x.d===chosen.d)||qs[0];if(q===chosen&&chosen.keys[active]===k&&qs.length>1)q=qs.find(x=>x!==chosen);choose(q,q.keys.indexOf(k),true)};buttons.set(k,el);grid.append(el);
}
$("across").onclick=()=>choose(clues.find(q=>q.d==="a"));
$("down").onclick=()=>choose(clues.find(q=>q.d==="d"));
$("prev").onclick=()=>move(-1,true);$("next").onclick=()=>move(1,true);
$("reset").onclick=()=>{if(confirm("לנקות את כל האותיות שמילאתם?")){letters={};persist();choose(clues[0]);}};
choose(chosen);
