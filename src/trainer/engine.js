import LEGENDS from '../../reference/bazecor/languages.json';
import markup from './markup.json';
import { sanitizePrefs, sanitizeStats, layoutSignature } from './persistence.mjs';
import { validateExport } from '../core/domain/layout.mjs';
import { HISTORY_KEY, emptyHistory, sanitizeHistory, logDrillResult, logKeyPress, logMastery } from '../core/domain/history.mjs';
import { PROSE_LINES } from '../prose.js';
import { detectPlatform, chordsFor, chordLabel, editingKeys, heldModifiers, reservedKeyCodes } from './platform.mjs';
import { snippetFileName, syntaxClasses } from './syntax.mjs';
import { guidedSteps } from './guided.mjs';

const PROSE_ITEMS=PROSE_LINES.map((text,i)=>({id:'prose:'+i,text}));

const sessionLayoutPrefs=new Map();

// The established hardware trainer is isolated behind a React lifecycle adapter.
// Root-scoped events preserve native Tab navigation; disposal cancels every timer.
export function mountTrainer(root, exportData, initialMode='keys', preview=false, live=false, basics=false) {
validateExport(exportData);
root.innerHTML=markup;
const platform=detectPlatform(navigator);
const EDIT=editingKeys(platform);
const element=id=>root.querySelector('[data-trainer-id="'+id+'"]');
const abort=new AbortController();
const timers=new Set();
const listen=(target,event,handler)=>target.addEventListener(event,handler,{signal:abort.signal});
const setTimeout=(fn,ms)=>{const id=window.setTimeout(()=>{timers.delete(id);if(!abort.signal.aborted){fn();}},ms);timers.add(id);return id;};
let advancing=false, transitionTimer=null, ownsCapture=false;
const cancelTransition=()=>{if(transitionTimer!==null){window.clearTimeout(transitionTimer);timers.delete(transitionTimer);transitionTimer=null;}advancing=false;};
const advance=(ms)=>{advancing=true;renderStats(mode);transitionTimer=setTimeout(()=>{transitionTimer=null;next();},ms);};
const releaseCapture=()=>{
  if(ownsCapture){navigator.keyboard?.unlock?.();} ownsCapture=false;
  if(document.fullscreenElement===root){document.exitFullscreen?.().catch(()=>{});}
};


/* ---------- HID table: [hid, label, e.code alternatives] ---------- */
const HID_ROWS = [];
'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c,i)=>HID_ROWS.push([4+i,c,['Key'+c.toUpperCase()]]));
'1234567890'.split('').forEach((c,i)=>HID_ROWS.push([30+i,c,['Digit'+c]]));
HID_ROWS.push(
 [40,'Enter',['Enter']],[41,'Esc',['Escape']],[42,'Bksp',['Backspace']],[43,'Tab',['Tab']],[44,'Space',['Space']],
 [45,'-',['Minus']],[46,'=',['Equal']],[47,'[',['BracketLeft']],[48,']',['BracketRight']],[49,'\\',['Backslash']],[50,'#',['Backslash']],
 [51,';',['Semicolon']],[52,"'",['Quote']],[53,'`',['Backquote','IntlBackslash']],[54,',',['Comma']],[55,'.',['Period']],[56,'/',['Slash']],[57,'Caps',['CapsLock']],
 [70,'PrtSc',['PrintScreen','F13']],[71,'ScrLk',['ScrollLock','F14']],[72,'Pause',['Pause','F15']],[73,'Ins',['Insert']],[74,'Home',['Home']],[75,'PgUp',['PageUp']],
 [76,'Del',['Delete']],[77,'End',['End']],[78,'PgDn',['PageDown']],[79,'→',['ArrowRight']],[80,'←',['ArrowLeft']],[81,'↓',['ArrowDown']],[82,'↑',['ArrowUp']],
 [83,'NumLk',['NumLock']],[84,'KP ÷',['NumpadDivide']],[85,'KP ×',['NumpadMultiply']],[86,'KP −',['NumpadSubtract']],[87,'KP +',['NumpadAdd']],[88,'KP ⏎',['NumpadEnter']],
 [98,'KP 0',['Numpad0']],[99,'KP .',['NumpadDecimal']],[100,'<>',['IntlBackslash','Backquote']],[101,'Menu',['ContextMenu']],
 [224,'Ctrl',['ControlLeft']],[225,'Shift',['ShiftLeft']],[226,'Alt',['AltLeft']],[227,'Cmd',['MetaLeft']],[228,'Ctrl',['ControlRight']],[229,'Shift',['ShiftRight']],[230,'Alt',['AltRight']],[231,'Cmd',['MetaRight']]
);
for(let i=0;i<12;i++){HID_ROWS.push([58+i,'F'+(i+1),['F'+(i+1)]]);}
for(let i=0;i<12;i++){HID_ROWS.push([104+i,'F'+(i+13),['F'+(i+13)]]);}
for(let i=1;i<=9;i++){HID_ROWS.push([88+i,'KP '+i,['Numpad'+i]]);}
const HID=new Map(HID_ROWS.map(([h,l,c])=>[h,{hid:h,label:l,codes:c}]));
const MOD_HIDS={ctrl:[224,228],shift:[225,229],alt:[226,230],meta:[227,231]};
/* Per-language cap legends from Bazecor (HID code -> glyph); 'us' is the HID table itself. */

function legendGlyph(lang,hid){
  const raw=LEGENDS[lang]?.[hid]; if(raw===undefined){return undefined;}
  return raw.length===1&&/\p{L}/u.test(raw)?raw.toLowerCase():raw;
}
function defaultLegend(){
  const tag=navigator.language||''; const short=tag.split('-')[0].toLowerCase();
  const ids=Object.keys(LEGENDS);
  return ids.find(id=>id.toLowerCase()===tag.toLowerCase())??ids.find(id=>id.startsWith(short+'-'))??'us';
}
function glyphFor(info){
  const learned=prefs.learned??{};
  for(const code of info.codes){ if(learned[code]){return learned[code];} }
  const fromLegend=prefs.os==='us'?undefined:legendGlyph(prefs.os,info.hid);
  return fromLegend??info.label;
}
function learnGlyph(e){
  if(e.key.length!==1||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.key===' '){return;}
  if(!HID_ROWS.some(([,,codes])=>codes.includes(e.code))){return;}
  prefs.learned??={};
  if(prefs.learned[e.code]===e.key){return;}
  prefs.learned[e.code]=e.key; savePrefs();
}
const CONSUMER={18552:'Camera',18834:'Calc',19682:'Mute',22709:'Next',22710:'Prev',22711:'Stop',22712:'Eject',22713:'Shuffle',22733:'Play',23663:'Bright+',23664:'Bright−',23785:'Vol+',23786:'Vol−'};
const SPECIAL={
  17152:'LED next',17153:'LED prev',17154:'LED on/off',
  20481:'M ↑',20482:'M ↓',20484:'M ←',20488:'M →',20497:'Wheel ↑',20498:'Wheel ↓',20500:'Wheel ←',20504:'Wheel →',
  20545:'M btn L',20546:'M btn R',20548:'M btn M',20552:'M back',20560:'M fwd',20517:'Warp NW',20518:'Warp SW',20521:'Warp NE',20522:'Warp SE',20576:'Warp end',
  20865:'Shut down',20866:'Sleep',53291:'Cycle',53292:'Syster',53591:'SCadet on',53592:'SCadet off',
  54108:'Battery',54109:'BT pair',54111:'Energy',54112:'Lens key',54113:'Lens tap',54114:'Lens hold',
};
const DUAL_MOD_BASES=[[49169,'ctrl'],[49425,'shift'],[49681,'alt'],[49937,'meta'],[50705,'altgr']];
const OSM_NAMES=['Ctrl','Shift','Alt','Cmd','RCtrl','RShift','RAlt','RCmd'];
const MOD_GLYPH={ctrl:'⌃',alt:'⌥',shift:'⇧',meta:'⌘'};
const MOD_ORDER=['ctrl','alt','shift','meta'];

function noMods(){return {ctrl:false,alt:false,shift:false,meta:false};}
function modsFromFlags(raw){return {ctrl:!!(raw&256),alt:!!(raw&512)||!!(raw&1024),shift:!!(raw&2048),meta:!!(raw&4096)};}
function modsFromEvent(e){return {ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,meta:e.metaKey};}
function modString(m){return MOD_ORDER.filter(k=>m[k]).map(k=>MOD_GLYPH[k]).join('');}

function decodeKey(raw){
  if(raw===65535){return {kind:'transparent'};}
  if(raw===0){return {kind:'none'};}
  if(raw<8192){
    const hid=raw&255; const info=HID.get(hid);
    if(!info){return {kind:'unknown',raw};}
    return {kind:'key',hid,mods:modsFromFlags(raw),info};
  }
  if(raw>=17408&&raw<=17417){return {kind:'layerLock',layer:raw-17408};}
  if(raw>=17450&&raw<=17459){return {kind:'layerShift',layer:raw-17450};}
  if(raw>=17492&&raw<=17501){return {kind:'layerMove',layer:raw-17492};}
  if(raw in CONSUMER){return {kind:'consumer',label:CONSUMER[raw]};}
  if(raw in SPECIAL){return {kind:'special',label:SPECIAL[raw]};}
  if(raw>=49153&&raw<=49160){return {kind:'osm',mod:raw-49153};}
  if(raw>=49161&&raw<=49168){return {kind:'osl',layer:raw-49161};}
  const dual=DUAL_MOD_BASES.find(([base])=>raw>=base&&raw<base+256);
  if(dual){const hid=raw-dual[0];return {kind:'dualMod',mod:dual[1],hid,info:HID.get(hid)};}
  if(raw>=51218&&raw<=53265){const r=raw-51218;return {kind:'dualLayer',layer:r>>8,hid:r&255,info:HID.get(r&255)};}
  if(raw>=53267&&raw<=53282){return {kind:'special',label:'TD '+(raw-53267)};}
  if(raw>=53283&&raw<=53290){return {kind:'special',label:'Lead '+(raw-53283)};}
  if(raw>=53549&&raw<=53590){return {kind:'special',label:'Steno'};}
  if(raw>=53852&&raw<53980){return {kind:'macro',index:raw-53852};}
  if(raw>=53980&&raw<54108){return {kind:'super',index:raw-53980};}
  return {kind:'unknown',raw};
}

function parseLayout(json){
  validateExport(json);
  const backup=cmd=>json.backup?.find(b=>b.command===cmd)?.data;
  const raw=backup('keymap.custom'); if(!raw){throw new Error('keymap.custom not found in this file');}
  const nums=raw.trim().split(/\s+/).map(Number);
  const kb=json.neuron?.device?.keyboard; if(!kb){throw new Error('neuron.device.keyboard not found');}
  const perLayer=kb.rows*kb.columns;
  const names=(json.neuron.layers??[]).map(l=>l.name);
  const layers=[];
  for(let L=0;L*perLayer<nums.length;L++){
    const keys=nums.slice(L*perLayer,(L+1)*perLayer).map(decodeKey);
    layers.push({name:names[L]??('L'+(L+1)),keys,used:keys.some(k=>k.kind!=='transparent'&&k.kind!=='none')});
  }
  const sk=[];const skRaw=(backup('superkeys.map')??'').trim().split(/\s+/).map(Number);
  let cur=[];
  for(const v of skRaw){ if(v===65535){break;} if(v===0){sk.push(cur);cur=[];continue;} cur.push(v); }
  const superkeys=sk.filter(g=>g.length).map(g=>({tap:g[0]>1?decodeKey(g[0]):null,hold:g[1]>1?decodeKey(g[1]):null}));
  const defaultLayer=Number(backup('settings.defaultLayer')??0)||0;
  const variant=String(json.neuron?.device?.info?.keyboardType??'').toLowerCase()==='ansi'?'ansi':'iso';
  return {name:json.neuron?.name??'keyboard',product:json.neuron?.device?.info?.displayName??'',matrix:kb,layers,superkeys,defaultLayer,perLayer,variant};
}

function effective(layout,L,pos){
  for(let i=L;i>=0;i--){const d=layout.layers[i]?.keys[pos];if(d&&d.kind!=='transparent'){return {def:d,layer:i};}}
  return {def:{kind:'none'},layer:0};
}

function layerAccess(layout){
  const base=layout.defaultLayer; const acc=new Map();
  layout.layers[base].keys.forEach((d,pos)=>{
    let layer=null,how=null;
    if(d.kind==='layerShift'||d.kind==='dualLayer'){layer=d.layer;how='hold';}
    if(d.kind==='osl'){layer=d.layer;how='tap';}
    if(d.kind==='layerLock'||d.kind==='layerMove'){layer=d.layer;how='toggle';}
    if(layer!==null){ if(!acc.has(layer)){acc.set(layer,[]);} acc.get(layer).push({pos,how}); }
  });
  return acc;
}

function outputOf(layout,d){
  if(d.kind==='key'){ if(d.hid>=224&&d.hid<=231){return null;} return {info:d.info,mods:d.mods}; }
  if(d.kind==='dualLayer'||d.kind==='dualMod'){ return d.info?{info:d.info,mods:noMods()}:null; }
  if(d.kind==='super'){ const s=layout.superkeys[d.index]; if(s?.tap?.kind==='key'){return {info:s.tap.info,mods:s.tap.mods};} }
  return null;
}
function sigOf(info,mods){return info.codes[0]+'|'+modString(mods);}

function buildKeyItems(layout){
  const items=new Map(); const acc=layerAccess(layout);
  layout.layers.forEach((layer,L)=>{
    if(!layer.used){return;}
    layer.keys.forEach((d,pos)=>{
      const out=outputOf(layout,d); if(!out){return;}
      const sig=sigOf(out.info,out.mods);
      const route={layer:L,pos,access:L===layout.defaultLayer?[]:(acc.get(L)??[])};
      if(L!==layout.defaultLayer&&route.access.length===0){return;}
      if(!items.has(sig)){items.set(sig,{id:sig,label:modString(out.mods)+out.info.label,info:out.info,mods:out.mods,routes:[]});}
      items.get(sig).routes.push(route);
    });
  });
  return [...items.values()];
}

/* ---------- board ---------- */
function keyLabel(layout,d){
  switch(d.kind){
    case 'key': return {main:modString(d.mods)+glyphFor(d.info)};
    case 'dualLayer': return {main:d.info?glyphFor(d.info):'?',tag:'L'+(d.layer+1)};
    case 'dualMod': return {main:d.info?glyphFor(d.info):'?',tag:MOD_GLYPH[d.mod]??d.mod};
    case 'layerShift': return {main:'L'+(d.layer+1),tag:'hold'};
    case 'osl': return {main:'L'+(d.layer+1),tag:'1shot'};
    case 'layerLock': return {main:'L'+(d.layer+1),tag:'lock'};
    case 'layerMove': return {main:'L'+(d.layer+1),tag:'move'};
    case 'osm': return {main:OSM_NAMES[d.mod]??'OSM',tag:'1shot'};
    case 'consumer': return {main:d.label};
    case 'special': return {main:d.label};
    case 'super': { const s=layout.superkeys[d.index]; const t=s?.tap?.info?glyphFor(s.tap.info):'SK'; return {main:t,tag:'SK'+d.index}; }
    case 'macro': return {main:'M'+d.index};
    case 'unknown': return {main:'?'};
    default: return {main:''};
  }
}

/* Raise thumb cluster is a 2x2 per side: big and mid keys on top, mid and small below, small ones nearest the centre.
   The matrix slot under each cap is fixed by the board's wiring and matches Bazecor's drawing of each model.
   Other boards fall back to a flat bottom row. */
const RAISE_SLOTS=[
  {slot:'left-top-outer',side:'left',row:'upper',pos:67,size:'big'},
  {slot:'left-top-inner',side:'left',row:'upper',pos:68,size:'mid'},
  {slot:'left-bottom-outer',side:'left',row:'lower',pos:69,size:'mid'},
  {slot:'left-bottom-inner',side:'left',row:'lower',pos:70,size:'small'},
  {slot:'right-top-inner',side:'right',row:'upper',pos:74,size:'mid'},
  {slot:'right-top-outer',side:'right',row:'upper',pos:75,size:'big'},
  {slot:'right-bottom-inner',side:'right',row:'lower',pos:72,size:'small'},
  {slot:'right-bottom-outer',side:'right',row:'lower',pos:73,size:'mid'},
];
const RAISE_MODS={left:[64,65,66],right:[76,77,78,79]};
/* Raise 1 wires the lower thumb keys to 70/71 and has no 69; Raise 2 wires them to 69/70 and has no 71. */
const RAISE_THUMB_POS={2:{left:[67,68,69,70],right:[72,73,74,75]},1:{left:[67,68,70,71],right:[72,73,74,75]}};
const RAISE_LOWER_SLOT={2:{'left-bottom-outer':69,'left-bottom-inner':70},1:{'left-bottom-outer':70,'left-bottom-inner':71}};
function raiseGeneration(layout){ return /raise\s*2/i.test(layout.product+' '+layout.name)?2:1; }
function thumbPositions(side){ return RAISE_THUMB_POS[raiseGeneration(layout)][side]; }
function isRaise(layout){ return layout.matrix.rows===5&&layout.matrix.columns===16&&layout.matrix.left.length===5&&layout.matrix.left[4].length===8&&/raise/i.test(layout.product+' '+layout.name); }
function sameOnAllLayers(layout,a,b){ return layout.layers.every(l=>JSON.stringify(l.keys[a])===JSON.stringify(l.keys[b])); }
function slotPos(s){ return RAISE_LOWER_SLOT[raiseGeneration(layout)][s.slot]??s.pos; }
function assignedThumbPos(){ return new Set(RAISE_SLOTS.map(slotPos)); }
function posAliases(layout,pos){
  if(!isRaise(layout)){return [pos];}
  const all=[...thumbPositions('left'),...thumbPositions('right')]; if(!all.includes(pos)){return [pos];}
  const assigned=assignedThumbPos();
  const base=layout.layers[layout.defaultLayer].keys;
  const twins=all.filter(p=>p!==pos&&JSON.stringify(base[p])===JSON.stringify(base[pos]));
  if(assigned.has(pos)){return [pos,...twins.filter(p=>!assigned.has(p))];}
  const owner=twins.find(p=>assigned.has(p)); return owner!==undefined?[owner,pos]:[pos];
}

// While practicing, the thumb row has to stay on screen with the prompt: shrink keys rather than push it below the fold.
function fitHeightUnit(wrap,deck,heightUnits){
  if(preview||!heightUnits){return Infinity;}
  const top=wrap.getBoundingClientRect().top+window.scrollY;
  const room=window.innerHeight-top-parseFloat(deck.paddingTop)-parseFloat(deck.paddingBottom)-12;
  return Math.max(MIN_FIT_UNIT,Math.floor(room/heightUnits));
}
function renderBoard(layout,L,marks){
  const board=element('board'); board.innerHTML='';
  const unused=pos=>layout.layers.every(l=>{const k=l.keys[pos];return k.kind==='none'||k.kind==='transparent';});
  const makeKey=(pos,extra,slot)=>{
    const {def,layer}=effective(layout,L,pos);
    const lab=keyLabel(layout,def);
    const el=document.createElement('div'); el.className='key '+(extra??''); el.dataset.pos=pos;
    if(slot){el.dataset.slot=slot;}
    if(def.kind==='none'){el.classList.add('ghost');}
    if(lab.main.length>4){el.classList.add('long');}
    el.textContent=lab.main;
    if(L!==layout.defaultLayer&&layer===L){ const b=keyLabel(layout,effective(layout,layout.defaultLayer,pos).def); if(b.main&&b.main!==lab.main){const s=document.createElement('span');s.className='sub';s.textContent=b.main;el.appendChild(s);} }
    if(lab.tag){const t=document.createElement('span');t.className='tag';t.textContent=lab.tag;el.appendChild(t);}
    const m=posAliases(layout,pos).map(p=>marks.get(p)).find(Boolean); if(m){el.classList.add(m);}
    return el;
  };
  const rightSide=new Set(layout.matrix.right.flat());
  const model=bazecorModel(layout);
  const widthUnits=isRaise(layout)?15+RAISE_SPLIT:(model?bazecorExtent(model).w/BAZECOR_UNIT:15);
  const deck=getComputedStyle(board.parentElement);
  const room=board.parentElement.clientWidth-parseFloat(deck.paddingLeft)-parseFloat(deck.paddingRight);
  const heightUnits=isRaise(layout)?6:(model?(bazecorExtent(model).h+10)/BAZECOR_UNIT:0);
  const unit=Math.max(20,Math.min(UNIT,Math.floor(room/widthUnits),fitHeightUnit(board.parentElement,deck,heightUnits)));
  const place=(el,[x,y,w=1,h=1,shape],side)=>{
    const gap=side==='right'?RAISE_SPLIT:0;
    el.classList.add('geo'); if(shape){el.classList.add(shape);}
    el.style.left=`${(x+gap)*unit}px`; el.style.top=`${y*unit}px`; el.style.width=`${w*unit-6}px`; el.style.height=`${h*unit-6}px`;
    return el;
  };
  board.classList.toggle('geo',isRaise(layout)||!!model);
  board.classList.toggle('compact',unit<50);
  if(!isRaise(layout)&&model){
    const geom=BAZECOR_GEOM[model]; const scale=unit/BAZECOR_UNIT; const ext=bazecorExtent(model);
    board.style.width=`${ext.w*scale}px`; board.style.height=`${(ext.h+10)*scale}px`;
    geom.keys.forEach(k=>{
      if(unused(k.i)){return;}
      const el=makeKey(k.i); el.classList.add('geo'); if(k.t){el.classList.add('shaped');}
      el.style.left=`${k.x*scale}px`; el.style.top=`${k.y*scale}px`; el.style.width=`${k.w*scale-4}px`; el.style.height=`${k.h*scale-4}px`;
      board.appendChild(el);
    });
  } else if(isRaise(layout)){
    board.style.width=`${(15+RAISE_SPLIT)*unit}px`; board.style.height=`${6*unit}px`;
    Object.entries(raiseGeom(activeVariant())).forEach(([pos,geom])=>{
      const p=Number(pos); if(unused(p)){return;}
      board.appendChild(place(makeKey(p),geom,rightSide.has(p)?'right':'left'));
    });
    RAISE_SLOTS.forEach(s=>board.appendChild(place(makeKey(slotPos(s),'',s.slot),RAISE_SLOT_GEOM[s.slot],s.side)));
    const assigned=assignedThumbPos();
    for(const side of ['left','right']){
      const spare=side==='left'?[7.1,5,0.75]:[9.9,5,0.75];
      thumbPositions(side).filter(p=>!assigned.has(p)&&!unused(p)&&posAliases(layout,p)[0]===p).forEach(p=>board.appendChild(place(makeKey(p),spare,side)));
    }
  } else {
    board.style.width=''; board.style.height='';
    for(const side of ['left','right']){
      const half=document.createElement('div'); half.className='half '+side;
      layout.matrix[side].forEach(row=>{
        const rowEl=document.createElement('div'); rowEl.className='row';
        row.forEach(pos=>{ if(!unused(pos)){rowEl.appendChild(makeKey(pos));} });
        half.appendChild(rowEl);
      });
      board.appendChild(half);
    }
  }
  root.querySelectorAll('[data-trainer-id="layerlist"] button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.layer)===L)));
}

/* Raise geometry in key units (x, y, width, height), measured off Dygma's 1:1 printable (53.2pt pitch).
   Right-half x is global on a 15u row; the split gap is added at render. ISO and ANSI differ only in
   left Shift, the ISO <> key, the Enter shape and the backslash position. */
const UNIT=58, MIN_FIT_UNIT=38, RAISE_SPLIT=0.75;

/* Bazecor's own drawings (SVG px, 77.5 px per key unit) for the boards we have no printable for. */
const BAZECOR_GEOM={};
const BAZECOR_UNIT=77.5;
function bazecorModel(layout){
  const name=(layout.product+' '+layout.name).toLowerCase();
  if(/raise\s*2/.test(name)){return null;}
  if(/raise/.test(name)){return activeVariant()==='ansi'?'raise-ansi':'raise-iso';}
  if(/defy/.test(name)){return /wired/.test(name)?'defy-wired':'defy-wireless';}
  if(/sonsei/.test(name)){return 'sonsei-wireless';}
  return null;
}
function bazecorExtent(model){
  const keys=BAZECOR_GEOM[model]?.keys??[];
  return {w:Math.max(...keys.map(k=>k.x+k.w)),h:Math.max(...keys.map(k=>k.y+k.h))};
}
const RAISE_GEOM_COMMON={
  0:[0,0],1:[1,0],2:[2,0],3:[3,0],4:[4,0],5:[5,0],6:[6,0],
  16:[0,1,1.5],17:[1.5,1],18:[2.5,1],19:[3.5,1],20:[4.5,1],21:[5.5,1],22:[6.5,1],
  32:[0,2,1.75],33:[1.75,2],34:[2.75,2],35:[3.75,2],36:[4.75,2],37:[5.75,2],38:[6.75,2],
  50:[2.25,3],51:[3.25,3],52:[4.25,3],53:[5.25,3],54:[6.25,3],
  64:[0,4,1.25],65:[1.25,4,1.25],66:[2.5,4,1.25],
  9:[7,0],10:[8,0],11:[9,0],12:[10,0],13:[11,0],14:[12,0],15:[13,0,2],
  24:[6.5,1],25:[7.5,1],26:[8.5,1],27:[9.5,1],28:[10.5,1],29:[11.5,1],30:[12.5,1],
  41:[6.75,2],42:[7.75,2],43:[8.75,2],44:[9.75,2],45:[10.75,2],46:[11.75,2],
  57:[6.25,3],58:[7.25,3],59:[8.25,3],60:[9.25,3],61:[10.25,3],62:[11.25,3],63:[12.25,3,2.75],
  76:[10,4,1.25],77:[11.25,4,1.25],78:[12.5,4,1.25],79:[13.75,4,1.25],
};
const RAISE_GEOM_VARIANT={
  iso:{48:[0,3,1.25],49:[1.25,3],31:[13.5,1,1.5,2,'iso-enter'],47:[12.75,2]},
  ansi:{48:[0,3,2.25],49:[7.25,3],31:[13.5,1,1.5],47:[12.75,2,2.25]},
};
function raiseGeom(variant){ return {...RAISE_GEOM_COMMON,...RAISE_GEOM_VARIANT[variant]??RAISE_GEOM_VARIANT.iso}; }
const RAISE_SLOT_GEOM={
  'left-top-outer':[3.75,4,1.75],'left-top-inner':[5.5,4,1.5],'left-bottom-outer':[4.125,5,1.75],'left-bottom-inner':[5.9,5,1.1],
  'right-top-inner':[7,4,1.25],'right-top-outer':[8.25,4,1.75],'right-bottom-inner':[7,5,1.1],'right-bottom-outer':[8.1,5,1.75],
};

function marksForRoute(layout,route,mods){
  const marks=new Map();
  marks.set(route.pos,'target');
  route.access.forEach(a=>marks.set(a.pos,'hold'));
  if(mods){
    MOD_ORDER.filter(k=>mods[k]).forEach(k=>{
      layout.layers[layout.defaultLayer].keys.forEach((d,pos)=>{ if(d.kind==='key'&&MOD_HIDS[k].includes(d.hid)&&!marks.has(pos)){marks.set(pos,'mod');} });
    });
  }
  return marks;
}

function routeFor(items,info,mods){
  const sig=sigOf(info,mods); const it=items.find(i=>i.id===sig);
  if(it){return pickRoute(it);}
  const plain=items.find(i=>i.id===sigOf(info,noMods()));
  return plain?pickRoute(plain):null;
}
function pickRoute(item){ const base=item.routes.find(r=>r.access.length===0); return base??item.routes[0]; }

/* ---------- stats (leitner) ---------- */
const STORE='raise.stats.v1';
let stats=readStats();
function readStats(){try{return sanitizeStats(JSON.parse(localStorage.getItem(STORE)||'{}'));}catch{return {};}}
function saveStats(){try{localStorage.setItem(STORE,JSON.stringify(stats));}catch{storageWarning();}}
function stat(mode,id){ stats[mode]??={}; return stats[mode][id]??={box:0,seen:0,err:0,lat:0}; }
function record(mode,id,ok,ms){
  const s=stat(mode,id); s.seen++;
  if(ok){ s.lat=s.lat?s.lat*0.7+ms*0.3:ms; if(ms<1200){s.box=Math.min(4,s.box+1);} }
  else { s.err++; s.box=0; }
  saveStats();
}

/* ---------- practice history (weekly) ---------- */
let history=readHistory();
function readHistory(){try{return sanitizeHistory(JSON.parse(localStorage.getItem(HISTORY_KEY)||'null'));}catch{return emptyHistory();}}
function saveHistory(){try{localStorage.setItem(HISTORY_KEY,JSON.stringify(history));}catch{storageWarning();}}
function logResult(mode,ms,errors){
  const drill=mode==='nav'?'navigate':mode;
  logDrillResult(history,drill,{ms,errors,at:new Date()});
  saveHistory();
}
function masteryCounts(){
  const counts={new:0,learning:0,mastered:0};
  for(const item of keyItems){
    const s=stats.keys?.[item.id];
    if(!s?.seen){counts.new++;} else if(s.box>=3){counts.mastered++;} else {counts.learning++;}
  }
  return counts;
}
function logKeysPress(item,route,ok){
  const at=new Date();
  logKeyPress(history,{key:modString(item.mods)+glyphFor(item.info),layer:'L'+(route.layer+1),ok,at});
  logMastery(history,masteryCounts(),at);
  saveHistory();
}
function weighted(mode,list,baseWeight){
  const w=list.map(it=>{const s=stat(mode,it.id);const box=[8,5,3,1.5,1][s.box];const errRate=s.seen?s.err/s.seen:0;return box*(1+errRate*2)*(baseWeight?baseWeight(it):1);});
  let r=Math.random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<list.length;i++){ r-=w[i]; if(r<=0){return list[i];} }
  return list[list.length-1];
}

/* ---------- session ---------- */
const session={done:0,errors:0,lats:[],keys:0,optimal:0};
function renderStats(mode){
  const el=element('stats');
  const acc=session.done+session.errors?Math.round(100*session.done/(session.done+session.errors)):100;
  const med=session.lats.length?Math.round([...session.lats].sort((a,b)=>a-b)[Math.floor(session.lats.length/2)]):0;
  const seconds=med/1000;
  const medText=seconds<10?seconds.toFixed(1):String(Math.round(seconds));
  const cells=[['done',session.done,''],['accuracy',acc,'%'],['median time',medText,'s']];
  if(mode==='nav'){cells.push(['efficiency',session.keys?Math.round(100*session.optimal/session.keys):100,'%']);}
  const modeStats=stats[mode]??{}; const known=Object.values(modeStats).filter(s=>s.box>=3).length;
  cells.push(['mastered',known,'/'+poolSize(mode),'3 in a row, each under 1.2 s']);
  const note=text=>text?`<div class="note">${text}</div>`:'';
  el.innerHTML=cells.map(([k,v,u,n])=>`<div class="stat"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div>${note(n)}</div>`).join('');
}

/* ---------- corpora ---------- */
const LANGS=[['ts','TypeScript'],['bash','Shell'],['sql','SQL'],['yaml','YAML'],['json','JSON'],['css','CSS'],['md','Markdown'],['py','Python'],['go','Go'],['rs','Rust'],['php','PHP']];
const CODE_ITEMS=[]; const NAV_ITEMS=[];
function addLines(lang,lines){ lines.forEach((text,i)=>CODE_ITEMS.push({id:lang+':'+i,lang,text})); }
function addNav(lang,text){ NAV_ITEMS.push({id:lang+':'+NAV_ITEMS.filter(item=>item.lang===lang).length,lang,text}); }

addLines('ts',[
"const total = items.reduce((sum, item) => sum + item.price, 0);",
"export async function loadUser(id: string): Promise<User | null> {",
"if (!response.ok) throw new Error(`HTTP ${response.status}`);",
"const { data, error } = await db.from('users').select('*').eq('id', id);",
"type Handler<T> = (event: T, ctx: Context) => Promise<void>;",
"return entries.filter(([key, value]) => value !== undefined && !key.startsWith('_'));",
"const ratio = Math.round((done / total) * 100) / 100;",
"for (const [index, row] of rows.entries()) { if (row.id === target) return index; }",
"export const schema = z.object({ id: z.string().uuid(), tags: z.array(z.string()).default([]) });",
"const [state, setState] = useState<Record<string, number>>({});",
"expect(result).toEqual({ ok: true, items: [{ id: 1 }, { id: 2 }] });",
"const byId = new Map(users.map((user) => [user.id, user] as const));",
"if (typeof value !== 'string' || !/^[a-z0-9_-]{3,32}$/i.test(value)) return null;",
"export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };",
"const sorted = [...rows].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));",
"const url = new URL(`/v1/charts/${encodeURIComponent(id)}`, baseUrl); url.searchParams.set('include', 'data');",
"await Promise.allSettled(ids.map((id) => fetch(`${api}/items/${id}`).then((r) => r.json())));",
"export const handler: Handler<Event> = async (event, { signal }) => { if (signal.aborted) return; };",
"label.textContent = `${count} item${count === 1 ? '' : 's'} · ${(bytes / 1024).toFixed(1)} KB`;",
"const { stdout } = await execa('gh', ['pr', 'list', '--json', 'number,title', '--limit', '50']);",
"declare const brand: unique symbol; type UserId = string & { readonly [brand]: 'UserId' };",
"const [first = 'none', ...rest] = line.split(/\\s+/).filter(Boolean);",
"router.post('/webhooks/:provider', verifySignature({ secret: env.WEBHOOK_SECRET }), handleWebhook);",
"const nextTick = () => new Promise<void>((resolve) => queueMicrotask(resolve));",
"assert.deepStrictEqual(parse('a=1&b[]=2&b[]=3'), { a: '1', b: ['2', '3'] });",
"const percent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));",
"export default defineConfig({ plugins: [react()], resolve: { alias: { '@': '/src' } } });",
"if (!(error instanceof HttpError) || error.status >= 500) { throw error; }",
"let x = 0; while (x < 10) { x += 2; } // x === 10",
"export function clamp(value: number, min = 0, max = 1) {\n  return Math.min(max, Math.max(min, value));\n}",
"for (const row of rows) {\n  if (!row.id) continue;\n  byId.set(row.id, row);\n}",
"try {\n  await save(draft);\n} catch (error) {\n  console.error('save failed', error);\n}",
]);
addLines('bash',[
"git rebase -i HEAD~3 && git push --force-with-lease",
"pnpm --filter @acme/date-utils exec vitest run src/format.spec.ts",
"grep -rn \"TODO\" src/ | awk -F: '{print $1}' | sort -u",
"docker compose up -d --build && docker logs -f api",
"curl -s 'https://api.example.com/v1/items?limit=20' | jq '.[] | .name'",
"ssh -i ~/.ssh/id_ed25519 deploy@10.0.0.12 'systemctl restart api'",
"kubectl get pods -n prod | grep -v Running | awk '{print $1}' | xargs kubectl delete pod -n prod",
"git log --oneline --since='2 weeks ago' --author=\"$(git config user.name)\" | wc -l",
"find . -name '*.log' -mtime +7 -not -path './node_modules/*' -delete",
"tar -czf backup-$(date +%F).tar.gz --exclude='*.tmp' ./data",
"psql \"$DATABASE_URL\" -c \"SELECT id, email FROM users WHERE created_at > now() - interval '1 day';\"",
"lsof -iTCP:3000 -sTCP:LISTEN -n -P | awk 'NR>1 {print $2}' | xargs -r kill -9",
"npx tsc --noEmit -p tsconfig.json 2>&1 | grep -E 'error TS[0-9]+' | head -20",
"export DATABASE_URL='postgres://app:s3cr3t@localhost:5432/app?sslmode=disable'",
"for f in *.png; do magick \"$f\" -resize 50% \"thumbs/${f%.png}@0.5x.png\"; done",
"rsync -avz --delete -e 'ssh -p 2222' ./dist/ deploy@host:/var/www/app/",
"[[ -z \"${CI:-}\" ]] && exec \"$SHELL\" -l || echo 'running in CI'",
"gh pr create --base main --title 'fix: tick offset' --body-file .github/PR.md",
"history | awk '{print $2}' | sort | uniq -c | sort -rn | head -10",
"sed -n '120,140p' src/index.ts | cat -A | less",
"set -euo pipefail\ncd \"$(dirname \"$0\")/..\"\npnpm install --frozen-lockfile",
"if [ -f .env ]; then\n  source .env\nfi",
"for f in src/*.ts; do\n  echo \"$f\"\ndone",
]);
addLines('sql',[
"ALTER TABLE charts ADD COLUMN archived_at timestamptz NULL DEFAULT NULL;",
"WITH ranked AS (SELECT *, row_number() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn FROM charts)",
"SELECT u.email, COUNT(*) FILTER (WHERE c.deleted_at IS NULL) AS live FROM users u JOIN charts c ON c.user_id = u.id GROUP BY 1;",
"INSERT INTO events (id, kind, payload) VALUES (gen_random_uuid(), 'chart.created', '{\"id\": 42}'::jsonb) ON CONFLICT DO NOTHING;",
"UPDATE users SET plan = 'team', updated_at = now() WHERE id = ANY($1::uuid[]) RETURNING id;",
"CREATE INDEX CONCURRENTLY idx_charts_user_created ON charts (user_id, created_at DESC) WHERE deleted_at IS NULL;",
"SELECT date_trunc('week', created_at) AS wk, count(*) FROM charts GROUP BY wk ORDER BY wk DESC LIMIT 12;",
"DELETE FROM sessions WHERE expires_at < now() - interval '30 days';",
"SELECT coalesce(json_agg(t ORDER BY t.rank), '[]'::json) FROM (SELECT * FROM results WHERE run_id = $1) t;",
"EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM charts WHERE user_id = 'a1b2' AND created_at > '2026-01-01';",
"SELECT plan, count(*) AS users\nFROM accounts\nWHERE deleted_at IS NULL\nGROUP BY plan;",
"CREATE TABLE tags (\n  id serial PRIMARY KEY,\n  name text NOT NULL UNIQUE\n);",
"UPDATE charts\nSET archived_at = now()\nWHERE updated_at < now() - interval '1 year';",
]);
addLines('yaml',[
"    - run: pnpm install --frozen-lockfile",
"  DATABASE_URL: ${{ secrets.DATABASE_URL }}",
"    ports: [\"3000:3000\", \"9229:9229\"]",
"  depends_on: { db: { condition: service_healthy } }",
"on: { push: { branches: [main] }, pull_request: {} }",
"    if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')",
"  - name: Cache pnpm store",
"    with: { node-version: 20, cache: 'pnpm' }",
"jobs:\n  test:\n    runs-on: ubuntu-latest",
"services:\n  db:\n    image: postgres:16\n    ports: [\"5432:5432\"]",
"steps:\n  - uses: actions/checkout@v4\n  - run: pnpm test",
]);
addLines('json',[
"  \"exports\": { \".\": { \"import\": \"./dist/index.js\", \"types\": \"./dist/index.d.ts\" } },",
"{ \"id\": 42, \"tags\": [\"chart\", \"bar\"], \"meta\": { \"width\": 640, \"ratio\": 1.5 } }",
"  \"scripts\": { \"test\": \"TZ=utc vitest run\", \"lint\": \"eslint . --max-warnings 0\" },",
"[{ \"x\": \"2026-01-01\", \"y\": 12.5 }, { \"x\": \"2026-01-02\", \"y\": null }]",
"  \"compilerOptions\": { \"strict\": true, \"noUncheckedIndexedAccess\": true, \"target\": \"ES2022\" }",
"{\n  \"name\": \"@acme/charts\",\n  \"version\": \"1.4.0\",\n  \"private\": true\n}",
"\"engines\": {\n  \"node\": \">=20\",\n  \"pnpm\": \">=9\"\n}",
"[\n  { \"id\": 1, \"done\": false },\n  { \"id\": 2, \"done\": true }\n]",
]);
addLines('css',[
".toolbar > button:not(:last-child)::after { content: '|'; margin: 0 0.5rem; opacity: 0.4; }",
".grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }",
"@media (prefers-color-scheme: dark) { :root { --bg: #121316; --ink: #e7e8ec; } }",
".card:has(> img[loading='lazy']):hover { transform: translateY(-2px); transition: transform 150ms ease-out; }",
"h1 { font: 600 clamp(1.5rem, 2vw + 1rem, 3rem) / 1.1 'IBM Plex Sans', sans-serif; text-wrap: balance; }",
"@container (min-width: 40rem) { .panel { grid-template-columns: 1fr 2fr; } }",
".button {\n  padding: 0.5rem 1rem;\n  border-radius: 6px;\n}",
":root {\n  --accent: #72f5d4;\n  --radius: 8px;\n}",
"@media (max-width: 600px) {\n  .sidebar { display: none; }\n}",
]);
addLines('md',[
"- [ ] bump version in `package.json` and run `pnpm changeset version`",
"| Mode | Prompt | Scored on |",
"## What changes",
"See [ADR-042](docs/adr/042-command-api.md) for the reasoning; the `--dry-run` flag stays.",
"> **Note:** `date-utils@2.4.x` drops Node 18. Pin `engines.node >= 20`.",
"```bash\npnpm --filter @acme/web build\n```",
"## Setup\n\n1. Run `pnpm install`.\n2. Copy `.env.example` to `.env`.",
"| Key | Action |\n| --- | --- |\n| `Esc` | close |",
]);
addLines('py',[
"def chunk(items: list[T], size: int) -> Iterator[list[T]]:",
"    return [row for row in rows if row.get('status') != 'deleted']",
"with open(path, encoding='utf-8') as fh: data = json.load(fh)",
"totals = {key: sum(v['amount'] for v in group) for key, group in groupby(rows, key=itemgetter('user'))}",
"@dataclass(frozen=True, slots=True)",
"    raise ValueError(f'unexpected status {resp.status_code}: {resp.text[:200]}')",
"if __name__ == '__main__': sys.exit(main(sys.argv[1:]))",
"result = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, check=True)",
"df = df[df['created_at'] >= '2026-01-01'].groupby('plan')['revenue'].agg(['sum', 'mean'])",
"async with httpx.AsyncClient(timeout=10.0) as client: resp = await client.get(url, params={'limit': 20})",
"def mean(values: list[float]) -> float:\n    if not values:\n        return 0.0\n    return sum(values) / len(values)",
"for path in paths:\n    with open(path) as fh:\n        rows.extend(json.load(fh))",
"class Config:\n    def __init__(self, env: str):\n        self.env = env",
]);
addLines('go',[
"func (s *Server) handleGet(w http.ResponseWriter, r *http.Request) {",
"if err := json.NewDecoder(r.Body).Decode(&req); err != nil { return nil, fmt.Errorf(\"decode: %w\", err) }",
"ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second); defer cancel()",
"for i, item := range items { if item.ID == target { return i, true } }",
"results := make(chan Result, len(jobs)); var wg sync.WaitGroup",
"type Store interface { Get(ctx context.Context, id string) (*Chart, error) }",
"log.Printf(\"listening on %s (env=%s)\", addr, os.Getenv(\"APP_ENV\"))",
"sort.Slice(rows, func(a, b int) bool { return rows[a].Score > rows[b].Score })",
"func Max(a, b int) int {\n    if a > b {\n        return a\n    }\n    return b\n}",
"if err != nil {\n    return fmt.Errorf(\"load: %w\", err)\n}",
"type Chart struct {\n    ID    string `json:\"id\"`\n    Title string `json:\"title\"`\n}",
]);
addLines('rs',[
"let total: u64 = items.iter().map(|item| item.price).sum();",
"pub fn parse(input: &str) -> Result<Config, Box<dyn std::error::Error>> {",
"match value { Some(v) if v > 0 => Ok(v), Some(_) => Err(Error::Negative), None => Err(Error::Missing) }",
"let counts: HashMap<&str, usize> = words.iter().fold(HashMap::new(), |mut m, w| { *m.entry(w).or_insert(0) += 1; m });",
"#[derive(Debug, Clone, PartialEq, serde::Deserialize)]",
"impl<'a, T: Display + ?Sized> Fmt for Wrapper<'a, T> { fn fmt(&self) -> String { format!(\"[{}]\", self.0) } }",
"let file = File::open(&path).with_context(|| format!(\"opening {}\", path.display()))?;",
"tokio::spawn(async move { while let Some(msg) = rx.recv().await { handle(msg).await; } });",
"fn area(w: f64, h: f64) -> f64 {\n    w * h\n}",
"for line in input.lines() {\n    let n: i64 = line.parse()?;\n    total += n;\n}",
"match cmd {\n    \"up\" => y -= 1,\n    \"down\" => y += 1,\n    _ => {}\n}",
]);
addLines('php',[
"public function handle(Request $request): JsonResponse",
"$users = User::where('plan', 'team')->whereNull('deleted_at')->orderByDesc('created_at')->get();",
"return array_filter($rows, fn($row) => ($row['status'] ?? null) !== 'deleted');",
"if (!isset($_SERVER['HTTP_AUTHORIZATION'])) { throw new UnauthorizedException('missing token'); }",
"$stmt = $pdo->prepare('SELECT id, email FROM users WHERE id = :id'); $stmt->execute(['id' => $id]);",
"echo json_encode(['ok' => true, 'items' => $items], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);",
"namespace App\\Http\\Controllers; use Illuminate\\Http\\Request;",
"foreach ($groups as $key => $group) { $totals[$key] = array_sum(array_column($group, 'amount')); }",
"function total(array $items): int\n{\n    return array_sum($items);\n}",
"if ($user === null) {\n    abort(404);\n}",
"$query = DB::table('charts')\n    ->where('user_id', $id)\n    ->latest()\n    ->get();",
]);

addNav('ts',`export function groupBy<T, K extends string>(items: T[], keyOf: (item: T) => K): Record<K, T[]> {
  const groups = {} as Record<K, T[]>;
  for (const item of items) {
    const key = keyOf(item);
    (groups[key] ??= []).push(item);
  }
  return groups;
}`);
addNav('ts',`app.get('/api/charts/:id', async (ctx) => {
  const chart = await repo.findById(ctx.params.id);
  if (!chart) {
    return ctx.json({ error: 'not found' }, 404);
  }
  return ctx.json({ chart, cached: false });
});`);
addNav('ts',`const useDebounced = <T,>(value: T, delay = 250): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
};`);
addNav('bash',`#!/usr/bin/env bash
set -euo pipefail
for pkg in packages/*/; do
  name=$(jq -r .name "$pkg/package.json")
  pnpm --filter "$name" build || echo "failed: $name" >&2
done`);
addNav('json',`{
  "name": "@acme/date-utils",
  "version": "2.4.1",
  "exports": {
    ".": { "import": "./dist/index.js", "types": "./dist/index.d.ts" },
    "./node": { "import": "./dist/index-node.js" }
  }
}`);
addNav('sql',`SELECT u.email, COUNT(c.id) AS charts, MAX(c.created_at) AS last_seen
FROM users u
LEFT JOIN charts c ON c.user_id = u.id
WHERE u.plan IN ('pro', 'team') AND c.deleted_at IS NULL
GROUP BY u.email
HAVING COUNT(c.id) > 5
ORDER BY last_seen DESC;`);
addNav('yaml',`services:
  api:
    build: ./apps/agents-api
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: postgres://app:app@db:5432/app
    depends_on: [db, redis]`);
addNav('md',`## Release checklist
- [ ] bump version in package.json
- [ ] run \`pnpm changeset version\`
- [x] typecheck + lint green
- [ ] tag: git tag v2.4.1 && git push --tags`);
addNav('css',`.card {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.5rem 1rem;
  padding: 1rem;
}
.card:hover .actions { opacity: 1; }
@media (max-width: 600px) { .card { grid-template-columns: 1fr; } }`);
addNav('py',`def load_rows(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        return [row for row in reader if row.get("status") != "deleted"]


if __name__ == "__main__":
    print(len(load_rows(Path(sys.argv[1]))))`);
addNav('go',`func (s *Server) handleGet(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	chart, err := s.store.Get(r.Context(), id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(chart)
}`);
addNav('rs',`pub fn parse(input: &str) -> Result<Config, ParseError> {
    let mut config = Config::default();
    for (line_no, line) in input.lines().enumerate() {
        let Some((key, value)) = line.split_once('=') else {
            return Err(ParseError::Malformed { line: line_no + 1 });
        };
        config.set(key.trim(), value.trim())?;
    }
    Ok(config)
}`);
addNav('php',`public function store(Request $request): JsonResponse
{
    $data = $request->validate([
        'title' => ['required', 'string', 'max:120'],
        'tags' => ['array'],
    ]);
    $chart = Chart::create([...$data, 'user_id' => $request->user()->id]);
    return response()->json($chart, 201);
}`);

let lastNavText='';

const CHORDS=chordsFor(platform);
const GLYPH_TO_HID={'Enter':40,'Bksp':42,'Esc':41,'Tab':43,'Space':44,'↑':82,'↓':81,'←':80,'→':79,'/':56,'.':55,'-':45,',':54,"'":52,'[':47,']':48,';':51,'=':46,'`':53};
function parseChord(str){
  const mods=noMods(); let i=0;
  while(i<str.length){ const ch=str[i]; const k=Object.keys(MOD_GLYPH).find(m=>MOD_GLYPH[m]===ch); if(!k){break;} mods[k]=true; i++; }
  const rest=str.slice(i); let hid;
  if(/^F\d+$/.test(rest)){hid=57+Number(rest.slice(1));}
  else if(rest.length===1&&/[A-Z0-9]/.test(rest)){hid=/[A-Z]/.test(rest)?4+rest.charCodeAt(0)-65:(rest==='0'?39:30+Number(rest)-1);}
  else {hid=GLYPH_TO_HID[rest];}
  const info=HID.get(hid); if(!info){throw new Error('bad chord '+str);}
  return {info,mods,text:chordLabel(platform,str)};
}
const CHORD_ITEMS=CHORDS.map(([group,desc,...steps])=>({id:group+':'+desc,group,desc,steps:steps.map(parseChord)}));

/* ---------- engine ---------- */
let layout=null, keyItems=[], mode='keys', current=null, startedAt=0, showLayer=0;
const stage=element('stage');
const hintsOn=()=>element('hints').checked;

const PREFS='raise.prefs.v1';
const signature=layoutSignature(exportData);
function readPrefs(){try{return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS)||'{}'));}catch{return {};}}
function ownsSavedPrefs(){try{return signature===layoutSignature(JSON.parse(localStorage.getItem('raise.layout.v1')||'null'));}catch{return false;}}
const savedPrefs=readPrefs();
const scopedPrefs=ownsSavedPrefs()?savedPrefs:(sessionLayoutPrefs.get(signature)??{});
let prefs={langs:savedPrefs.langs??LANGS.map(l=>l[0]),os:savedPrefs.os??defaultLegend(),learned:scopedPrefs.learned??{},variant:scopedPrefs.variant};
if(!Array.isArray(prefs.langs)){prefs.langs=LANGS.map(l=>l[0]);}
if(prefs.os==='es'){prefs.os='es-ES';}
if(prefs.os!=='us'&&!(prefs.os in LEGENDS)){prefs.os='us';}
(function fillLegendSelect(){
  const sel=element('oslayout');
  Object.keys(LEGENDS).sort().forEach(id=>{ const o=document.createElement('option'); o.value=id; o.textContent=id+' legend'; sel.appendChild(o); });
})();
function activeVariant(){ return prefs.variant==='iso'||prefs.variant==='ansi'?prefs.variant:layout.variant; }
element('variant').value=prefs.variant??'auto';
element('variant').addEventListener('change',e=>{ prefs.variant=e.target.value; savePrefs(); paint(); focusPractice(); });
element('oslayout').value=prefs.os;
element('oslayout').addEventListener('change',e=>{ prefs.os=e.target.value; prefs.learned={}; savePrefs(); refresh(); focusPractice(); });
function savePrefs(){
  const scoped={learned:prefs.learned,variant:prefs.variant};
  sessionLayoutPrefs.set(signature,scoped);
  const merged={...readPrefs(),langs:prefs.langs,os:prefs.os,...(ownsSavedPrefs()?scoped:{})};
  try{localStorage.setItem(PREFS,JSON.stringify(merged));}catch{storageWarning();}
}
function storageWarning(){element('storage-status').hidden=false;}
function activeLangs(){ const set=new Set(prefs.langs); const valid=LANGS.filter(l=>set.has(l[0])); return new Set((valid.length?valid:LANGS).map(l=>l[0])); }
function codePool(){ const act=activeLangs(); return CODE_ITEMS.filter(c=>act.has(c.lang)); }
function navPool(){ const act=activeLangs(); return NAV_ITEMS.filter(n=>act.has(n.lang)); }
function renderLangs(){
  const el=element('langs'); el.hidden=!(mode==='code'||mode==='nav');
  const act=activeLangs();
  el.innerHTML='<span class="label">languages</span>'+LANGS.map(([id,name])=>`<button data-lang="${id}" aria-pressed="${act.has(id)}">${name}</button>`).join('');
}
element('langs').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b){return;}
  const act=activeLangs(); const id=b.dataset.lang;
  if(act.has(id)){ if(act.size===1){return;} act.delete(id); } else { act.add(id); }
  prefs.langs=[...act]; savePrefs(); renderLangs(); next(); focusPractice();
});
function poolSize(m){ if(m==='keys'){return keyItems.length;} if(m==='prose'){return PROSE_ITEMS.length;} if(m==='code'){return codePool().length;} if(m==='chords'){return CHORD_ITEMS.length;} if(m==='nav'){return navPool().length;} return 0; }

