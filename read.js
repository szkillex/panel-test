// ゲーム画面の名前の札とHPバーを、パネルの中だけで読む。Claudeに送らないので、すぐに終わる
self.Reader=(()=>{
// 札の色: 相手は赤、自分は紫。閉じた形の大きさは、名前の帯の高さ(h)を1として測る
const RED=(r,g,b)=>r>105&&g<r*.5&&b>r*.32&&b<r*.8,PUR=(r,g,b)=>b>130&&r>g-17&&b>r+45&&b>g*1.45;
const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
function grab(src,W,H){const w=Math.min(1920,W),h=Math.round(H*w/W);cv.width=w;cv.height=h;cx.drawImage(src,0,0,w,h);return{d:cx.getImageData(0,0,w,h).data,w,h}}
// 画面の決まった側で、札の色がいちばん大きくつながっている所を探す
function blob({d,w,h},x0,x1,y0,y1,f){const s=Math.max(2,Math.round(w/480)),gw=Math.floor((x1-x0)/s),gh=Math.floor((y1-y0)/s),M=new Uint8Array(gw*gh);for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=((y0+j*s)*w+x0+i*s)*4;if(f(d[k],d[k+1],d[k+2]))M[j*gw+i]=1}
 const out=[],st=[];for(let p=0;p<M.length;p++)if(M[p]===1){let n=0,a=gw,b=0,t=gh,u=0;st.push(p);M[p]=2;while(st.length){const q=st.pop(),i=q%gw,j=(q-i)/gw;n++;if(i<a)a=i;if(i>b)b=i;if(j<t)t=j;if(j>u)u=j;for(let e=-1;e<2;e++)for(let g=-1;g<2;g++){const I=i+g,J=j+e;if(I>=0&&J>=0&&I<gw&&J<gh&&M[J*gw+I]===1){M[J*gw+I]=2;st.push(J*gw+I)}}}
  const bw=(b-a+1)*s,bh=(u-t+1)*s;if(bw>w*.05&&bw/bh>1.6&&bw/bh<6)out.push({n,x:x0+a*s,y:y0+t*s,w:bw,h:bh})}
 return out.sort((a,b)=>b.n-a.n).slice(0,3)}
function plate(G,b,f){const{d,w,h}=G,at=(x,y)=>{const k=(Math.round(y)*w+Math.round(x))*4;return[d[k],d[k+1],d[k+2]]};
 // 名前の帯の右寄りの縦線で、帯の上下を決める
 const H=[];for(let q=.72;q<.93;q+=.03){const x=Math.round(b.x+b.w*q);let t=-1,e=-9,best=null;for(let y=Math.max(0,b.y-6);y<=Math.min(h-1,b.y+b.h+6);y++){const p=f(...at(x,y));if(p){if(t<0)t=y;e=y}if((y-e>2||y===Math.min(h-1,b.y+b.h+6))&&t>=0){if(!best||e+1-t>best[1]-best[0])best=[t,e+1];t=-1}}if(best)H.push(best)}
 if(H.length<4){Reader._.why=['H',H.length,b];return null};const md=a=>a.sort((x,y)=>x-y)[a.length>>1],t=md(H.map(x=>x[0])),u=md(H.map(x=>x[1])),sh=u-t;if(sh<8){return null};
 // 帯の右端（上から2割の高さ）
 const ry=t+sh*.2;let R=b.x+b.w*.8;while(R<w-3&&(f(...at(R+1,ry))||f(...at(R+2,ry))||f(...at(R+3,ry))))R++;
 // HPバー。帯の下にある、色の付いた横棒
 const sat=p=>Math.max(...p)-Math.min(...p),by=t+sh*1.5,dark=p=>Math.max(...p)<105&&sat(p)<32,fill=p=>Math.max(...p)>140&&sat(p)>70&&p[2]<Math.max(...p)*.56;
 // 選択中は札のふちも緑に光るので、札の幅から棒の始まりの位置を見積もり、いちばん近い色の始まりに合わせる。
 // 絵が大きいと札の左側が途切れて見えるので、その時は帯の高さから見積もる
 const W=sh*4.575,red=f===RED,hpAt=L0=>{let L=-1;for(let x=Math.round(L0-sh*.16);x<=L0+sh*.16;x++)if(x>0&&fill(at(x,by))&&!fill(at(x-1,by))&&fill(at(x+1,by))&&(L<0||Math.abs(x-L0)<Math.abs(L-L0)))L=x;
  if(L<0&&fill(at(L0+2,by))&&fill(at(L0+4,by))){L=Math.round(L0);if(red)while(L>L0-sh*.4&&fill(at(L-1,by)))L--}Reader._.why=['L',L];if(L<0)return null;
  let E=L,miss=0;for(let x=L;x<Math.min(w-1,L+W*1.04);x++){if(fill(at(x,by))){E=x;miss=0}else if(++miss>3)break}
  const FW=(R-L)*(red?1.078:1.066);if(FW<sh*4||FW>sh*5.2){Reader._.why=['FW',FW/sh,L,R];return null}let hp=Math.min(1,(E-L+1)/FW);
  // バーの残りが暗い棒になっていなければ、読み違いとみなす
  if(hp<.97){let n=0,m=0;for(let x=E+4;x<L+FW-3;x++){m++;if(dark(at(x,by)))n++}if(m>3&&n<m*.7){Reader._.why=['tail',n,m,E,L,FW];return null}}return[hp>.985?1:hp,L,E]};
 const q=hpAt(R-(R-b.x)*(red?.63:.619))||hpAt(R-sh*(red?4.24:4.33));let hp=0,L=-1,E=-1;if(q)[hp,L,E]=q;
 else{// 残りがほとんど無い時は、暗い棒だけが見える
  let n=0,m=0;for(let x=R-sh*3.6;x<R-sh*.4;x+=2){m++;if(dark(at(x,by)))n++}if(n<m*.85){Reader._.why=['noL',R,sh,t,Reader._.why];return null}}
 // 名前の白い字を取り出し、斜めの字をまっすぐにして、2倍の細かさで取る
 const x0=R-sh*4.75,y0=t+sh*.1,Z=Math.max(1,Math.round(80/sh)),bw=Math.round(sh*4.3*Z),bh=Math.round(sh*.76*Z);if(x0<0)return null;const I=new Float32Array(bw*bh),g1=(x,y)=>d[(y*w+x)*4+1];
 for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){const yy=y0+j/Z,xx=Math.max(0,Math.min(w-2,x0+i/Z-(yy-t-sh*.48)*SL)),X=Math.floor(xx),Y=Math.floor(yy),u=xx-X,v=yy-Y,p=(g1(X,Y)*(1-u)+g1(X+1,Y)*u)*(1-v)+(g1(X,Y+1)*(1-u)+g1(X+1,Y+1)*u)*v;I[j*bw+i]=f===RED?Math.max(0,Math.min(1,(p-125)/90)):Math.max(0,Math.min(1,(p-175)/60))}
 return{hp,sig:norm(I,bw,bh),h:sh,R,t,L,E}}
