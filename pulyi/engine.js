/* 만세력 엔진: 생년월일시 → 사주 원국·오행 세력·십신·대운
   절기와 음력은 표가 아니라 태양·달의 위치를 직접 계산한다 (VSOP87 / Meeus 식). */
const Saju = (() => {
const R = Math.PI/180, mod = (a,n) => ((a%n)+n)%n;
const STEMS='甲乙丙丁戊己庚辛壬癸', BRANCHES='子丑寅卯辰巳午未申酉戌亥';
const STEM_KO='갑을병정무기경신임계', BRANCH_KO='자축인묘진사오미신유술해';
const ELEMENTS='木火土金水';
const stemEl = s => s>>1;                       // 0목 1화 2토 3금 4수
const branchEl = [4,2,0,0,2,1,1,2,3,3,2,4];
// 지장간 [천간, 날수]: 여기 → 중기 → 정기
const HIDDEN=[[[8,10],[9,20]],[[9,9],[7,3],[5,18]],[[4,7],[2,7],[0,16]],[[0,10],[1,20]],
 [[1,9],[9,3],[4,18]],[[4,7],[6,7],[2,16]],[[2,10],[5,9],[3,11]],[[3,9],[1,3],[5,18]],
 [[4,7],[8,7],[6,16]],[[6,10],[7,20]],[[7,9],[3,3],[4,18]],[[4,7],[0,7],[8,16]]];
const GODS=['비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인'];
const TERMS=['입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설','소한'];

/* ---------- 천문 계산 ---------- */
const L0=[[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],[3497,2.7441,5753.3849],[3418,2.8289,3.5231],[3136,3.6277,77713.7715],[2676,4.4181,7860.4194],[2343,6.1352,3930.2097],[1324,.7425,11506.7698],[1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,.067],[317,5.849,11790.629],[284,1.899,796.298],[271,.315,10977.079],[243,.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,.645,.98],[103,.636,4694.003],[102,.976,15720.839]];
const L1=[[628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],[425,1.59,3.523],[119,5.796,26.298],[109,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42]];
const L2=[[52919,0,0],[8720,1.0721,6283.0758],[309,.867,12566.152]];
const ser=(t,x)=>t.reduce((s,[a,b,c])=>s+a*Math.cos(b+c*x),0);
const DT=[[1900,-3],[1910,10],[1920,21],[1930,24],[1940,24],[1950,29],[1960,33],[1970,40],[1980,51],[1990,57],[2000,64],[2010,66],[2020,69],[2060,80]];
function deltaT(jd){ const y=2000+(jd-2451545)/365.25; let i=0; while(i<DT.length-2&&DT[i+1][0]<y)i++;
  const [a,p]=DT[i],[b,q]=DT[i+1]; return (p+(q-p)*(y-a)/(b-a))/86400; }
function sunLon(jdUT){ const x=(jdUT+deltaT(jdUT)-2451545)/365250, T=x*10;
  const L=(ser(L0,x)+ser(L1,x)*x+ser(L2,x)*x*x)/1e8/R+180;
  const om=(125.04452-1934.136261*T)*R, l=(280.4665+36000.7698*T)*R, lm=(218.3165+481267.8813*T)*R;
  const nut=-17.2*Math.sin(om)-1.32*Math.sin(2*l)-.23*Math.sin(2*lm)+.21*Math.sin(2*om);
  const M=(357.529+35999.05*T)*R, r=1.00014-.01671*Math.cos(M)-.00014*Math.cos(2*M);
  return mod(L+(nut-.09-20.4898/r)/3600,360); }
function sunAt(deg,guess){ let j=guess; for(let i=0;i<6;i++) j+=(mod(deg-sunLon(j)+180,360)-180)*365.2422/360; return j; }
function newMoon(k){ const T=k/1236.85,E=1-.002516*T-.0000074*T*T;
  const M=(2.5534+29.1053567*k-.0000014*T*T)*R, P=(201.5643+385.81693528*k+.0107582*T*T)*R,
        F=(160.7108+390.67050284*k-.0016118*T*T)*R, O=(124.7746-1.56375588*k+.0020672*T*T)*R, s=Math.sin;
  let j=2451550.09766+29.530588861*k+.00015437*T*T
   -.4072*s(P)+.17241*E*s(M)+.01608*s(2*P)+.01039*s(2*F)+.00739*E*s(P-M)-.00514*E*s(P+M)+.00208*E*E*s(2*M)
   -.00111*s(P-2*F)-.00057*s(P+2*F)+.00056*E*s(2*P+M)-.00042*s(3*P)+.00042*E*s(M+2*F)+.00038*E*s(M-2*F)
   -.00024*E*s(2*P-M)-.00017*s(O)-.00007*s(P+2*M)+.00004*s(2*P-2*F)+.00004*s(3*M)+.00003*s(P+M-2*F)+.00003*s(2*P+2*F)
   -.00003*s(P+M+2*F)+.00003*s(P-M+2*F);
  for(const [a,b,c] of [[299.77,.107408,325],[251.88,.016321,165],[251.83,26.651886,164],[349.42,36.412478,126],[84.66,18.206239,110],[141.74,53.303771,62],[207.14,2.453732,60],[154.84,7.30686,56],[34.52,27.261239,47],[207.19,.121824,42],[291.34,1.844379,40],[161.72,24.198154,37],[239.56,25.513099,35],[331.55,3.592518,23]]) j+=c*1e-6*s((a+b*k)*R);
  return j-deltaT(j); }

/* ---------- 날짜 ---------- */
const jdn=(y,m,d)=>Math.round(Date.UTC(y,m-1,d)/864e5)+2440588;
const fromJdn=n=>{const t=new Date((n-2440588)*864e5);return{y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()};};
const jd2ms=j=>(j-2440587.5)*864e5, ms2jd=m=>m/864e5+2440587.5;
// 한국 표준시의 역사(1954~61년 UTC+8:30, 서머타임)는 브라우저 시간대 자료를 쓴다
const fmt=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
function offset(ms){ const p={}; for(const x of fmt.formatToParts(ms)) p[x.type]=+x.value;
  return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ms/1000)*1000)/6e4); } // 분