function eventMatches(e,info,mods){
  if(!info.codes.includes(e.code)){return false;}
  const em=modsFromEvent(e);
  return MOD_ORDER.every(k=>em[k]===mods[k]);
}
const isModifierCode=code=>/^(Shift|Control|Alt|Meta)(Left|Right)$/.test(code);

function flash(cls){ stage.classList.remove('ok','bad'); void stage.offsetWidth; stage.classList.add(cls); if(cls==='ok'){setTimeout(()=>stage.classList.remove('ok'),220);} else {setTimeout(()=>stage.classList.remove('bad'),200);} }

let currentMarks=new Map(), routeLayer=0, inferredLayer=null;
const down=new Map();
function showBoard(route,mods){
  currentMarks=route&&hintsOn()?marksForRoute(layout,route,mods):new Map();
  routeLayer=route?route.layer:layout.defaultLayer;
  showLayer=routeLayer; inferredLayer=null;
  paint();
}
function paint(){ renderBoard(layout,showLayer,currentMarks); applyDown(); }
function applyDown(){
  const sure=new Set(), maybe=new Set();
  for(const positions of down.values()){
    const distinct=new Set(positions.map(p=>posAliases(layout,p)[0]));
    positions.forEach(p=>(distinct.size>1?maybe:sure).add(p));
  }
  if(inferredLayer!==null){ (layerAccess(layout).get(inferredLayer)??[]).forEach(a=>sure.add(a.pos)); }
  root.querySelectorAll('[data-trainer-id="board"] .key').forEach(el=>{
    const aliases=posAliases(layout,Number(el.dataset.pos));
    el.classList.toggle('down',aliases.some(p=>sure.has(p)));
    el.classList.toggle('maybe',!aliases.some(p=>sure.has(p))&&aliases.some(p=>maybe.has(p)));
  });
}
const downAt=new Map(); const MIN_LIT_MS=160;
function defMatchesCode(d,code){
  if(d.kind==='key'){return d.info.codes.includes(code);}
  if(d.kind==='dualLayer'||d.kind==='dualMod'){return !!d.info&&d.info.codes.includes(code);}
  if(d.kind==='super'){const s=layout.superkeys[d.index];return s?.tap?.kind==='key'&&s.tap.info.codes.includes(code);}
  return false;
}
function positionsFor(code){
  const hits=[];
  layout.layers.forEach((layer,L)=>{ if(!layer.used){return;} for(let pos=0;pos<layout.perLayer;pos++){ if(defMatchesCode(effective(layout,L,pos).def,code)){hits.push({layer:L,pos});} } });
  return hits;
}
function trackDown(e){
  const hits=positionsFor(e.code); if(!hits.length){return;}
  downAt.set(e.code,performance.now());
  let chosen=hits.filter(h=>h.layer===showLayer);
  if(!chosen.length){
    const pick=hits.find(h=>h.layer!==layout.defaultLayer)??hits[0];
    chosen=hits.filter(h=>h.layer===pick.layer);
    if(pick.layer!==layout.defaultLayer){inferredLayer=pick.layer;}
    showLayer=pick.layer; down.set(e.code,chosen.map(h=>h.pos)); paint(); updateLive(e); return;
  }
  down.set(e.code,chosen.map(h=>h.pos)); applyDown(); updateLive(e);
}
function trackUp(e){
  if(!down.has(e.code)){return;}
  const lit=performance.now()-(downAt.get(e.code)??0);
  if(lit<MIN_LIT_MS){ const stamp=downAt.get(e.code);setTimeout(()=>{if(downAt.get(e.code)===stamp){downAt.delete(e.code);trackUp(e);}},MIN_LIT_MS-lit);return; }
  down.delete(e.code); downAt.delete(e.code);
  if(e.code.startsWith('Meta')){down.clear();}
  if(inferredLayer!==null){
    const stillOnLayer=[...down.keys()].some(code=>positionsFor(code).some(h=>h.layer===inferredLayer&&h.layer!==layout.defaultLayer));
    if(!stillOnLayer){ inferredLayer=null; showLayer=routeLayer; paint(); updateLive(e); return; }
  }
  applyDown(); updateLive(e);
}
function updateLive(e){
  const mods=modString(modsFromEvent(e));
  element('liveMods').textContent=mods||'–';
  element('liveLayer').textContent=inferredLayer!==null?layout.layers[inferredLayer].name+' active':'';
}
listen(root,'keyup',e=>{ if(!layout||e.target!==stage){return;} trackUp(e); });
listen(window,'resize',()=>{ if(layout){paint();} });
function clearPressed(){if(!layout){return;}down.clear();downAt.clear();inferredLayer=null;showLayer=routeLayer;paint();element('liveMods').textContent='–';element('liveLayer').textContent='';}
listen(window,'blur',clearPressed);
listen(stage,'blur',()=>{clearPressed();element('focus-status').textContent='Paused';element('resume').hidden=false;});
listen(stage,'focus',()=>{element('focus-status').textContent='Listening';element('resume').hidden=true;});
listen(window,'storage',e=>{
  if(e.key===STORE||e.key===null){stats=readStats();if(!preview){renderStats(mode);}}
  if(e.key===HISTORY_KEY||e.key===null){history=readHistory();}
});
const resizeObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{if(layout){paint();}});
resizeObserver?.observe(root);
if(!preview){listen(window,'resize',()=>{if(layout){paint();}});}
function focusPractice(){if(!preview){stage.focus({preventScroll:true});}}
function refresh(){if(preview){paint();}else{next();}}