const SL=.36,NH=20;
// 字の部分だけに切りつめ、高さ20にそろえる
function norm(I,w,h){const c=new Float32Array(w),r=new Float32Array(h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){c[i]+=I[j*w+i];r[j]+=I[j*w+i]}
 let a=0,b=w-1,t=0,u=h-1;while(a<b&&c[a]<1.2)a++;while(b>a&&c[b]<1.2)b--;while(t<u&&r[t]<1.2)t++;while(u>t&&r[u]<1.2)u--;const cw=b-a+1,ch=u-t+1;if(cw<6||ch<5)return null;
 return{I,w,h,a,t,cw,ch,ar:cw/ch}}
function sample(s,nw){const o=new Float32Array(nw*NH),fx=s.cw/nw,fy=s.ch/NH;for(let j=0;j<NH;j++)for(let i=0;i<nw;i++){let v=0,n=0;for(let q=0;q<3;q++)for(let p=0;p<3;p++){const x=Math.min(s.w-1,Math.floor(s.a+(i+(p+.5)/3)*fx)),y=Math.min(s.h-1,Math.floor(s.t+(j+(q+.5)/3)*fy));v+=s.I[y*s.w+x];n++}o[j*nw+i]=v/n}
 // 書体の違いを吸収するため、少しぼかす
 const z=new Float32Array(o.length);for(let j=0;j<NH;j++)for(let i=0;i<nw;i++){let v=0,n=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const x=i+p,y=j+q,k=(p?1:2)*(q?1:2);n+=k;if(x>=0&&y>=0&&x<nw&&y<NH)v+=k*o[y*nw+x]}z[j*nw+i]=v/n}return z}
