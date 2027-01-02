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
  const on=x=>{for(let j=0;j<ch;j++)if(I[j*cw+x]>.05)return true;return false};const V=[e0];let q=0;for(let n=0;n<3;n++){while(q<cw&&!on(q))q++;while(q<cw&&on(q))q++;if(q>cw*.3)break;for(let j=0;j<ch;j++)for(let i=0;i<q;i++)I[j*cw+i]=0;V.push(norm(I.slice(),cw,ch))}V.pp=pp(s.G,R,U,t,b);return V})}
// 技の残り回数。大きい数字が今の回数。読めない時は null
function pp({d,w,h},R,U,t,b){const n=b-t,X0=Math.round(R-U*.125),Y0=Math.max(0,Math.round(t-n*.12)),W=Math.min(w-X0,Math.round(U*.155)),H=Math.min(h-Y0,Math.round(n*1.35)),I=new Float32Array(W*H),S=new Uint8Array(W*H),A=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((Y0+y)*w+X0+x)*4;I[y*W+x]=Math.max(0,Math.min(1,(Math.min(d[k],d[k+1],d[k+2])-130)/100))}
 for(let k=0;k<I.length;k++){if(S[k]||I[k]<=.45)continue;const q=[k];S[k]=1;let a=W,z=0,c=H,e=0;while(q.length){const p=q.pop(),x=p%W,y=p/W|0;a=Math.min(a,x);z=Math.max(z,x);c=Math.min(c,y);e=Math.max(e,y);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+i,Y=y+j,m=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&!S[m]&&I[m]>.45){S[m]=1;q.push(m)}}}const u=(e-c+1)/n,v=(z-a+1)/n;if(v>.6)continue;const m=(c+e)/2/n;if(u>.38&&u<.68&&m<.62)A.push([a,z,c,e])}
 if(!A.length||A.length>2)return null;let o='';for(const c of A.sort((x,y)=>x[0]-y[0])){const B=digit(I,W,H,c),q=Object.entries(B).sort((x,y)=>y[1]-x[1]);if(q[0][1]<.75||q[0][1]-q[1][1]<.06)return null;o+=q[0][0]}return +o}
function digit(I,W,H,[a,b,c,e]){const G=[];for(let j=0;j<14;j++)for(let i=0;i<10;i++){let v=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++){const x=a+(i+(p+.5)/4)/10*(b-a+1)-.5,y=c+(j+(q+.5)/4)/14*(e-c+1)-.5,x0=Math.max(0,Math.min(W-2,Math.floor(x))),y0=Math.max(0,Math.min(H-2,Math.floor(y))),u=Math.max(0,x-x0),z=Math.max(0,y-y0);v+=(I[y0*W+x0]*(1-u)+I[y0*W+x0+1]*u)*(1-z)+(I[(y0+1)*W+x0]*(1-u)+I[(y0+1)*W+x0+1]*u)*z}G.push(v/16)}
 const m=G.reduce((x,y)=>x+y)/140,B={};for(const k in DG){B[k]=-1;for(const t of DG[k]){const T=[...t].map(x=>parseInt(x,16)/15),tm=T.reduce((x,y)=>x+y)/140;let p=0,q=0,z=0;T.forEach((x,i)=>{p+=(x-tm)*(G[i]-m);q+=(x-tm)**2;z+=(G[i]-m)**2});B[k]=Math.max(B[k],p/Math.sqrt(q*z||1))}}return B}