function next(){
  cancelTransition();
  if(preview){return;}
  current=null; stage.innerHTML='';
  if(mode==='keys'){nextKey();} else if(mode==='prose'){nextTyping('prose',PROSE_ITEMS);} else if(mode==='code'){nextTyping('code',codePool());} else if(mode==='nav'){nextNav();} else {nextChord();}
  startedAt=performance.now();
  renderStats(mode);
}

/* keys */
// The browser keeps these: Tab and Escape leave practice, F6 moves focus to the address bar or another window.
const RESERVED_CODES=reservedKeyCodes(platform);
function nextKey(){
  if(!keyItems.length){stage.innerHTML='<div class="desc">No drillable keys in this layout.</div>';return;}
  const available=keyItems.filter(it=>!it.info.codes.some(code=>RESERVED_CODES.includes(code)));
  if(!available.length){stage.innerHTML='<div class="desc">This layout only exposes reserved navigation keys. Choose another mode.</div>';return;}
  const guide=guideFor(available);
  const step=guide[guideIndex];
  const item=step?.item??weighted('keys',available,it=>pickRoute(it).access.length?2:1);
  const route=step?.route??pickRoute(item);
  current={kind:'keys',item,route,misses:0,guided:Boolean(step)};
  const access=[...new Set(route.access.map(a=>{const lab=keyLabel(layout,layout.layers[layout.defaultLayer].keys[a.pos]);return `${a.how} <b>${escapeHtml(lab.main)}</b>`;}))].join(' or ');
  const layerBadge=route.access.length&&(hintsOn()||step)?`<span class="badge layer">${escapeHtml(layout.layers[route.layer].name)}</span><span>${access}</span>`:'';
  const stepLabel=step?`<span>step ${guideIndex+1} of ${guide.length}</span>`:'<span>press</span>';
  const places=item.routes.length>1?item.routes.length+' places on the board':'';
  const hint=step?GUIDE_HINTS[step.kind](access):places;
  stage.innerHTML=`<div class="eyebrow">${stepLabel}${layerBadge}</div><div class="prompt-big">${escapeHtml(modString(item.mods)+glyphFor(item.info))}</div><div class="hint">${hint}</div>`;
  showBoard(route,item.mods);
  if(step&&!hintsOn()){currentMarks=marksForRoute(layout,route,item.mods);paint();}
}
const GUIDE_HINTS={
  letter:()=>'Start with a plain key. It is lit on the board below.',
  thumb:()=>'Now a thumb key. Your thumbs do a lot of work on the Raise.',
  layer:access=>`This one is on another layer: ${access}, then press the lit key.`,
};
let guideIndex=0, guide=null;
function resetGuide(){guideIndex=0;guide=null;}
function guideFor(available){
  if(guide===null){
    const fresh=!Object.values(stats.keys??{}).some(s=>s.seen);
    const thumbs=new Set(isRaise(layout)?[...thumbPositions('left'),...thumbPositions('right')]:[]);
    guide=fresh||basics?guidedSteps(available,{plain:it=>!modString(it.mods),isThumb:pos=>thumbs.has(pos),glyph:it=>glyphFor(it.info)}):[];
  }
  return guide;
}
function handleKeysMode(e){
  if(isModifierCode(e.code)||e.repeat){return;}
  e.preventDefault();
  const ms=performance.now()-startedAt;
  const {item,route}=current;
  if(eventMatches(e,item.info,item.mods)){ if(current.guided){guideIndex++;} record('keys',item.id,true,ms); logKeysPress(item,route,true); logResult('keys',ms,current.misses); session.done++; session.lats.push(ms); flash('ok'); advance(180); }
  else { record('keys',item.id,false,ms); logKeysPress(item,route,false); current.misses++; session.errors++; flash('bad'); }
}