function toUTC(y,m,d,h,mi){ const L=Date.UTC(y,m-1,d,h,mi); let u=L-540*6e4; for(let i=0;i<3;i++) u=L-offset(u)*6e4; return u; }

/* ---------- 음력 ---------- */
const civil=jd=>{ const o=(jd>=2434822.5&&jd<2437521.5)?8.5:9; return Math.floor(jd+o/24+.5); };
const cache={};
function sui(Y){ // 음력 (Y-1)년 11월 ~ Y년 10월
  if(cache[Y]) return cache[Y];
  const solst=y=>civil(sunAt(270,ms2jd(Date.UTC(y,11,22))));
  const m11=y=>{ const s=solst(y); let k=Math.round((y+.97-2000)*12.3685)+2; while(civil(newMoon(k))>s)k--; return k; };
  const a=m11(Y-1), b=m11(Y), n=b-a, st=[]; for(let i=0;i<=n;i++) st.push(civil(newMoon(a+i)));
  const base=ms2jd(Date.UTC(Y-1,11,22)), z=[]; for(let i=0;i<=13;i++) z.push(civil(sunAt(mod(270+30*i,360),base+i*30.44)));
  const out=[]; let no=11, leapUsed=n<13;
  for(let i=0;i<n;i++){ let leap=false;
    if(!leapUsed && i>0 && !z.some(t=>t>=st[i]&&t<st[i+1])){ leap=true; leapUsed=true; }
    if(i>0&&!leap) no=no%12+1;
    out.push({m:no,leap,start:st[i],len:st[i+1]-st[i]}); }
  return cache[Y]=out; }
function lunarYear(Y){ const a=sui(Y), b=sui(Y+1), i=a.findIndex(x=>x.m===1&&!x.leap), j=b.findIndex(x=>x.m===1&&!x.leap);
  return a.slice(i).concat(b.slice(0,j)); }
function lunarToSolar(y,m,d,leap){ const x=lunarYear(y).find(x=>x.m===m&&x.leap===!!leap);
  if(!x) throw Error(`음력 ${y}년에는 ${leap?'윤':''}${m}월이 없습니다.`);
  if(d<1||d>x.len) throw Error(`음력 ${y}년 ${leap?'윤':''}${m}월은 ${x.len}일까지 있습니다.`);
  return fromJdn(x.start+d-1); }
function solarToLunar(y,m,d){ const n=jdn(y,m,d);
  for(const Y of [y,y-1]) for(const x of lunarYear(Y)) if(n>=x.start&&n<x.start+x.len) return{y:Y,m:x.m,d:n-x.start+1,leap:x.leap}; }

