import { puzzles, stageIds, conflictAt, finishScore } from '../shared/rides';
import { scoreText } from '../shared/stages';
import { context, canRunAsUser, showLoginPrompt } from '@devvit/web/client';
import { drawMap, portrait } from './art.js';
'use strict';
const el=id=>document.getElementById(id);
el('puzzle').replaceChildren(...puzzles.map((stage,index)=>new Option(stage.title,String(index))));
const fixedIndex=stageIds.indexOf(context?.postData?.puzzleId);
el('puzzle').hidden=fixedIndex>=0;
const query=new URLSearchParams(location.search).get('puzzle');
const round=stageIds.indexOf(({six:'six-clock-v1',guide:'six-clock-guide-v1'})[query]??query);
el('puzzle').value=String(fixedIndex>=0?fixedIndex:round<0?stageIds.indexOf('six-clock-v1'):round);
let puzzle,names;
const stations=['Valley','Summit'];
drawMap();
const faces=Array.from({length:Math.max(...puzzles.map(stage=>stage.names.length))},(_,i)=>portrait(i));
let stops,car,aboard,minutes,history;
let hasBoarded=false;
let resultId;
const face=i=>'<img alt="" src="'+faces[i]+'">';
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
  el('settings').open=false;el('pace-help').open=false;hasBoarded=false;
  car=0;aboard=[];minutes=0;history=[];render();
}
function tripTime(){
  return Math.max(0,...aboard.map(i=>puzzle.times[i]));
}
function conflictLocation(riders=aboard){return conflictAt(puzzle,stops,car,riders);}
function driver(riders=aboard){
  return riders.find(i=>puzzle.drivers.includes(i));
}
function person(i,onCar){
  const b=document.createElement('button');b.className='person';b.dataset.person=i;
  const isDriver=puzzle.drivers.includes(i);
  const badge=isDriver?'<span class="driver"><span aria-hidden="true">🔑</span> Driver</span>':'';
  b.innerHTML=face(i)+'<span class="identity">'+names[i]+badge+'</span><span class="person-time"><i class="clock" aria-hidden="true"></i>'+puzzle.times[i]+'&#8239;min</span>';
  b.setAttribute('aria-label',(onCar?'Remove ':'Board ')+names[i]+(isDriver?', driver':'')+', '+puzzle.times[i]+' min');
  b.onclick=()=>{
    if(!onCar&&aboard.length===2){render('Both seats are full.',i);return}
    const start=b.querySelector('img').getBoundingClientRect();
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
  el('settings').hidden=won||(fixedIndex>=0&&!history.length);
  if(won){
    const optimal=minutes===puzzle.par;
    el('result').dataset.outcome=optimal?'fastest':'challenge';
    el('arrival').textContent='Summit · '+names.length+' of '+names.length+' guests arrived';
    el('score').textContent=score;
    el('finish').textContent=optimal?'Fastest route found!':'Can you find the faster route?';
    el('replay').textContent=optimal?'Ride again':'Beat '+score;
    void saveBest();
    el('finish').focus();
    el('status').textContent=el('arrival').textContent+'. '+score+'. '+el('finish').textContent;
    return;
  }
  const rule=puzzle.conflict;
  el('guide-rules').hidden=!rule;
  el('platform').textContent=stations[car]+' platform';el('metrics').textContent=score;
  el('objective').style.visibility=history.length?'hidden':'visible';
  el('progress').hidden=!history.length;
  el('progress').textContent='Summit · '+stops.filter(stop=>stop===1).length+' of '+names.length;
  el('people').classList.toggle('first-board',!hasBoarded);
  el('platform-board').dataset.station=stations[car].toLowerCase();
  el('reset').hidden=!history.length;
  const missing=driver()===undefined;
  const conflict=conflictLocation();
  el('driver-state').textContent=missing&&aboard.length&&!conflict?'× Driver needed':'';
  const ride='Ride '+(car?'down':'up')+(aboard.length?' · '+tripTime()+' min':'');
  el('depart').disabled=missing||Boolean(conflict);
  el('depart').textContent=ride;
  el('undo').disabled=!history.length;
  el('people').replaceChildren();el('seats').replaceChildren();
  fillPlatform(el('people'),stops,car,aboard);
  for(let seat=0;seat<2;seat++){
    if(seat<aboard.length){
      const guest=aboard[seat];
      const tile=person(guest,true);
      if(puzzle.times[guest]===tripTime())tile.classList.add('sets-pace');
      el('seats').append(tile);
    }
    else{const empty=document.createElement('div');empty.className='empty';empty.innerHTML='<i class="seat-icon" aria-hidden="true"></i>'+(history.length?'':' Empty seat');empty.setAttribute('aria-label','Empty seat');el('seats').append(empty)}
  }
  const options=[];
  if(conflict&&aboard.length===1){
    stops.forEach((stop,i)=>{
      if(stop!==car||aboard.includes(i))return;
      const riders=[...aboard,i];
      if(driver(riders)!==undefined&&!conflictLocation(riders))options.push(i);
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
  const groupAtConflict=conflict==='car'?aboard:stops.flatMap((stop,i)=>{
    if(conflict==='platform')return stop===car&&!aboard.includes(i)?[i]:[];
    return stop!==car||aboard.includes(i)?[i]:[];
  });
  const affected=rule?[rule.pair[0],...([rule.pair[1],rule.other].filter(i=>groupAtConflict.includes(i)))]:[];
  if(rule){
    const [middle,first]=rule.pair;
    const pairs=rule.other===undefined?[rule.pair]:[[first,middle],[middle,rule.other]];
    const rows=pairs.map(pair=>{
      const row=document.createElement('li');
      const blocked=showConflict&&pair.every(i=>affected.includes(i));
      const mark=document.createElement('span');
      mark.setAttribute('aria-hidden','true');
      mark.textContent=blocked?'×':'•';
      row.classList.toggle('blocked',blocked);
      row.classList.toggle('required-rule',companionRequired&&pair.every(i=>affected.includes(i)));
      row.append(mark,pair.map(i=>names[i]).join(' and ')+' can’t be together without '+names[rule.guard]+'.');
      return row;
    });
    el('guide-rules').replaceChildren(...rows);
  }
  let warning='';
  if(showConflict){
    const companions=affected.slice(1).map(i=>names[i]).join(' or ');
    warning=names[affected[0]]+' can’t be with '+companions+' '+places[conflict]+' without '+names[rule.guard]+'.';
  }
  el('platform-warning').textContent=conflict==='platform'?warning:'';
  el('car-warning').textContent=conflict==='platform'?'':warning;
  if(showConflict){
    const group=el(conflict==='platform'?'people':'seats');
    for(const i of affected)group.querySelector('[data-person="'+i+'"]')?.classList.add('risk');
  }
  el('feedback').textContent=message;
  if(focusId!==null)document.querySelector('[data-person="'+focusId+'"]').focus({preventScroll:true});
  el('status').textContent=[message||stations[car]+' platform.',score,aboard.length?'In car: '+aboard.map(i=>names[i]).join(' and ')+'.':'Car empty.',warning,hints.length?'Board '+hints.map(i=>names[i]).join(' or ')+' to complete the ride.':'',el('driver-state').textContent,ride].filter(Boolean).join(' ');
}
el('depart').onclick=async ()=>{
  if(el('game').inert||driver()===undefined||conflictLocation())return;
  el('game').inert=true;
  el('settings').open=false;
  el('settings').inert=true;
  el('pace-help').open=false;
  const destination=1-car;
  el('status').textContent='Riding to the '+stations[destination]+'.';
  el('map').classList.toggle('up',destination===1);
  const travel=el('lift').getAnimations();
  const locations=stops.map((stop,i)=>aboard.includes(i)?destination:stop);
  await Promise.allSettled(travel.map(animation=>animation.finished));
  history.push({stops:[...stops],car,minutes,riders:[...aboard]});
  const arrivals=aboard;
  minutes+=tripTime();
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