// 縦の列どうしを、少しずれてもよい形で並べて比べる。字の間隔や書体の違いに強い
function like(a,b){if(!a||!b)return 0;const nw=Math.max(12,Math.min(150,Math.round((a.ar+b.ar)/2*NH*.9))),A=sample(a,nw),B=sample(b,nw),bd=Math.max(3,Math.round(nw*.07)),F=(M,i)=>{const o=new Float32Array(NH+1);let n=0;for(let j=0;j<NH;j++){o[j]=M[j*nw+i];n+=o[j]*o[j]}o[NH]=Math.sqrt(n);return o},P=[],Q=[];for(let i=0;i<nw;i++){P.push(F(A,i));Q.push(F(B,i))}
 let c0=new Float32Array(nw+1).fill(1e9),l0=new Float32Array(nw+1);c0[0]=0;for(let i=1;i<=nw;i++){const c=new Float32Array(nw+1).fill(1e9),l=new Float32Array(nw+1);for(let j=Math.max(1,i-bd);j<=Math.min(nw,i+bd);j++){let e=0;const p=P[i-1],q=Q[j-1];for(let k=0;k<NH;k++){const z=p[k]-q[k];e+=z*z}e/=(p[NH]*p[NH]+q[NH]*q[NH]+.6);const a1=c0[j-1],a2=c0[j]+.06,a3=c[j-1]+.06,m=Math.min(a1,a2,a3);c[j]=m+e;l[j]=(m===a1?l0[j-1]:m===a2?l0[j]:l[j-1])+1}c0=c;l0=l}
 return 1-c0[nw]/l0[nw]*1.6-Math.max(0,Math.abs(Math.log(a.ar/b.ar))-.08)*1}
const FC=new Map;let FONT='"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif';
function word(t,font){const k=t+(font||'');if(FC.has(k))return FC.get(k);const c=document.createElement('canvas');c.width=40*t.length+40;c.height=64;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.font='700 40px '+(font||FONT);x.textBaseline='middle';x.fillText(t,20,34);const d=x.getImageData(0,0,c.width,64).data,I=new Float32Array(c.width*64);for(let i=0;i<I.length;i++)I[i]=d[i*4+3]/255;const s=norm(I,c.width,64);FC.set(k,s);return s}
// 名前の候補(6体)の中から選ぶ。一度Claudeが読んだ札は、その形そのものと比べる
function match(sig,names,learn){if(!sig)return null;const L=learn?.map(x=>[x.n,like(sig,x.s)]).sort((a,b)=>b[1]-a[1])||[];if(L[0]&&L[0][1]>.93)return{n:L[0][0],s:L[0][1],by:'learn'};
 const Q=names.map(([n,t])=>[n,like(sig,word(t))]).sort((a,b)=>b[1]-a[1]);if(!Q.length)return null;const g=Q[0][1]-(Q[1]?.[1]??0);return{n:Q[0][1]>.62&&g>.12?Q[0][0]:null,s:Q[0][1],g,by:'font',Q}}