/* ---------- 사주 ---------- */
const god=(me,s)=>mod(stemEl(s)-stemEl(me),5)*2+((me^s)&1);
const gz=i=>({s:i%10,b:i%12});
const mainStem=b=>HIDDEN[b][HIDDEN[b].length-1][0];
const yearPillar=y=>gz(mod(y-4,60));

/* ---------- 글자끼리의 관계 ----------
   기둥 배열(연월일시, 운을 덧붙이면 4번 자리)에서 천간합·육합·삼합·반합·충·형을 찾는다.
   반합은 왕지(子午卯酉)가 낀 것만, 寅申·丑未는 세 글자가 다 모인 삼형이 아니면 충으로만 본다. */
function links(ps){
  const out=[], at=ps.map((p,i)=>i).filter(i=>ps[i]), B=i=>ps[i].b, pairs=[];
  at.forEach((i,k)=>at.slice(k+1).forEach(j=>pairs.push([i,j])));
  const add=(type,pos,x={})=>out.push({type,pos,...x}), who=set=>at.filter(i=>set.includes(B(i))), full=set=>set.every(b=>at.some(i=>B(i)===b));
  for(const [i,j] of pairs){ const a=ps[i].s,b=ps[j].s; if(Math.abs(a-b)===5) add('천간합',[i,j],{stem:true,el:(Math.min(a,b)+2)%5}); }
  const tri=[[8,0,4],[5,9,1],[2,6,10],[11,3,7]], triEl=[4,3,1,0];
  tri.forEach((t,k)=>{ if(full(t)) add('삼합',who(t),{el:triEl[k]});
    else for(const [i,j] of pairs) if(B(i)!==B(j)&&t.includes(B(i))&&t.includes(B(j))&&[B(i),B(j)].includes(t[1])) add('반합',[i,j],{el:triEl[k]}); });
  const tx=[[2,5,8],[1,10,7]].map(t=>{ const f=full(t); if(f) add('삼형',who(t)); return [t,f]; });
  for(const [i,j] of pairs){ const a=B(i),b=B(j);
    if((a+b)%12===1) add('육합',[i,j]);
    if((a+6)%12===b) add('충',[i,j]);
    if((a===0&&b===3)||(a===3&&b===0)) add('형',[i,j]);
    if(a===b&&[4,6,9,11].includes(a)) add('자형',[i,j]);
    for(const [t,f] of tx) if(!f&&a!==b&&t.includes(a)&&t.includes(b)&&(a+6)%12!==b) add('형',[i,j]); }
  return out; }