/* prose and code share one typing loop */
function nextTyping(kind,pool){
  const item=weighted(kind,pool);
  current={kind,id:item.id,lang:item.lang,target:item.text,buf:'',cur:0,errors:0,keys:0};
  renderCode(); showBoard(null);
}
function typedCells(){
  const {kind,target,buf,cur,lang}=current;
  const tints=kind==='code'?syntaxClasses(target,lang):[];
  const n=Math.max(target.length,buf.length); const cells=[];
  for(let i=0;i<n;i++){
    const t=target[i], b=buf[i]; const cls=[];
    if(b===undefined){cls.push('pending');} else if(t===undefined){cls.push('extra');} else {cls.push(b===t?'ok':'bad');}
    if((b===undefined||b===t)&&tints[i]){cls.push('t-'+tints[i]);}
    const ch=(b??t);
    if(ch==='\n'){cls.push('nl');}
    if(i===cur){cls.push('cur');}
    cells.push({ch,caret:i===cur,html:`<span class="${cls.join(' ')}">${escapeHtml(ch)}</span>`});
  }
  if(cur>=n){cells.push({ch:'',caret:true,html:'<span class="cur"> </span>'});}
  return cells;
}
function gutterNumber(line,i){
  const cls=line.some(cell=>cell.caret)?' class="caret-line"':'';
  return `<span${cls}>${i+1}</span>`;
}
function editorHtml(cells,lang,textClass){
  const lines=[[]];
  for(const cell of cells){ lines[lines.length-1].push(cell); if(cell.ch==='\n'){lines.push([]);} }
  const code=lines.map(line=>`<div class="code-line">${line.map(cell=>cell.html).join('')}</div>`).join('');
  const gutter=lines.map(gutterNumber).join('');
  const langName=LANGS.find(([id])=>id===lang)?.[1]??'';
  const tab=`<div class="editor-tabs"><span class="editor-tab">${snippetFileName(lang)}</span><span class="editor-lang">${langName}</span></div>`;
  return `<div class="editor ${textClass}-editor">${tab}<div class="editor-body"><div class="editor-gutter" aria-hidden="true">${gutter}</div><div class="editor-scroll"><div class="${textClass}">${code}</div></div></div></div>`;
}
/* Lines don't wrap and each render resets the scroll, so put the marked cells back in view with room to the right. */
function keepInView(selector){
  const scroller=stage.querySelector('.editor-scroll');
  const marks=scroller?[...scroller.querySelectorAll(selector)]:[];
  if(!scroller||!marks.length){return;}
  const left=Math.min(...marks.map(mark=>mark.offsetLeft));
  const right=Math.max(...marks.map(mark=>mark.offsetLeft+mark.offsetWidth));
  const lead=scroller.clientWidth/4;
  scroller.scrollLeft=Math.max(0,Math.min(left-lead/2,right+lead-scroller.clientWidth));
}
function renderCode(){
  const cells=typedCells();
  const hint='<div class="hint">backspace, ⌥⌫ word, ⌘⌫ line, arrows all work. Done when the buffer matches.</div>';
  if(current.kind==='prose'){
    stage.innerHTML=`<div class="eyebrow"><span>type the sentence</span></div><div class="code prose">${cells.map(cell=>cell.html).join('')}</div>${hint}`;
    return;
  }
  const eyebrow=current.target.includes('\n')?'type the snippet':'type the line';
  stage.innerHTML=`<div class="eyebrow"><span>${eyebrow}</span></div>${editorHtml(cells,current.lang,'code')}${hint}`;
  keepInView('.cur');
}
function escapeHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function editBuffer(st,e){
  const {buf,cur}=st; const held=heldModifiers(e); const {meta,ctrl}=held;
  const word=held[EDIT.word], line=EDIT.line!==null&&held[EDIT.line];
  const wordStartBefore=p=>{let i=p;while(i>0&&!/\w/.test(buf[i-1])){i--;}while(i>0&&/\w/.test(buf[i-1])){i--;}return i;};
  const wordEndAfter=p=>{let i=p;while(i<buf.length&&!/\w/.test(buf[i])){i++;}while(i<buf.length&&/\w/.test(buf[i])){i++;}return i;};
  if(e.code==='Backspace'){ const from=line?0:word?wordStartBefore(cur):Math.max(0,cur-1); st.buf=buf.slice(0,from)+buf.slice(cur); st.cur=from; return true; }
  if(e.code==='Delete'){ const to=word?wordEndAfter(cur):Math.min(buf.length,cur+1); st.buf=buf.slice(0,cur)+buf.slice(to); return true; }
  if(e.code==='ArrowLeft'||(ctrl&&e.code==='KeyB')){ st.cur=line?0:word&&e.code==='ArrowLeft'?wordStartBefore(cur):Math.max(0,cur-1); return true; }
  if(e.code==='ArrowRight'||(ctrl&&e.code==='KeyF')){ st.cur=line?buf.length:word&&e.code==='ArrowRight'?wordEndAfter(cur):Math.min(buf.length,cur+1); return true; }
  if(e.code==='Home'||(ctrl&&e.code==='KeyA')){st.cur=0;return true;}
  if(e.code==='End'||(ctrl&&e.code==='KeyE')){st.cur=buf.length;return true;}
  if(ctrl&&e.code==='KeyU'){st.buf=buf.slice(cur);st.cur=0;return true;}
  if(ctrl&&e.code==='KeyK'){st.buf=buf.slice(0,cur);return true;}
  if(ctrl&&e.code==='KeyW'){const from=wordStartBefore(cur);st.buf=buf.slice(0,from)+buf.slice(cur);st.cur=from;return true;}
  if(e.code==='Enter'&&!meta&&!ctrl){st.buf=buf.slice(0,cur)+'\n'+buf.slice(cur);st.cur=cur+1;return true;}
  if(e.key.length===1&&!meta&&!ctrl){ st.buf=buf.slice(0,cur)+e.key+buf.slice(cur); st.cur=cur+1; return true; }
  return false;
}
function handleCodeMode(e){
  if(isModifierCode(e.code)){return;}
  e.preventDefault();
  if(!editBuffer(current,e)){return;}
  current.keys++;
  if(!current.target.startsWith(current.buf)){ if(e.key.length===1){current.errors++;} }
  renderCode();
  if(current.buf===current.target){
    const ms=performance.now()-startedAt; const clean=current.errors===0;
    record(current.kind,current.id,clean,ms); logResult(current.kind,ms,current.errors); session.done++; session.errors+=current.errors; session.lats.push(ms); flash('ok'); advance(300);
  }
}