function scan(src,W,H){const G=grab(src,W,H),{w,h}=G,get=(a,f)=>{for(const b of blob(G,...a,f)){const p=plate(G,b,f);if(p)return p}return null};
 const o=get([Math.round(w*.5),w,0,Math.round(h*.4)],RED);if(!o)return null;const m=get([0,Math.round(w*.5),Math.round(h*.55),h],PUR);if(!m||Math.abs(Math.log(m.h/o.h))>.25)return null;
 // 技や行動を選ぶ、紫のボタンが右側に並んでいるか
 let n=0,c=0;for(let y=o.t+o.h*4;y<h*.93;y+=5)for(let x=o.R-o.h*5;x<Math.min(w,o.R+o.h*.8);x+=5){const k=(Math.round(y)*w+Math.round(x))*4,r=G.d[k],g=G.d[k+1],b=G.d[k+2];c++;if(b>95&&b>r*1.4&&b>g*1.7&&r>g-12)n++}
 // 「たたかう」「ポケモン」を選ぶ最初の画面は丸いボタンだけなので、上にある横長の紫のボタンで見分ける
 let pill=0,run=0;for(let y=Math.round(o.t+o.h*4);y<h*.93;y+=2){let a=0,z=0;for(let x=o.R-o.h*5.5;x<Math.min(w,o.R+o.h*.3);x+=4){const k=(y*w+Math.round(x))*4,r=G.d[k],g=G.d[k+1],b=G.d[k+2];z++;if(b>95&&b>r*1.4&&b>g*1.7&&r>g-12)a++}run=a>z*.85?run+2:0;if(run>pill)pill=run}
 return{G,o,m,cmd:n/c>.22||n/c>.1&&pill>o.h*.14||pill>o.h*.28,pur:n/c,pill:pill/o.h}}
// 選出画面の左側にある自分の欄から、名前と持ち物の字を切り出す。小窓に隠れた欄は飛ばす
function team(src,W,H){const G=grab(src,W,H),{d,w,h}=G,P=(x,y)=>{const k=(y*w+x)*4;return PUR(d[k],d[k+1],d[k+2])},col=[];for(let x=0;x<w>>1;x+=3){let n=0;for(let y=Math.round(h*.08);y<h*.88;y+=4)P(x,y)&&n++;col.push(n)}
 const m=Math.max(...col);if(m*4<h*.14)return null;const on=col.map(c=>c>m*.55);let A=0,B=-1,a=-1,gap=0;for(let i=0;i<=on.length;i++){if(on[i]){if(a<0)a=i;gap=0}else if(a>=0&&(++gap>w*.02||i===on.length)){if(i-gap-a>B-A){A=a;B=i-gap}a=-1;gap=0}}
 const l=A*3,r=B*3+2,bw=r-l;if(bw<w*.14||bw>w*.42)return null;const runs=[];for(const u of[.755,.77]){const x=Math.round(l+bw*u),R=[];let t=-1;for(let y=0;y<=h;y++){if(y<h&&P(x,y)){if(t<0)t=y}else if(t>=0){if(y-t>bw*.15&&y-t<bw*.24)R.push([t,y]);t=-1}}if(R.length>runs.length){runs.length=0;runs.push(...R)}}
 const tall=Math.max(...runs.map(q=>q[1]-q[0]));for(let i=runs.length;i--;)if(runs[i][1]-runs[i][0]<tall*.88)runs.splice(i,1);if(runs.length<2||runs.length>6)return null;
 const cut=(t,rh,u0,u1,v0,v1)=>{const Z=Math.max(1,Math.round(90/rh*1.5)),x0=l+bw*u0,y0=t+rh*v0,cw=Math.round(bw*(u1-u0)*Z),ch=Math.round(rh*(v1-v0)*Z),I=new Float32Array(cw*ch);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const xx=Math.min(w-2,x0+i/Z),yy=Math.min(h-2,y0+j/Z),X=Math.floor(xx),Y=Math.floor(yy),a=xx-X,b=yy-Y,g=(x,y)=>d[(y*w+x)*4+1],v=(g(X,Y)*(1-a)+g(X+1,Y)*a)*(1-b)+(g(X,Y+1)*(1-a)+g(X+1,Y+1)*a)*b;I[j*cw+i]=Math.max(0,Math.min(1,(v-145)/80))}return norm(I,cw,ch)};
 // 絵の色。画面の名前が同じロトムの、姿の見分けに使う
 const hue=(t,rh)=>{let o=0,g=0,y=0,n=0;for(let j=t+rh*.1;j<t+rh*.9;j+=2)for(let i=l+bw*.81;i<l+bw*.98;i+=2){const k=(Math.round(j)*w+Math.round(i))*4,R=d[k],Q=d[k+1],B=d[k+2];n++;if(R>150&&B<100&&R>Q*1.4)o++;else if(Q>110&&Q>R*1.25&&Q>B*1.25)g++;else if(R>170&&Q>150&&B<110)y++}return{o:o/n,g:g/n,y:y/n}};
 return runs.map(([t,b])=>({name:cut(t,b-t,.105,.68,.07,.45),item:cut(t,b-t,.197,.76,.53,.9),hue:hue(t,b-t),y:t/h,h:(b-t)/h}))}