function pickMove(V,names){let a=null;for(const z of V){const b=pickOf(z,names);if(b&&(!a||b.s>a.s+.1))a=b;if(a&&a.s>=.6)break}return a}
// 倒れると札が灰色になる。前に札が見えていた所が灰色で、同じ名前が書いてあるかを見る
function gone(src,W,H,P,name){const{d,w,h}=grab(src,W,H),R=P.R*w,t=P.t*h,sh=P.h*w;let n=0,c=0;for(const v of[.1,.17,.82,.88])for(let x=R-sh*4;x<R-sh*1.3;x+=3){const k=(Math.round(t+sh*v)*w+Math.round(x-(v-.48)*sh*SL))*4,a=d[k],b=d[k+1],e=d[k+2];c++;if(Math.max(a,b,e)-Math.min(a,b,e)<20&&b>35&&b<165)n++}
 const x0=R-sh*4.75,y0=t+sh*.1,Z=Math.max(1,Math.round(80/sh)),bw=Math.round(sh*4.1*Z),bh=Math.round(sh*.76*Z),I=new Float32Array(bw*bh);for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){const yy=y0+j/Z,xx=Math.max(0,Math.min(w-2,x0+i/Z-(yy-t-sh*.48)*SL)),X=Math.floor(xx),Y=Math.floor(yy),u=xx-X,v=yy-Y,g=(x,y)=>d[(y*w+x)*4+1],p=(g(X,Y)*(1-u)+g(X+1,Y)*u)*(1-v)+(g(X,Y+1)*(1-u)+g(X+1,Y+1)*u)*v;I[j*bw+i]=Math.max(0,Math.min(1,(p-165)/60))}
 const g=norm(I,bw,bh),s=g?like(g,word(name)):0;return{g:n/c,s,y:n>c*.8&&s>.58}}
