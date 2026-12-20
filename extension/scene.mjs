// A small, deterministic landscape rendered offline at the panel's own aspect ratio.
// Cache the last painting so changing a control doesn't redraw thousands of needles.
let painting,observer;
const wideHero=()=>document.body.classList.contains("home");
export function mountScene() {
  observer?.disconnect();
  const canvas=document.querySelector('canvas.landscape');
  if(!canvas) return;
  const draw=()=>{
    if(!canvas.clientWidth) return;
    const density=Math.min(2,Math.max(1.5,devicePixelRatio));
    const w=canvas.width=Math.round(canvas.clientWidth*density), h=canvas.height=Math.round(canvas.clientHeight*density);
    if(painting?.width!==w || painting.height!==h) {
      painting=document.createElement('canvas');
      painting.width=w;painting.height=h;
      paint(painting,w/h);
    }
    canvas.getContext('2d').drawImage(painting,0,0);
  };
  observer=new ResizeObserver(draw);observer.observe(canvas);draw();
}
function paint(canvas,ratio){
  const c=canvas.getContext('2d'), H=250,W=ratio*H,scale=canvas.height/H;
  c.scale(scale,scale);
  let seed=131321;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const x=f=>f*W;
  const fill=(color,l=0,t=0,w=W,h=H)=>{c.fillStyle=color;c.fillRect(l,t,w,h);};
  function grad(g,colors){colors.forEach(([at,col])=>g.addColorStop(at,col));return g;}
  const vertical=(y1,y2,...colors)=>grad(c.createLinearGradient(0,y1,0,y2),colors);
  const horiz=(...colors)=>grad(c.createLinearGradient(0,0,W,0),colors);
  const glow=(x,y,r,...stops)=>grad(c.createRadialGradient(x,y,0,x,y,r),stops);
  const ellipse=(xx,y,w,h,color)=>{c.beginPath();c.ellipse(xx,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();};
  function shape(pts,col){
    c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1)) c.lineTo(...p);
    c.closePath();c.fillStyle=col;c.fill();
  }
  const compact=ratio<2.8,S=x(wideHero()?(ratio<1.24?.77:.558):(compact?.776:.707)),Y=wideHero()?86:91,water=169;
  fill(vertical(0,170,[0,'#a8a6f1'],[.32,'#dfc6f4'],[.7,'#ffd3d9'],[1,'#ffb998']));
  fill(glow(S,Y,W*.36,[0,'#ffe9b8'],[.27,'#ffd4becc'],[.54,'#ffc4c086'],[1,'#fec0d100']));
  // Fine cloud ribbons
  for(let i=0;i<34;i++){
    const l=rand()*W,y=9+rand()*109,b=18+rand()*80;
    const pts=[[l-b,y]];
    for(let j=0;j<=16;j++)pts.push([l+(j/8-1)*b,y-Math.sin(j/16*Math.PI)*(1.2+rand()*2.2)]);
    pts.push([l+b,y],[l,y+.42]);shape(pts,'rgba(255,244,234,'+(.085+rand()*.29)+')');
  }
  fill(glow(S,Y,82,[0,'#fffada'],[.43,'#fff1c39c'],[1,'#ffdcac00']));
  ellipse(S,Y,32,32,'#fffadc');
  // Irregular mountain skylines with a mixture of large and small ridges.
  function ridge(points,rough=1){
    const p=points.map(([a,b])=>[x(a),b]),arr=[p[0]];
    function segment(a,b,amp){
      if(b[0]-a[0]<1.4) {arr.push(b);return;}
      const t=.32+rand()*.36;
      const m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+(rand()-.5)*amp];
      segment(a,m,amp*.63); segment(m,b,amp*.63);
    }
    for(let i=1;i<p.length;i++)segment(p[i-1],p[i],Math.min(17,(p[i][0]-p[i-1][0])*.25)*rough);
    return arr;
  }
  function mountain(points,rough,color,base=water){
    const path=ridge(points,rough);
    shape([...path,[path.at(-1)[0],base],[path[0][0],base]],color);
    return path;
  }
  mountain([[0,94],[.30,103],[.38,70],[.415,83],[.44,75],[.50,115],[.564,74],[.59,83],[.626,106],[.65,98],[.68,117],[.72,124],[.758,100],[.772,104],[.808,77],[.832,89],[.873,59],[.94,88],[1,40]],1.35,
    vertical(56,167,[0,'#aa8ace'],[.52,'#d099c4'],[1,'#ffc7bb']));
  mountain([[0,81],[.36,88],[.418,113],[.48,89],[.565,126],[.60,119],[.638,137],[.676,119],[.705,128],[.74,118],[.753,122],[.78,106],[.817,114],[.868,82],[.914,86],[.97,52],[1,65]],.9,
    vertical(73,168,[0,'#9678c8'],[.6,'#b087c9'],[1,'#f1afc6']));
  mountain([[0,66],[.315,60],[.393,112],[.44,106],[.531,138],[.6,129],[.68,150],[.738,139],[.796,120],[.814,126],[.878,100],[.904,80],[.95,84],[1,53]],.8,
    vertical(80,169,[0,'#715cb4'],[.66,'#9178c8'],[1,'#cf9bce']));
  fill(glow(S,140,159,[0,'#ffcaad96'],[1,'#ffc3ba00']));
  fill(vertical(water,H,[0,'#ffd5ca'],[.35,'#ebbad4'],[1,'#9081d5']),0,water,W,H-water);
  fill(horiz([0,'#7466dc'],[S/W-.16,'#a691de8c'],[S/W,'#fff2bb82'],[S/W+.20,'#a082d5ae'],[1,'#7164bc']),0,water,W,H-water);
  for(let i=0;i<540;i++){
    const y=rand()*(H-water),xx=x(rand()),l=2+rand()*(18+y*.2);
    fill(rand()>.5?'#fff5ff48':'#8666ae30',xx,water+y,l,.15+rand()*.65);
  }
  for(let i=0;i<92;i++){
    const dy=(rand()**1.5)*78;
    fill('rgba(255,250,195,'+(.9-dy/100)+')',S+(rand()-.5)*(28+.94*dy)-10,water+dy,rand()*25,.35+rand()*.9);
  }
  function pine(px,py,h,col){
    const half=h*(.093+rand()*.077);
    const pts=[[px,py-h]];
    for(const dir of [1,-1]){
      const arm=[];
      for(let j=1;j<=16;j++){
        const d=j/17,w=half*(.08+d*.94)*(.54+rand()*.65),yy=py-h+h*d*.90;
        arm.push([px+dir*w*.24,yy-h*.085],[px+dir*w*.84,yy-h*.027],[px+dir*w*.65,yy-h*.031],[px+dir*w,yy],[px+dir*w*.28,yy-h*.022]);
      }
      if(dir===1) pts.push(...arm,[px+h*.013,py+1],[px-h*.013,py+1]);else pts.push(...arm.reverse());
    }
    shape(pts,col);
  }
  function coast(pts,base,col,height,step){
    const path=mountain(pts,.45,col,base);
    let next=0;
    for(const [xx,y] of path){
      if(xx<next) continue;
      const h=height*(.13+rand()**2)*Math.min(1,(base-y)/14);
      if(h>2) pine(xx,y+2,h,col);
      next=xx+step*(.5+rand());
    }
    if(base<H) {
      for(let i=0;i<9;i++){
        const len=(path.at(-1)[0]-path[0][0])*(.82+rand()*.19);
        fill(col,pts[0][0]===0?0:W-len,base+rand()*4,len,.5);
      }
    }
  }
  coast([[0,110],[.39,110],[.47,131],[.53,144],[.57,157],[.625,166],[.665,169]],170,'#8f79c4',7,1.3);
  coast([[.73,171],[.79,149],[.83,144],[.87,126],[.92,119],[1,83]],172,'#8066b8',8,1.5);
  coast([[0,98],[.3,112],[.415,157],[.50,167],[.524,172],[.59,183]],184,'#6b59ad',14,1.8);
  coast([[.77,188],[.83,167],[.87,159],[.91,140],[.94,129],[1,92]],188,'#584895',18,2.4);
  coast([[0,130],[.35,149],[.424,178],[.467,201],[.548,215]],215,'#514593',32,3.8);
  coast([[.764,225],[.81,208],[.85,203],[.885,181],[.93,165],[1,141]],225,'#42367e',36,4.2);
  coast([[0,134],[.365,194],[.429,218],[.50,232],[.555,249],[.61,254]],255,'#3b326e',52,6);
  coast([[.676,253],[.745,243],[.8,235],[.875,212],[.92,193],[1,169]],255,'#29265e',53,5);
  for(const [a,b,h] of [[.85,224,45],[.874,223,72],[.9,220,117],[.932,205,93],[.963,198,150],[.997,190,126],[.815,237,43]]){
    pine(x(a),b,h*(compact?.63:1),'#29265e');
  }
  for(const [a,b,k] of [[.545,48,1.04],[.568,57,.67],[.586,42,.61],[.799,63,.56],[.812,56,.41]]){
    c.save();c.translate(x(a),b);c.scale(k,k);c.rotate(-.16);
    c.fillStyle='#50437d';c.beginPath();c.moveTo(-8,-3.6);c.quadraticCurveTo(-3,-3.4,0,0);c.quadraticCurveTo(3,-4.5,8,-4);c.quadraticCurveTo(3,-2.6,0,2.6);c.quadraticCurveTo(-3,-1.8,-8,-3.6);c.fill();c.restore();
  }
  if(wideHero()){if(ratio>=1.24)fill(horiz([0,"#f5f4ff"],[.235,"#f1effffe"],[.394,"#f1edffc7"],[.62,"#efeaff00"]));}else fill(horiz([0,'#f0eeff'],[compact?.31:.18,'#eeebfffd'],[compact?.54:.32,'#eee9ffe6'],[compact?.79:.54,'#f6ecff00']));
  // Very fine dither softens the layers of twilight.
  const pixels=c.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<pixels.data.length;i+=4){
    const n=(rand()-.5)*6;
    pixels.data[i]+=n;pixels.data[i+1]+=n;pixels.data[i+2]+=n;
  }
  c.putImageData(pixels,0,0);
}