/* o: {y,m,d, h,mi | h:null, lunar, leap, male, lon(경도|null), yaja} */
function build(o){
  const {y,m,d}=o.lunar?lunarToSolar(o.y,o.m,o.d,o.leap):o;
  const chk=fromJdn(jdn(y,m,d)); if(chk.m!==m||chk.d!==d) throw Error('달력에 없는 날짜입니다. 월과 일을 확인해 주세요.');
  const known=o.h!=null, ut=toUTC(y,m,d,known?o.h:12,known?o.mi:0), jd=ms2jd(ut), off=offset(ut);
  // 지역 평균태양시. 보정하지 않으면 서머타임만 되돌린 표준시
  const dst=(off===570||off===600)?60:0, solarMin=o.lon!=null?o.lon*4:off-dst;
  const t=new Date(known?ut+Math.round(solarMin)*6e4:Date.UTC(y,m-1,d,12));
  const hh=t.getUTCHours(), mm=t.getUTCMinutes();
  // 연·월: 절기 시각 기준
  const lon=sunLon(jd), mi=Math.floor(mod(lon-315,360)/30);
  const sy=(m<=2&&mi>=10)?y-1:y, yp=yearPillar(sy);
  const mp={s:(yp.s%5*2+2+mi)%10,b:(mi+2)%12};
  // 일: 자시(23시)부터 다음 날. 야자시를 쓰면 자정부터
  let n=jdn(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate());
  const late=known&&hh===23; if(late&&!o.yaja) n++;
  const dp=gz(mod(n+49,60));
  let hp=null; if(known){ const b=Math.floor((hh+1)/2)%12, ds=(late&&o.yaja)?dp.s+1:dp.s; hp={s:(ds%5*2+b)%10,b}; }
  const pillars=[yp,mp,dp,hp], me=dp.s;
  // 오행 세력: 월지 비중을 가장 크게, 지지는 지장간 날수로 나눔
  const WS=[.8,1,1,1], WB=[.8,2.5,1.3,1], pow=[0,0,0,0,0], count=[0,0,0,0,0], grp=[0,0,0,0,0], gp=Array(10).fill(0);
  pillars.forEach((p,i)=>{ if(!p) return; count[stemEl(p.s)]++; count[branchEl[p.b]]++;
    const add=(s,w,self)=>{ pow[stemEl(s)]+=w; if(!self){ grp[god(me,s)>>1]+=w; gp[god(me,s)]+=w; } };
    add(p.s,WS[i],i===2); for(const [s,k] of HIDDEN[p.b]) add(s,WB[i]*k/30); });
  const pct=a=>{const t=a.reduce((x,y)=>x+y);return a.map(x=>x/t*100);};
  const power=pct(pow), groups=pct(grp), gods=pct(gp), support=groups[0]+groups[4];
  const strength=support>=48?'strong':support<36?'weak':'even';
  // 도움 되는 오행: 조후(계절) 먼저, 다음 억부(강약)
  let help,why; const e=stemEl(me), least=a=>a.reduce((x,y)=>groups[y]<groups[x]?y:x);
  if([11,0,1].includes(mp.b)&&power[1]<15){help=1;why='cold';}
  else if([5,6,7].includes(mp.b)&&power[4]<15){help=4;why='hot';}
  else { const g=strength==='strong'?least([1,2,3]):strength==='weak'?least([4,0]):least([0,1,2,3,4]); help=(e+g)%5; why=strength; }
  // 대운
  const fwd=(yp.s%2===0)===!!o.male, seg=315+30*mi, est=mod(lon-seg,360)*365.2422/360;
  const prev=sunAt(mod(seg,360),jd-est), next=sunAt(mod(seg+30,360),jd-est+30.44);
  const startAge=(fwd?next-jd:jd-prev)/3, m60=[...Array(60).keys()].find(i=>i%10===mp.s&&i%12===mp.b);
  const birthYear=y+(jdn(y,m,d)-jdn(y,1,1))/365.25;
  const luck=[...Array(9)].map((_,i)=>({...gz(mod(m60+(fwd?i+1:-i-1),60)),from:Math.floor(birthYear+startAge+i*10),age:Math.floor(startAge+i*10)}));
  // 경계에 걸리는 입력은 알려 준다
  const notes=[], minute=hh*60+mm, toEdge=mod(minute-60,120), near=Math.min(toEdge,120-toEdge);
  if(known&&near<=10) notes.push(`태어난 시각이 두 시(時)의 경계에서 ${near}분 거리입니다. 시각이 조금만 달라도 시주${hh>=22&&!o.yaja?'와 일주':''}가 바뀔 수 있으니 앞뒤 시간으로도 확인해 보세요.`);
  for(const [x,i] of [[prev,mi],[next,(mi+1)%12]]){ const dist=Math.abs(x-jd)*24;
    if(dist<(known?2:24)){ const k=new Date(jd2ms(x)); k.setTime(k.getTime()+offset(k.getTime())*6e4);
      if(known||k.getUTCDate()===d) notes.push(`태어난 날에 절기 ${TERMS[i]}(${k.getUTCHours()}시 ${k.getUTCMinutes()}분쯤)이 들어 있어, 그 앞뒤로 월주${i===0?'와 연주(띠)':''}가 달라집니다.`); } }
  if(known&&dst) notes.push('서머타임이 시행되던 때라 시계보다 1시간 이른 시각으로 계산했습니다.');
  if(known&&late) notes.push(o.yaja?'밤 11시 이후 출생이며, 자정에 날이 바뀌는 것(야자시)으로 계산했습니다.':'밤 11시 이후 출생이라 다음 날의 일주로 계산했습니다. 야자시를 쓰는 유파에서는 일주가 달라집니다.');
  if(!known) notes.push('태어난 시간을 몰라 시주를 뺀 여섯 글자로만 풀이했습니다.');
  return {solar:{y,m,d},lunar:solarToLunar(y,m,d),pillars,me,count,power,groups,gods,support,strength,help,why,luck,fwd,notes,known,
    clock:known?`${hh}시 ${String(mm).padStart(2,'0')}분`:null};
}
return {build,links,god,gz,mainStem,yearPillar,stemEl,branchEl,HIDDEN,GODS,STEMS,BRANCHES,STEM_KO,BRANCH_KO,ELEMENTS,TERMS,
  sunAt,sunLon,lunarToSolar,solarToLunar,lunarYear,jdn,fromJdn,jd2ms,ms2jd,offset};
})();
