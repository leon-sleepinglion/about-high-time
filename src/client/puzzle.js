import { playCue, setSoundEnabled, soundEnabled } from './sound.js';
import { puzzles, stageIds, violatedRules, pairingViolationAt, finishScore } from '../shared/rides';
import { scoreText } from '../shared/stages';
import { context, canRunAsUser, showLoginPrompt } from '@devvit/web/client';
import { drawMap } from './art.js';
'use strict';
const el=id=>document.getElementById(id);
el('puzzle').replaceChildren(...puzzles.map((stage,index)=>new Option(stage.title,String(index))));
function updateSoundButton(){
  el('sound').textContent=soundEnabled()?'Sound on':'Sound off';
  el('sound').setAttribute('aria-pressed',String(soundEnabled()));
}
el('sound').onclick=()=>{
  setSoundEnabled(!soundEnabled());
  updateSoundButton();
  if(soundEnabled())playCue('board');
};
updateSoundButton();
const fixedIndex=stageIds.indexOf(context?.postData?.puzzleId);
el('puzzle').hidden=fixedIndex>=0;
const query=new URLSearchParams(location.search).get('puzzle');
const round=stageIds.indexOf(({six:'six-clock-v1',guide:'six-clock-guide-v1'})[query]??query);
el('puzzle').value=String(fixedIndex>=0?fixedIndex:round<0?stageIds.indexOf('six-clock-v1'):round);
let puzzle,names;
const stations=['Valley','Summit'];
drawMap();
let stops,car,aboard,minutes,history;
let hasBoarded=false;
let resultId;
const face=i=>'<img alt="" src="./avatars/'+puzzle.avatars[i]+'.svg">';
function resetGame(){
  resultId=crypto.randomUUID();
  el('personal-best').textContent='';
  el('share-form').hidden=true;
  el('open-share').hidden=false;
  el('open-share').textContent=context?.userId?'Share score':'Sign in to share';
  el('share-note').value='';
  el('share-status').textContent='';
  el('post-score').disabled=false;
  const index=fixedIndex>=0?fixedIndex:Number(el('puzzle').value);
  puzzle=puzzles[index];
  names=puzzle.names;
  stops=names.map(()=>0);
  el('settings').open=false;el('ride-time-help').open=false;hasBoarded=false;
  car=0;aboard=[];minutes=0;history=[];render();
}
function rideTime(){
  return Math.max(0,...aboard.map(i=>puzzle.rideTimes[i]));
}
function pairingViolation(riders=aboard){return pairingViolationAt(puzzle,stops,car,riders);}
function driver(riders=aboard){
  return riders.find(i=>puzzle.drivers.includes(i));
}
function person(i,onCar){
  const b=document.createElement('button');b.className='person';b.dataset.person=i;
  const isDriver=puzzle.drivers.includes(i);
  const badge=isDriver?'<span class="driver"><span aria-hidden="true">🔑</span> Driver</span>':'';
  b.innerHTML=face(i)+'<span class="identity">'+names[i]+badge+'</span><span class="person-time"><i class="clock" aria-hidden="true"></i>'+puzzle.rideTimes[i]+'&#8239;min</span>';
  b.setAttribute('aria-label',(onCar?'Remove ':'Board ')+names[i]+(isDriver?', driver':'')+', '+puzzle.rideTimes[i]+(puzzle.rideTimes[i]===1?' minute':' minutes'));
  b.onclick=()=>{
    if(!onCar&&aboard.length===2){render('Both seats are full.',i);return}
    const start=b.querySelector('img').getBoundingClientRect();
    playCue(onCar?'unboard':'board');
    hasBoarded=true;
    aboard=onCar?aboard.filter(n=>n!==i):[...aboard,i];render('',i);
    const target=document.querySelector('[data-person="'+i+'"] img');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const end=target.getBoundingClientRect();
      target.animate([{transform:'translate('+(start.left-end.left)+'px,'+(start.top-end.top)+'px)'},{transform:'none'}],{duration:240,easing:'ease-out'});
    }
  };return b;
}
function fillPlatform(grid,locations,station,riders){
  for(let i=0;i<names.length;i++){
    if(locations[i]===station&&!riders.includes(i)){
      grid.append(person(i,false));
    }else{
      const outline=document.createElement('span');
      outline.className='away';
      outline.textContent=names[i][0];
      outline.setAttribute('aria-label',names[i]+' at '+(riders.includes(i)?'cable car':stations[locations[i]]));
      grid.append(outline);
    }
  }
}
function renderMap(arrivals){
  const platforms=[[],[]];
  stops.forEach((stop,i)=>{
    if(!aboard.includes(i))platforms[stop].push(i);
  });
  const locations=[['valley-guests','Valley',platforms[0]],['summit-guests','Summit',platforms[1]],['riders','Car',aboard]];
  const description=[];
  for(const [id,label,guests] of locations){
    const marks=guests.map(i=>{
      const mark=document.createElement('span');
      mark.textContent=names[i][0];
      mark.title=names[i];
      if(arrivals.includes(i))mark.classList.add('arrived');
      return mark;
    });
    el(id).replaceChildren(...marks);
    description.push(label+': '+(guests.map(i=>names[i]).join(', ')||'empty'));
  }
  el('map').setAttribute('aria-label',description.join('. '));
  el('map').classList.toggle('up',car===1);
}
async function saveBest(){
  if(!context?.userId)return;
  const id=resultId;
  try{
    const response=await fetch('/api/personal-best',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({stageId:stageIds[puzzles.indexOf(puzzle)],moves:history.map(trip=>trip.riders)})});
    if(!response.ok)throw new Error();
    const {best}=await response.json();
    if(id===resultId)el('personal-best').textContent='Personal best · '+best+' min';
  }catch{
    if(id===resultId)el('personal-best').textContent='Could not save your time.';
  }
}
function render(message='',focusId=null,arrivals=[]){
  const won=stops.every(stop=>stop===1);
  el('game').hidden=won;el('result').hidden=!won;
  renderMap(arrivals);
  const score=minutes+' min';
  el('settings').hidden=won;
  if(won){
    const isFastest=minutes===puzzle.fastestTime;
    el('result').dataset.outcome=isFastest?'fastest':'challenge';
    el('arrival').textContent='Summit · '+names.length+' of '+names.length+' guests arrived';
    el('score').textContent=score;
    el('finish').textContent=isFastest?'Fastest time!':'Can you beat '+score+'?';
    el('replay').textContent=isFastest?'Ride again':'Try again';
    void saveBest();
    el('finish').focus();
    el('status').textContent=el('arrival').textContent+'. '+score+'. '+el('finish').textContent;
    return;
  }
  const rules=puzzle.pairingRules;
  el('pairing-rules').hidden=!rules.length;
  el('platform').textContent=stations[car]+' platform';el('metrics').textContent=score;
  el('objective').style.visibility=history.length?'hidden':'visible';
  el('progress').hidden=!history.length;
  el('progress').textContent='Summit · '+stops.filter(stop=>stop===1).length+' of '+names.length;
  el('people').classList.toggle('first-board',!hasBoarded);
  el('platform-board').dataset.station=stations[car].toLowerCase();
  el('reset').hidden=!history.length;
  const missing=driver()===undefined;
  const violations=violatedRules(puzzle,stops,car,aboard);
  const conflict=violations.length>0;
  el('driver-state').textContent=missing&&aboard.length&&!conflict?'× Driver needed':'';
  const ride='Ride '+(car?'down':'up')+(aboard.length?' · '+rideTime()+' min':'');
  el('depart').disabled=missing||Boolean(conflict);
  el('depart').textContent=ride;
  el('undo').disabled=!history.length;
  el('people').replaceChildren();el('seats').replaceChildren();
  fillPlatform(el('people'),stops,car,aboard);
  for(let seat=0;seat<2;seat++){
    if(seat<aboard.length){
      const guest=aboard[seat];
      const tile=person(guest,true);
      if(puzzle.rideTimes[guest]===rideTime())tile.classList.add('sets-ride-time');
      el('seats').append(tile);
    }
    else{const empty=document.createElement('div');empty.className='empty';empty.innerHTML='<i class="seat-icon" aria-hidden="true"></i>'+(history.length?'':' Empty seat');empty.setAttribute('aria-label','Empty seat');el('seats').append(empty)}
  }
  const options=[];
  if(conflict&&aboard.length===1){
    stops.forEach((stop,i)=>{
      if(stop!==car||aboard.includes(i))return;
      const riders=[...aboard,i];
      if(driver(riders)!==undefined&&!pairingViolation(riders))options.push(i);
    });
  }
  // Preserve the puzzle when only one guest can complete the ride.
  const hints=options.length>1?options:[];
  for(const i of hints){
    const tile=el('people').querySelector('[data-person="'+i+'"]');
    tile.classList.add('can-board');
    tile.setAttribute('aria-label',tile.getAttribute('aria-label')+'. Can complete this ride.');
  }
  const companionRequired=hints.length>0&&hints.length===el('people').querySelectorAll('button').length;
  if(companionRequired){
    const prompt='Take '+options.map(i=>names[i]).join(' or ')+' with '+names[aboard[0]]+'.';
    const seat=el('seats').querySelector('.empty');
    seat.textContent=prompt;
    seat.setAttribute('aria-label',prompt);
    seat.classList.add('required-seat');
  }
  const showConflict=Boolean(conflict)&&options.length===0;
  const places={car:'in the car',platform:'at the '+stations[car].toLowerCase(),destination:'at the '+stations[1-car].toLowerCase()};
  const rows=rules.map(rule=>{
    const active=violations.some(v=>v.rule===rule);
    const row=document.createElement('li');
    const mark=document.createElement('span');
    mark.setAttribute('aria-hidden','true');
    mark.textContent=showConflict&&active?'×':'•';
    row.classList.toggle('blocked',showConflict&&active);
    row.classList.toggle('required-rule',companionRequired&&active);
    row.append(mark,rule.pair.map(i=>names[i]).join(' and ')+' can’t be together without '+names[rule.mustBeWith]+'.');
    return row;
  });
  el('pairing-rules').replaceChildren(...rows);
  const platformWarnings=[],carWarnings=[];
  if(showConflict){
    for(const {rule,place} of violations){
      const message=rule.pair.map(i=>names[i]).join(' and ')+' can’t be together '+places[place]+' without '+names[rule.mustBeWith]+'.';
      (place==='platform'?platformWarnings:carWarnings).push(message);
      const group=el(place==='platform'?'people':'seats');
      for(const i of rule.pair)group.querySelector('[data-person="'+i+'"]')?.classList.add('risk');
    }
  }
  el('platform-warning').textContent=platformWarnings.join(' ');
  el('car-warning').textContent=carWarnings.join(' ');
  const warning=[...platformWarnings,...carWarnings].join(' ');
  el('feedback').textContent=message;
  if(focusId!==null)document.querySelector('[data-person="'+focusId+'"]').focus({preventScroll:true});
  el('status').textContent=[message||stations[car]+' platform.',score,aboard.length?'In car: '+aboard.map(i=>names[i]).join(' and ')+'.':'Car empty.',warning,hints.length?'Board '+hints.map(i=>names[i]).join(' or ')+' to complete the ride.':'',el('driver-state').textContent,ride].filter(Boolean).join(' ');
}
el('depart').onclick=async ()=>{
  if(el('game').inert||driver()===undefined||pairingViolation())return;
  el('game').inert=true;
  el('settings').open=false;
  el('settings').inert=true;
  el('ride-time-help').open=false;
  const destination=1-car;
  el('status').textContent='Riding to the '+stations[destination]+'.';
  el('map').classList.toggle('up',destination===1);
  const travel=el('lift').getAnimations();
  const travelSeconds=Math.max(0,...travel.map(animation=>Number(animation.effect.getComputedTiming().endTime)))/1000;
  if(travelSeconds>0)playCue('depart',travelSeconds);
  const locations=stops.map((stop,i)=>aboard.includes(i)?destination:stop);
  await Promise.allSettled(travel.map(animation=>animation.finished));
  playCue(locations.every(stop=>stop===1)?'summit':'arrive');
  history.push({stops:[...stops],car,minutes,riders:[...aboard]});
  const arrivals=aboard;
  minutes+=rideTime();
  stops=locations;car=destination;aboard=[];
  el('game').inert=false;
  el('settings').inert=false;
  render('',null,arrivals);
  if(!el('game').hidden)el('people').querySelector('button')?.focus({preventScroll:true});
};
function undo(){
  const last=history.pop();if(!last)return;
  stops=last.stops;car=last.car;minutes=last.minutes;aboard=[];render();
  el('people').querySelector('button')?.focus({preventScroll:true});
}
el('puzzle').onchange=resetGame;
el('undo').onclick=undo;el('reset').onclick=resetGame;
el('replay').onclick=()=>{try{localStorage.removeItem(loginResultKey)}catch{} resetGame();document.querySelector('[data-person]').focus()};
const loginResultKey='lift-login-finish:'+context?.postId;
resetGame();
// Reddit can recreate the expanded view after sign-in. Restore only a verified finish.
if(context?.postId){
  try{
    const saved=JSON.parse(localStorage.getItem(loginResultKey));
    const total=saved && finishScore(saved.stageId,saved.moves);
    const index=saved ? stageIds.indexOf(saved.stageId) : -1;
    if(typeof total==='number' && Date.now()-saved.time<3600000 &&
       (fixedIndex<0||fixedIndex===index)){
      el('puzzle').value=String(index);
      resetGame();
      history=saved.moves.map(riders=>({riders}));
      minutes=total;car=1;stops=names.map(()=>1);resultId=saved.id;
      render();
    }
    if(context.userId)localStorage.removeItem(loginResultKey);
  }catch{ /* Storage can be unavailable in embedded views. */ }
}