// 自分の札の下にある「141/141」の、右側の小さい数字（最大HP）を読む
const DG={"1":["0000019cc800005dfff8027cffffd17effffff808dccfffe301105effa00001bffd200006fff800000cffe200005fff800001bffd100004fff9000009fff400000bee9000000","0000238bb70014acefe717beffffc28efffffd807aabfffb401159fff700005cffc300009eff910004dfee400009ffca00002cff9600006ffe620000affb2000009ca5000000"],"4":["0000001acb0000008ffc000006fff800005ffff30001de9fd0001de37fa001ce30bf501ee302ef20afc65bfe60efffffffd0eeeeffff8000008fc20000008f800000009d3000","00000016870000018efb000007fff700002dfff400008ddff30019d89fa0008e83ce5005eb23ed205ee949fe50cffeefffb1dfffffffa06888bff84000007f900000006a2000"],"3":["000018cc810002effffb000cf86efe00075009fc0000000df5000046de700002fff7000004effc10000015ff40000000df40481005fe10efa15ff800dffeffc1004ceed71000"],"7":["002bcccccc007fffffff0069999aef00000000cf0000001bfc000002bfc100003efc100006ffc100003ffd200000bff4000006ffb000001dfd2000008ff6000000adb1000000","00fffffffc03eeeffff8002237cf80000009fa0000006ff3000006ff6000002ef70000007fa0000000dd10000005f60000001de00000008fa0000008df6000003efd2000007f"],"6":["000018cc820001dffffb002df85afc00bf50004107f80000001de68dc6004ffeffff308ffa47ff70cf9000df50ef3000ef20ef2005fb04ef925ef305cffeff50022bddb30000"],"8":["0000016bdb20006efeff4007ff935e001ef8000b003ff7007f001effabfe001efffffb01bfffeffe0cfc3019ff6fe10005ffdfb0000afceff523bfd2afffeffd2018dddc8100","000029ccb60004cdbdfe002de405ff005fb002ef007fc006fc005fe9adb3004efffe5004dfffffa04de633bfe2cf90008fd1ef8001bf90efa006fe30cfebaed6003acdc81001"],"5":["0004bccccc000bfffffe102efa6663105fb1000010af72320000dfedff8405ffb9bfc70174004bd70000003ab70000005c968c70039d73efe67bfa50afffffd60007cca73000"],"0":["000006bb600000bffff7000bfdcffd008fb109fe02ff3006fe0afc0008fc1ff5000cf94fe1001ef48fc0005fe1bf9000cf90df9007fd10dfe46ff500bfffff80002dffe50000"],"2":["00002bffe40001dffffc000afa5dfe001ed006fd00043009f90000004ff3000007ff700003dfc200005ef8000004ff5000020df70000026ff8555202cffffff601fffffff200","2100049b9183029efffb9208fb8dfe401bd405fe00064006fc0000002bf6000005be7000018de810002cea200003dd40000019f80000003df93221007ffeeed7009eeeeed400"],"9":["00018eff80002ffedff7009fc00cfb00ee1008fb05f80008fa08f8001df608ff88eff104ffffffc0008dd78f70000000cf003a1009f803ff94aff106efffff500228ba710000"]};
function maxhp(r,lo=100,hi=400){const{d,w,h}=r.G,{R,t,h:sh}=r.m,X0=Math.round(R-sh*1.42),Y0=Math.round(t+sh*1.76),W=Math.round(sh*1.75),H=Math.round(sh*.8),I=new Float32Array(W*H),S=new Uint8Array(W*H),C=[];if(Y0+H>h)return null;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((Y0+y)*w+X0+x)*4;I[y*W+x]=Math.max(0,Math.min(1,(Math.min(d[k],d[k+1],d[k+2])-120)/110))}
 for(let k=0;k<I.length;k++){if(S[k]||I[k]<=.45)continue;const q=[k];S[k]=1;let a=W,b=0,c=H,e=0;while(q.length){const p=q.pop(),x=p%W,y=p/W|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+i,Y=y+j,n=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&!S[n]&&I[n]>.45){S[n]=1;q.push(n)}}}if(e-c>sh*.25&&e-c<sh*.5)C.push([a,b,c,e])}
 C.sort((a,b)=>a[0]-b[0]);if(C.length<4)return null;const Q=[];for(const[a,b,c,e]of C.slice(-3)){const G=[];for(let j=0;j<14;j++)for(let i=0;i<10;i++){let v=0,n=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++){const x=a+(i+(p+.5)/4)/10*(b-a+1)-.5,y=c+(j+(q+.5)/4)/14*(e-c+1)-.5,x0=Math.max(0,Math.min(W-2,Math.floor(x))),y0=Math.max(0,Math.min(H-2,Math.floor(y))),u=Math.max(0,x-x0),z=Math.max(0,y-y0);v+=(I[y0*W+x0]*(1-u)+I[y0*W+x0+1]*u)*(1-z)+(I[(y0+1)*W+x0]*(1-u)+I[(y0+1)*W+x0+1]*u)*z;n++}G.push(v/n)}
  const m=G.reduce((x,y)=>x+y)/140,ar=(b-a)/(e-c);const B={};for(const k in DG){if((k==='1')!==(ar<.68)){B[k]=-.5;continue}B[k]=-1;for(const t of DG[k]){const T=[...t].map(x=>parseInt(x,16)/15),tm=T.reduce((x,y)=>x+y)/140;let p=0,q=0,z=0;T.forEach((x,i)=>{p+=(x-tm)*(G[i]-m);q+=(x-tm)**2;z+=(G[i]-m)**2});B[k]=Math.max(B[k],p/Math.sqrt(q*z||1))}}Q.push(B)}
 // ありえる範囲の数の中で、いちばん形の合うもの
 const V=[];for(let n=Math.max(100,lo);n<=Math.min(999,hi);n++)V.push([n,[...String(n)].reduce((a,c,i)=>a+Q[i][c],0)/3]);V.sort((a,b)=>b[1]-a[1]);return V.length?{n:V[0][0],s:V[0][1],g:V[0][1]-(V[1]?.[1]??-1)}:null}