/* nav */
function lineInfo(text,pos){ const before=text.slice(0,pos); const line=before.split('\n').length-1; const col=pos-before.lastIndexOf('\n')-1; return {line,col}; }
function posOf(text,line,col){ const lines=text.split('\n'); const l=Math.max(0,Math.min(lines.length-1,line)); let p=0; for(let i=0;i<l;i++){p+=lines[i].length+1;} return p+Math.min(col,lines[l].length); }
function navMoves(text,pos){
  const {line,col}=lineInfo(text,pos); const lines=text.split('\n');
  const lineStart=posOf(text,line,0), lineEnd=posOf(text,line,lines[line].length);
  const wb=p=>{let i=p;while(i>0&&!/\w/.test(text[i-1])){i--;}while(i>0&&/\w/.test(text[i-1])){i--;}return i;};
  const wf=p=>{let i=p;while(i<text.length&&!/\w/.test(text[i])){i++;}while(i<text.length&&/\w/.test(text[i])){i++;}return i;};
  return {
    ArrowLeft:Math.max(0,pos-1), ArrowRight:Math.min(text.length,pos+1),
    [EDIT.word+'+ArrowLeft']:wb(pos), [EDIT.word+'+ArrowRight']:wf(pos),
    ...(EDIT.line?{[EDIT.line+'+ArrowLeft']:lineStart,[EDIT.line+'+ArrowRight']:lineEnd}:{}), Home:lineStart, End:lineEnd,
    ArrowUp:line>0?posOf(text,line-1,col):0, ArrowDown:line<lines.length-1?posOf(text,line+1,col):text.length,
    [EDIT.documentStart]:0,[EDIT.documentEnd]:text.length,PageUp:0,PageDown:text.length,
  };
}
function optimalKeys(text,from,to){
  const dist=new Map([[from,0]]); const q=[from];
  while(q.length){ const p=q.shift(); if(p===to){return dist.get(p);} for(const n of Object.values(navMoves(text,p))){ if(!dist.has(n)){dist.set(n,dist.get(p)+1);q.push(n);} } }
  return Infinity;
}
function nextNav(){
  const pool=navPool();
  const alternatives=pool.filter(item=>item.text!==lastNavText);
  const pick=weighted('nav',alternatives.length?alternatives:pool);
  lastNavText=pick.text;
  const text=pick.text; const from=Math.floor(Math.random()*(text.length+1));
  const targets=Array.from({length:text.length},(_,i)=>i).filter(i=>Math.abs(i-from)>=6&&text[i]!=='\n');
  const to=targets[Math.floor(Math.random()*targets.length)];
  current={kind:'nav',id:pick.id,lang:pick.lang,text,pos:from,target:to,keys:0,optimal:optimalKeys(text,from,to)};
  renderNav(); showBoard(null);
}
function renderNav(){
  const {text,pos,target,keys,optimal,lang}=current;
  const tints=syntaxClasses(text,lang); const cells=[];
  for(let i=0;i<=text.length;i++){
    const ch=i<text.length?text[i]:' '; const cls=[]; if(i===pos){cls.push('cursor');} if(i===target){cls.push('target');}
    if(i!==pos&&tints[i]){cls.push('t-'+tints[i]);}
    const marked=cls.includes('cursor')||cls.includes('target');
    const body=marked&&ch==='\n'?' \n':escapeHtml(ch);
    const html=cls.length?`<span class="${cls.join(' ')}">${body}</span>`:body;
    cells.push({ch,caret:i===pos,html});
  }
  const over=keys>optimal?' over':'';
  const score=`<span class="nav-score${over}">keystrokes <b>${keys}</b> · optimal <b>${optimal}</b></span>`;
  stage.innerHTML=`<div class="eyebrow"><span>move the cursor to the box</span>${score}</div>${editorHtml(cells,lang,'nav')}<div class="hint">${EDIT.hint}</div>`;
  keepInView('.cursor,.target');
}
function handleNavMode(e){
  if(isModifierCode(e.code)){return;}
  e.preventDefault();
  const moves=navMoves(current.text,current.pos);
  const held=heldModifiers(e);
  const prefix=['meta','ctrl','alt'].find(k=>held[k]);
  const key=prefix?prefix+'+'+e.code:e.code;
  if(!(key in moves)){return;}
  current.pos=moves[key]; current.keys++;
  if(current.pos===current.target){
    const ms=performance.now()-startedAt; session.done++; session.lats.push(ms); session.keys+=current.keys; session.optimal+=current.optimal;
    const clean=current.keys<=current.optimal*1.5;
    if(!clean){session.errors++;}
    record('nav',current.id,clean,ms); logResult('nav',ms,clean?0:1);
    renderNav(); flash('ok'); advance(350); return;
  }
  renderNav();
}