// 多い候補の中から選ぶ。長さが近いものだけを細かく比べる
function pickOf(sig,names){if(!sig)return null;const Q=names.map(n=>[n,like(sig,word(n))]).sort((a,b)=>b[1]-a[1]);return Q.length?{n:Q[0][0],s:Q[0][1],g:Q[0][1]-(Q[1]?.[1]??0),Q:Q.slice(0,3)}:null}
// 技が並ぶ画面の、黒い名前の欄を上から順に読む。位置は相手の札の右端から決める
function moves(src,W,H){const s=scan(src,W,H);if(!s)return null;const{d,w,h}=s.G,U=Math.min(h,w*9/16),R=s.o.R,dk=(x,y)=>{const k=(y*w+Math.round(x))*4;return Math.max(d[k],d[k+1],d[k+2])<75};
 let best=[];for(const u of[.118,.128,.14]){const x=R-U*u,L=[];let t=-1,g=0;for(let y=Math.round(s.o.t+s.o.h*4);y<h*.97;y++){if(dk(x,y)){if(t<0)t=y;g=0}else if(t>=0&&++g>2){const n=y-g-t;if(n>U*.036&&n<U*.07)L.push([t,y-g]);t=-1}}if(L.length>best.length)best=L}
 if(best.length<4)return null;let run=null;for(let i=0;i+4<=best.length;i++){const q=best.slice(i,i+4),p=q.slice(1).map((z,j)=>z[0]-q[j][0]);if(Math.max(...p)<Math.min(...p)*1.15&&p[0]>U*.1&&p[0]<U*.14)run=q}if(!run)return null;
 return run.map(([t,b])=>{let e=R-U*.13,mi=0;const yt=Math.round(t+(b-t)*.1);for(let x=Math.round(e);x>R-U*(w/h<1.7?.345:.372);x--){const k=(yt*w+x)*4;if(Math.max(d[k],d[k+1],d[k+2])<105){e=x;mi=0}else if(++mi>U*.03)break}const Z=Math.max(1,Math.round(60/(b-t)*1.5)),x0=e+1,y0=t+(b-t)*.06,cw=Math.round((R-U*.13-x0)*Z),ch=Math.round((b-t)*.88*Z),I=new Float32Array(cw*ch);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){const xx=Math.min(w-2,x0+i/Z),yy=Math.min(h-2,y0+j/Z),X=Math.floor(xx),Y=Math.floor(yy),a=xx-X,b2=yy-Y,g=(x,y)=>d[(y*w+x)*4+1],v=(g(X,Y)*(1-a)+g(X+1,Y)*a)*(1-b2)+(g(X,Y+1)*(1-a)+g(X+1,Y+1)*a)*b2;I[j*cw+i]=Math.max(0,Math.min(1,(v-120)/90))}const e0=norm(I.slice(),cw,ch);// 悪タイプの黒い印は欄と見分けにくい。印の切れ端が左に残った時のため、最初のすき間までを消したものも用意する
  const on=x=>{for(let j=0;j<ch;j++)if(I[j*cw+x]>.05)return true;return false};const V=[e0];let q=0;for(let n=0;n<3;n++){while(q<cw&&!on(q))q++;while(q<cw&&on(q))q++;if(q>cw*.3)break;for(let j=0;j<ch;j++)for(let i=0;i<q;i++)I[j*cw+i]=0;V.push(norm(I.slice(),cw,ch))}return V})}
function pickMove(V,names){let a=null;for(const z of V){const b=pickOf(z,names);if(b&&(!a||b.s>a.s+.1))a=b;if(a&&a.s>=.6)break}return a}
return{scan,match,like,word,norm,team,pickOf,moves,pickMove,_:{FC,grab,blob,plate,RED,PUR}}})();