// HPの数字。自分は「137/182」の左側、相手は「20%」の数字。棒の長さから分かる値の近くで、形の合う数を選ぶ
function hpnum(r,max){return{o:num(r,r.o,-3.1,.2,r.o.hp*100,2.5,100),m:max?num(r,r.m,-3.6,-.9,r.m.hp*max,max*.025+1,max):null}}
function num(r,P,x0,x1,at,tol,top){const{d,w,h}=r.G,sh=P.h,X0=Math.round(P.R+x0*sh),Y0=Math.round(P.t+1.3*sh),W=Math.min(w-X0,Math.round((x1-x0)*sh)),H=Math.min(h-Y0,Math.round(1.4*sh)),I=new Float32Array(W*H),S=new Uint8Array(W*H),C=[];if(X0<0||W<9||H<9)return null;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((Y0+y)*w+X0+x)*4;I[y*W+x]=Math.max(0,Math.min(1,(Math.min(d[k],d[k+1],d[k+2])-130)/100))}
 for(let k=0;k<I.length;k++){if(S[k]||I[k]<=.45)continue;const q=[k];S[k]=1;let a=W,b=0,c=H,e=0;while(q.length){const p=q.pop(),x=p%W,y=p/W|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+i,Y=y+j,m=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&!S[m]&&I[m]>.45){S[m]=1;q.push(m)}}}C.push([a,b,c,e])}
 const L=C.filter(c=>c[3]-c[2]>sh*.44&&c[3]-c[2]<sh*.72).sort((a,b)=>a[0]-b[0]);if(!L.length||L.length>3)return null;const Q=L.map(c=>digit(I,W,H,c)),V=[];
 for(let n=Math.max(1,Math.floor(at-tol));n<=Math.min(top,Math.ceil(at+tol));n++){const t=String(n);if(t.length===L.length)V.push([n,[...t].reduce((a,c,i)=>a+Q[i][c],0)/t.length,Math.min(...[...t].map((c,i)=>Q[i][c]))])}V.sort((a,b)=>b[1]-a[1]);if(V[0]&&V[0][2]>.6&&V[0][1]>.75&&(!V[1]||V[0][1]-V[1][1]>.03))return V[0][0];
 // 棒の長さと合わない時は、数字だけではっきり読める場合に限って使う
 let s='';for(const B of Q){const z=Object.entries(B).sort((a,b)=>b[1]-a[1]);if(z[0][1]<.88||z[0][1]-z[1][1]<.12)return null;s+=z[0][0]}return s[0]!=='0'&&+s<=top?+s:null}