/* chords */
function nextChord(){
  const item=weighted('chords',CHORD_ITEMS);
  current={kind:'chords',item,step:0,misses:0};
  renderChord();
}
function renderChord(){
  const {item,step}=current;
  const steps=item.steps.map((s,i)=>`<span class="step ${i<step?'done':''}">${i>0?'<span class="then">then</span>':''}<span class="keycap">${s.text}</span></span>`).join('');
  stage.innerHTML=`<div class="eyebrow"><span>${item.group}</span></div><div class="desc">${item.desc}</div><div class="prompt-chord">${steps}</div>`;
  const s=item.steps[step]; const route=routeFor(keyItems,s.info,s.mods);
  showBoard(route,s.mods);
}
function handleChordMode(e){
  if(isModifierCode(e.code)||e.repeat){return;}
  e.preventDefault();
  const s=current.item.steps[current.step]; const ms=performance.now()-startedAt;
  if(eventMatches(e,s.info,s.mods)){
    current.step++;
    if(current.step>=current.item.steps.length){ record('chords',current.item.id,true,ms); logResult('chords',ms,current.misses); session.done++; session.lats.push(ms); flash('ok'); advance(200); }
    else {renderChord();}
  } else { record('chords',current.item.id,false,ms); current.misses++; session.errors++; current.step=0; flash('bad'); renderChord(); }
}

