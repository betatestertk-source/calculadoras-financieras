const $=id=>document.getElementById(id);
const nombres={n:'N',i:'I/A',va:'VA',pmt:'PAGO',vf:'VF'};
let reg,py,ini,flujos,txt,nuevo,acum,op,cpt;
function reset(){reg={n:0,i:0,va:0,pmt:0,vf:0};py=1;ini=0;flujos=[];txt='0';nuevo=true;acum=null;op=null;cpt=false;$('tabla').innerHTML='';pinta('Listo')}
const fmt=(x,d=6)=>x.toLocaleString('es-ES',{maximumFractionDigits:d});
function pinta(msg){
  if(msg!==undefined)$('estado').textContent=msg+` (P/A ${py}, pagos al ${ini?'inicio':'final'}, flujos ${flujos.length})`;
  $('valor').textContent=txt==='Error'?txt:nuevo?fmt(+txt):txt.replace('.',',');
  $('registros').innerHTML=Object.keys(reg).map(k=>`<span>${fmt(reg[k],2)}</span>`).join('');
}
function pon(x,msg){if(!isFinite(x)){txt='Error';msg='Sin solución: revisa datos y signos'}else txt=String(+x.toPrecision(12));nuevo=true;pinta(msg)}
const x=()=>+txt||0;
function ecuacion(r,v){
  if(Math.abs(r)<1e-10)return v.va+v.pmt*v.n+v.vf;
  const g=Math.pow(1+r,v.n);
  return v.va*g+v.pmt*(1+r*ini)*(g-1)/r+v.vf;
}
function raiz(f){
  const p=[-.99,-.9,-.7,-.5,-.3,-.2,-.1,-.05,-.01,0,.001,.005,.01,.02,.03,.05,.08,.12,.2,.3,.5,1,2,5,10];
  for(let k=1;k<p.length;k++){
    let a=p[k-1],b=p[k],fa=f(a),fb=f(b);
    if(fa===0)return a;
    if(fa*fb<=0){for(let j=0;j<100;j++){const m=(a+b)/2,fm=f(m);if(fa*fm<=0)b=m;else{a=m;fa=fm}}return (a+b)/2}
  }
  return NaN;
}
function calcula(k){
  const v={...reg},r=v.i/100/py,g=Math.pow(1+r,v.n),s=Math.abs(r)<1e-10?v.n:(g-1)/r*(1+r*ini);
  let y;
  if(k==='va')y=-(v.vf+v.pmt*s)/g;
  if(k==='vf')y=-(v.va*g+v.pmt*s);
  if(k==='pmt')y=-(v.va*g+v.vf)/s;
  if(k==='i')y=raiz(t=>ecuacion(t,v))*100*py;
  if(k==='n'){
    if(Math.abs(r)<1e-10)y=-(v.va+v.vf)/v.pmt;
    else{const a=v.pmt*(1+r*ini)/r;y=Math.log((a-v.vf)/(v.va+a))/Math.log(1+r)}
  }
  if(isFinite(y))reg[k]=y;
  pon(y,nombres[k]+' calculado');
}
const van=r=>flujos.reduce((s,f,t)=>s+f/Math.pow(1+r,t),0);
function amort(){
  if($('tabla').innerHTML){$('tabla').innerHTML='';return}
  const r=reg.i/100/py,n=Math.round(reg.n);
  if(n<1||n>1200||!reg.va||!reg.pmt)return pinta('Para amortizar necesitas N (1 a 1200), VA y PAGO');
  let s=reg.va,ti=0,h='';
  for(let t=1;t<=n;t++){
    const int=ini&&t===1?0:s*r,cap=-reg.pmt-int;s-=cap;ti+=int;
    h+=`<tr><td>${t}</td><td>${fmt(int,2)}</td><td>${fmt(cap,2)}</td><td>${fmt(Math.abs(s)<.005?0:s,2)}</td></tr>`;
  }
  $('tabla').innerHTML=`<table><tr><th>Periodo</th><th>Interés</th><th>Capital</th><th>Saldo</th></tr>${h}</table>`;
  pinta('Interés total: '+fmt(ti,2));
}
function opera(){
  const b=x();
  return op==='+'?acum+b:op==='−'?acum-b:op==='×'?acum*b:op==='÷'?acum/b:op==='xʸ'?Math.pow(acum,b):b;
}
function tecla(t){
  if(txt==='Error'){txt='0';nuevo=true}
  if(/^\d$/.test(t)){if(nuevo||txt==='0')txt=t;else if(txt==='-0')txt='-'+t;else if(txt.length<15)txt+=t;nuevo=false}
  else if(t===','){if(nuevo){txt='0.';nuevo=false}else if(!txt.includes('.'))txt+='.'}
  else if(t==='±'){txt=txt.startsWith('-')?txt.slice(1):'-'+txt}
  else if(t==='⌫'){if(!nuevo)txt=txt.slice(0,-1);if(!txt||txt==='-')txt='0'}
  else if(t==='C'){txt='0';nuevo=true;acum=op=null;cpt=false;return pinta('Listo')}
  else if(t==='√')return pon(Math.sqrt(x()),'Raíz cuadrada');
  else if(t==='1/x')return pon(1/x(),'Inverso');
  else if(t==='%')return pon(op==='+'||op==='−'?acum*x()/100:x()/100,'Porcentaje');
  else if(t==='='){if(op){const y=opera();acum=op=null;return pon(y,'Resultado')}}
  else{if(op&&!nuevo){const y=opera();pon(y)}acum=x();op=t;nuevo=true;return pinta('Operación '+t)}
  pinta();
}
function accion(a){
  if(a==='reset')return reset();
  if(a==='cpt'){cpt=true;return pinta('Elige qué calcular')}
  cpt=false;
  if(a==='py'){const v=Math.round(x());if(v>0)py=v;nuevo=true;return pinta('Pagos por año guardados')}
  if(a==='bgn'){ini=1-ini;return pinta('Momento del pago cambiado')}
  if(a==='amort')return amort();
  if(a==='cf'){flujos.push(x());nuevo=true;return pinta(`Flujo ${flujos.length-1} guardado`)}
  if(a==='cfx'){flujos=[];return pinta('Flujos borrados')}
  if(flujos.length<2)return pinta('Añade al menos dos flujos');
  if(a==='van')pon(van(reg.i/100/py),'Valor actual neto');
  if(a==='tir')pon(raiz(van)*100*py,'TIR anual en %');
}
for(const k in nombres){
  const b=document.createElement('button');b.className='tvm';b.textContent=nombres[k];
  b.onclick=()=>{if(cpt){cpt=false;calcula(k)}else{reg[k]=x();nuevo=true;pinta(nombres[k]+' guardado')}};
  $('tvm').append(b);
}
['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','±','0',',','=','√','xʸ','1/x'].forEach(t=>{
  const b=document.createElement('button');b.textContent=t;
  if(!/^[\d,±]$/.test(t))b.className='op';
  if(t==='=')b.className='on';
  b.onclick=()=>tecla(t);$('teclas').append(b);
});
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>accion(b.dataset.a));
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target.closest('button,summary')))return;
  const m={'.':',','*':'×','/':'÷','-':'−',Enter:'=',Backspace:'⌫',Escape:'C','^':'xʸ'},t=m[e.key]||e.key;
  if(/^[\d,+−×÷=%⌫C]$|^xʸ$/.test(t)){e.preventDefault();tecla(t)}
});
reset();