// 残りの数を示す、黄緑の丸を数える。[相手, 自分]
function balls(r){const{d,w,h}=r.G,f=(P,x0,y0)=>{let n=0;for(let i=0;i<3;i++){let c=0,a=0;for(let y=-.22;y<=.22;y+=.04)for(let x=-.22;x<=.22;x+=.04){const X=Math.round(P.R+(x0+i*.564+x)*P.h),Y=Math.round(P.t+(y0+y)*P.h),k=(Y*w+X)*4;if(X<0||Y<0||X>=w||Y>=h)return 0;a++;/* 緑は元気、だいだい色はまひなどの状態異常。どちらも倒れていない */if(d[k+1]>150&&d[k+1]>d[k]&&d[k+1]-d[k+2]>45||d[k]>185&&d[k+1]>115&&d[k]-d[k+1]<110&&d[k+1]-d[k+2]>45)c++}if(c>a*.2)n++}return n};return[f(r.o,-3.25,2.81),f(r.m,-5.85,-1.17)]}
// 札の左の絵。メガシンカすると絵が変わるので、前の絵と比べる
function face({d,w,h},P){const o=[];for(let j=0;j<12;j++)for(let i=0;i<10;i++){const c=[0,0,0];for(let q=0;q<4;q++)for(let p=0;p<4;p++){const k=(Math.min(h-1,Math.round(P.t+(.15+(j+(q+.5)/4)/12*1.85)*P.h))*w+Math.max(0,Math.round(P.R+(-6.5+(i+(p+.5)/4)/10*1.5)*P.h)))*4;c[0]+=d[k];c[1]+=d[k+1];c[2]+=d[k+2]}o.push(c[0]/16,c[1]/16,c[2]/16)}return o}
// 状態異常の印が重なる所（上の3段の右側）は比べない。ねむりの印を、メガシンカと間違えたことがある
const faceGap=(a,b)=>{let t=0,n=0;a.forEach((x,i)=>{const q=i/3|0;if(q<30&&q%10>2)return;t+=Math.abs(x-b[i]);n++});return t/n};
// 技の時に下の帯に出る2行の文字を切り出す。字の送りは画面の幅で決まっているので、字数も分かる。今は iPad の形の画面だけ
const bc=document.createElement('canvas'),bx=bc.getContext('2d',{willReadFrequently:true});
function band(src,W,H){if(W/H>1.7)return null;const w=1240,h=150,X0=.15,Y0=.734,S=2200/W;bc.width=w;bc.height=h;bx.drawImage(src,X0*W,Y0*H,w/S,h/S,0,0,w,h);const d=bx.getImageData(0,0,w,h).data,AD=40.6,out=[];
 const cy=[(.7605-Y0)*H*S,(.8117-Y0)*H*S];for(const c of cy){const y0=Math.round(c-21),hh=43,I=new Float32Array(w*hh),col=new Float32Array(w);for(let j=0;j<hh;j++)for(let i=0;i<w;i++){const k=((y0+j)*w+i)*4,m=Math.min(d[k],d[k+1],d[k+2]),v=Math.max(0,Math.min(1,(m-115)/85));I[j*w+i]=v;col[i]+=v}
  // 左端は決まった位置から始まる。大きなすき間の先は、背景とみなして捨てる
  const R=[];let a=-1;for(let i=0;i<=w;i++){const on=i<w&&col[i]>.8;if(on&&a<0)a=i;else if(!on&&a>=0){R.push([a,i]);a=-1}}
  if(!R.length||R[0][0]<18||R[0][0]>42){out.push(null);continue}let n=1;while(n<R.length&&R[n][0]-R[n-1][1]<AD*1.75)n++;const L=R.slice(0,n),ex=L[n-1];let s=null,bang=false;
  const cut=(x0,x1)=>{const J=new Float32Array(w*hh);for(let j=0;j<hh;j++)for(let i=x0;i<x1;i++)J[j*w+i]=I[j*w+i];return norm(J,w,hh)};
  if(n>1&&ex[1]-ex[0]<AD*.5){bang=true;s=cut(0,L[n-2][1])}const gp=L.findIndex((q,i)=>i&&q[0]-L[i-1][1]>AD*.75),pre=gp>0?(L[gp-1][1]-L[0][0])/AD:0;const sg=[];if(gp>0){let p=0;const Q=bang?L.slice(0,-1):L;for(let i=1;i<=Q.length;i++)if(i===Q.length||Q[i][0]-Q[i-1][1]>AD*.75){sg.push(cut(Q[p][0],Q[i-1][1]));p=i}}out.push({cn:(n,t)=>cut(t&&gp>0?L[gp][0]-2:0,(t&&gp>0?L[gp][0]:L[0][0])+Math.round(n*AD)),sg,tail:gp>0?cut(L[gp][0],ex[1]):null,pre,tn:gp>0?(ex[1]-L[gp][0])/AD:0,all:cut(0,ex[1]),s,bang,x0:L[0][0],x1:bang?L[n-2][1]:ex[1],n:((bang?L[n-2][1]:ex[1])-L[0][0])/AD,L})}
 return out}