/* ---------- wiring ---------- */
listen(root,'keydown',e=>{
  if(e.isComposing || e.defaultPrevented){return;}
  if(e.target.closest('button,a,input,textarea,select,summary,[contenteditable=true]')){return;}
  if(preview){return;}
  if(e.target!==stage){return;}
  if(e.code==='Tab'){return;}
  if(e.code==='Escape'){releaseCapture();stage.blur();return;}
  if(advancing){e.preventDefault();return;}
  if(!layout||!current){return;}
  if(e.target.matches('textarea,input,select')){return;}
  element('last').textContent=`last key: ${e.code} (${e.key}) ${modString(modsFromEvent(e))}`;
  learnGlyph(e);
  if(!e.repeat){trackDown(e);}
  if(mode==='keys'){handleKeysMode(e);} else if(mode==='prose'||mode==='code'){handleCodeMode(e);} else if(mode==='nav'){handleNavMode(e);} else {handleChordMode(e);}
  renderStats(mode);
});
const isTypingTarget=target=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable=true]');
if(preview&&live){
  listen(window,'keydown',e=>{
    if(e.isComposing||isTypingTarget(e.target)){return;}
    // Space on an unfocused page scrolls the board away from the keys being typed.
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();}
    if(e.repeat){return;}
    element('last').textContent=`last key: ${e.code} (${e.key}) ${modString(modsFromEvent(e))}`;
    trackDown(e);
  });
  listen(window,'keyup',trackUp);
}