document.addEventListener('pointerdown',event=>{
  if(!el('settings').contains(event.target))el('settings').open=false;
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&el('settings').open){
    el('settings').open=false;
    el('settings').querySelector('summary').focus();
  }
});

function updateCommentDestination(){
  el('share-destination').textContent=el('share-note').value.trim()
    ?'Your message and score will appear in the post comments.'
    :'Your score will appear in the pinned score thread.';
}
el('share-note').oninput=updateCommentDestination;
el('open-share').onclick=()=>{
  if(!context?.userId){
    try{
      localStorage.setItem(loginResultKey,JSON.stringify({stageId:stageIds[puzzles.indexOf(puzzle)],moves:history.map(trip=>trip.riders),time:Date.now(),id:resultId}));
    }catch{ /* Sign-in is still available if storage is disabled. */ }
    showLoginPrompt();
    return;
  }
  el('share-preview').textContent=scoreText(stageIds[puzzles.indexOf(puzzle)],minutes);
  updateCommentDestination();
  el('share-form').hidden=false;
  el('open-share').hidden=true;
  el('share-preview').focus();
};
el('cancel-share').onclick=()=>{
  el('share-form').hidden=true;
  el('open-share').hidden=false;
  el('share-status').textContent='';
  el('open-share').focus();
};
el('post-score').onclick=async event=>{
  const id=resultId;
  const body=JSON.stringify({id,stageId:stageIds[puzzles.indexOf(puzzle)],moves:history.map(trip=>trip.riders),note:el('share-note').value.trim()});
  el('post-score').disabled=true;
  el('cancel-share').disabled=true;
  el('share-status').textContent='';
  try{
    if(!await canRunAsUser(event)){throw new Error('Allow Reddit to post your score to share it.')}
    if(id!==resultId)return;
    const response=await fetch('/api/score-comment',{method:'POST',headers:{'Content-Type':'application/json'},body});
    if(!response.ok)throw new Error('Could not share your score. Try again.');
    if(id===resultId){el('share-form').hidden=true;el('share-status').textContent='Score posted.'}
  }catch(error){
    if(id===resultId){el('share-status').textContent=error.message;el('post-score').disabled=false}
  }finally{el('cancel-share').disabled=false}
};
