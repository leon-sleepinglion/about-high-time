const ink='#203943';
function polygon(ctx,points,color){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function disc(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function line(ctx,x,y,x2,y2,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
}
export function drawMap(){
  const c=document.getElementById('scenery').getContext('2d');c.scale(2,2);
  const sky=c.createLinearGradient(0,0,0,206);sky.addColorStop(0,'#cea6aa');sky.addColorStop(.8,'#ffd3a9');
  rect(c,0,0,720,206,sky);disc(c,308,62,28,'#fff1ca');
  const mountain=(x,y,w,h,shade,snow)=>{
    polygon(c,[[x-w,y+h],[x,y],[x+w,y+h]],shade);
    polygon(c,[[x-w*.43,y+h*.43],[x,y],[x+w*.46,y+h*.46],[x+w*.17,y+h*.31],[x+w*.09,y+h*.36],[x-w*.07,y+h*.22]],snow);
  };
  for(const [x,y,w] of [[-12,30,138],[95,55,132],[200,22,145],[358,42,150],[502,10,145],[651,40,200]])mountain(x,y,w,130,'#b19daa','#f4d4ca');
  for(const [x,y,w] of [[20,65,140],[152,47,160],[368,76,170],[464,38,138],[710,14,178]])mountain(x,y,w,140,'#82939b','#e8ded8');
  polygon(c,[[0,123],[90,151],[195,169],[283,154],[385,133],[486,111],[585,63],[720,49],[720,206],[0,206]],'#4d676c');
  polygon(c,[[0,137],[117,165],[247,193],[368,178],[461,146],[572,88],[720,67],[720,206],[0,206]],'#c8d0c5');
  for(let i=0;i<65;i++){
    const x=(i*97)%745-12, base=189+20*Math.sin(x/113)-Math.max(0,x-370)*.34;
    const h=10+(i*17)%23;
    polygon(c,[[x-5,base],[x,base-h],[x+5,base]],'#405a60');rect(c,x-1,base-2,2,4,'#405a60');
  }
  polygon(c,[[0,172],[78,163],[151,181],[241,195],[360,206],[0,206]],'#243e46');
  for(const [x,y] of [[122,124],[569,47]]){
    rect(c,x-2,y,4,33,ink);rect(c,x-12,y-2,24,4,ink);
    rect(c,x+7,y+11,29,18,'#f6e8ca');rect(c,x+9,y+16,20,7,'#526b72');
    polygon(c,[[x+2,y+12],[x+18,y+1],[x+41,y+12]],ink);
  }
  line(c,0,145,720,21,ink,2);line(c,0,140,720,16,ink,1);
  const g=document.getElementById('cabin').getContext('2d');line(g,50,0,50,20,ink,5);
  polygon(g,[[14,18],[85,18],[94,37],[90,73],[78,83],[21,83],[9,72],[6,37]],ink);
  polygon(g,[[16,24],[82,24],[87,37],[84,69],[74,76],[24,76],[14,67],[12,38]],'#e16e44');
  rect(g,18,32,29,24,'#d4e2db');rect(g,53,32,27,24,'#d4e2db');rect(g,20,64,59,3,'#f7cb9a');
}