// Only chords prompt combos the browser keeps for itself, so only chords need the keyboard lock.
function syncCapture(){
  const chords=mode==='chords';
  element('capture').hidden=!chords;
  if(!chords&&ownsCapture){releaseCapture();}
}
function setMode(m){
  mode=m; root.querySelectorAll('[data-trainer-id="tabs"] button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===m)));
  Object.assign(session,{done:0,errors:0,lats:[],keys:0,optimal:0}); syncCapture(); renderLangs(); next(); focusPractice();
}
element('tabs').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b){return;}
  root.querySelectorAll('[data-trainer-id="tabs"] button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  mode=b.dataset.mode; Object.assign(session,{done:0,errors:0,lats:[],keys:0,optimal:0}); syncCapture(); renderLangs(); next(); focusPractice();
});
element('hints').addEventListener('change',()=>{refresh();focusPractice();});
element('reset').addEventListener('click',()=>{stats={};saveStats();history=emptyHistory();saveHistory();Object.assign(session,{done:0,errors:0,lats:[],keys:0,optimal:0});resetGuide();next();focusPractice();});
element('capture').addEventListener('click',async()=>{
  if(ownsCapture){releaseCapture();focusPractice();return;}
  try{
    ownsCapture=true;
    await root.requestFullscreen();
    if(abort.signal.aborted){releaseCapture();return;}
    if(navigator.keyboard?.lock){await navigator.keyboard.lock();}
    if(abort.signal.aborted){navigator.keyboard?.unlock?.();releaseCapture();return;}
    element('last').textContent=navigator.keyboard?.lock?'Browser shortcuts unlocked · hold Esc to exit':'Fullscreen only: this browser cannot unlock its shortcuts';
  } catch(err){releaseCapture();if(!abort.signal.aborted){element('last').textContent='Could not unlock browser shortcuts: '+err.message;}}
  if(!abort.signal.aborted){focusPractice();}
});
listen(document,'fullscreenchange',()=>{if(ownsCapture&&document.fullscreenElement!==root){navigator.keyboard?.unlock?.();ownsCapture=false;}});
element('layerlist').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b){return;} showLayer=Number(b.dataset.layer); paint(); });
element('resume').addEventListener('click',focusPractice);


function applyLayout(json,source){
  const parsed=parseLayout(json);
  layout=parsed; keyItems=buildKeyItems(parsed); resetGuide();
  element('variant').querySelector('option[value="auto"]').textContent=`Auto (${parsed.variant.toUpperCase()})`;
  const ll=element('layerlist'); ll.innerHTML='';
  parsed.layers.forEach((l,i)=>{ if(!l.used){return;} const b=document.createElement('button'); b.dataset.layer=i; b.textContent=l.name; ll.appendChild(b); });
  showLayer=parsed.defaultLayer;

  if(preview){currentMarks=new Map();routeLayer=parsed.defaultLayer;paint();}else{next();}
}

applyLayout(exportData, '');
if(preview){
  for(const id of ['tabs','stage','stats','capture','reset','langs','session-controls','practice-help']){element(id).hidden=true;}
  element('hints').closest('label').hidden=true;
}else{setMode(initialMode);} 
return () => {
  abort.abort();
  timers.forEach(id=>window.clearTimeout(id));
  resizeObserver?.disconnect();
  releaseCapture();
  root.innerHTML='';
};
}