// 札の左上に重なる丸い印。見本があるのは、どく（紫）、まひ（黄）、やけど（赤）なので、それだけを読む
function psn({d,w,h},P,own){const PX=own?-5.19:-5.42,PY=own?-.33:-.07;let n=0,c=0,e=0,q=0,f=0;for(let y=-.62;y<=.62;y+=.07)for(let x=-.62;x<=.62;x+=.07){if(x*x+y*y>.38)continue;const X=Math.round(P.R+(PX+x)*P.h),Y=Math.round(P.t+(PY+y)*P.h);if(X<0||Y<0||X>=w||Y>=h)return'';const k=(Y*w+X)*4,r=d[k],g=d[k+1],b=d[k+2];c++;if(r>95&&b>150&&g<110&&b>r)n++;else if(r>190&&g>140&&b<110)q++;else if(r>170&&g<150&&b<100&&r-g>70)f++;else if(b>45&&r<75&&g<60)e++}Reader._.psn=[n/c,q/c,e/c,f/c];return e/c<.2?'':n/c>.1?'psn':q/c>.055?'par':f/c>.035?'brn':''}
// 「様子を見る」の画面の、能力の倍率7行。{s:どちら側, v:[攻撃,防御,特攻,特防,素早さ]の段階。読めない行はnull}
const MUL=[['1.0',0],['1.5',1],['2.0',2],['2.5',3],['3.0',4],['3.5',5],['4.0',6],['0.7',-1],['0.6',-1],['0.5',-2],['0.4',-3],['0.3',null],['0.2',null]];
function stages(src,W,H){if(W/H>1.7)return null;const S=2200/W,x0=.34*W,y0=.515*H,w=320,h=Math.round(.29*H*S);bc.width=w;bc.height=h;bx.drawImage(src,x0,y0,w/S,h/S,0,0,w,h);const d=bx.getImageData(0,0,w,h).data,at=(x,y)=>{const k=(Math.round(y)*w+Math.round(x))*4;return[d[k],d[k+1],d[k+2]]};const out=[];let own=0,op=0;
 for(const r of[0,1,2,3,4]){const cy=(.5388+.0378*r)*H*S-y0*S,hh=40,Y=Math.round(cy-20),L=[];const I=new Float32Array(w*hh),col=new Float32Array(w);for(const x of[20,40]){const p=at(x,cy+12);if(p[2]>p[0]*1.3&&p[2]>150)own++;else if(p[0]>p[2]*1.25&&p[0]>p[1]*2)op++}
  const M=[],mn=(j,i)=>{const k=((Y+j)*w+i)*4;return Math.min(d[k],d[k+1],d[k+2])};for(let j=4;j<hh-4;j+=2)for(let i=60;i<170;i+=3)M.push(mn(j,i));M.sort((a,b)=>a-b);const bg=M[M.length>>1],tp=Math.max(bg+60,M[Math.floor(M.length*.985)]);for(let j=0;j<hh;j++)for(let i=60;i<170;i++){const v=Math.max(0,Math.min(1,(mn(j,i)-bg-(tp-bg)*.3)/((tp-bg)*.45)));I[j*w+i]=v;col[i]+=v}
  let a=-1;for(let i=60;i<=170;i++){const on=i<170&&col[i]>.8;if(on&&a<0)a=i;else if(!on&&a>=0){L.push([a,i]);a=-1}}
  Reader._.dbg=[own,op,L.map(x=>x.join('-')).join()];if(L.length<3||L[0][1]-L[0][0]>32){out.push(undefined);continue}// 数字は1字ずつ比べる。「.」は小さいので飛ばす
  const one=([a,b],C)=>{const J=new Float32Array(w*hh);for(let j=0;j<hh;j++)for(let i=a;i<b;i++)J[j*w+i]=I[j*w+i];const g=norm(J,w,hh);if(!g)return null;if(g.ar<.5)return C.includes('1')?'1':null;const Q=C.map(c=>[c,like(g,word(c))]).sort((p,q)=>q[1]-p[1]);Reader._.st=(Reader._.st||[]).slice(-9).concat(Q[0][0]+Q[0][1].toFixed(2)+'/'+Q[1][0]+Q[1][1].toFixed(2));return Q[0][1]>.5&&Q[0][1]-Q[1][1]>.04?Q[0][0]:null};
  const tall=([a,b])=>{let t=hh,u=0;for(let j=0;j<hh;j++)for(let i=a;i<b;i++)if(I[j*w+i]>.5){t=Math.min(t,j);u=Math.max(u,j)}return u-t>12},D=L.slice(1).filter(tall);const m=D.length===2?MUL.find(x=>x[0]===one(D[0],['0','1','2','3','4'])+'.'+one(D[1],['0','5','7','6','4','3','2'])):null;out.push(m?m[1]:null)}
 const s=own>=8?'m':op>=8?'o':'';return s&&out.filter(x=>x!==undefined).length===5?{s,v:out}:null}
return{scan,match,like,word,norm,face,faceGap,team,gone,maxhp,hpnum,balls,pickOf,moves,pickMove,band,psn,stages,_:{FC,grab,blob,plate,RED,PUR}}})();
