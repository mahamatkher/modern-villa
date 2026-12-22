// Indirect light tracer. in: scene.bin  out: light.bin   g++ -O3 -march=native -ffast-math -pthread
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <cstring>
#include <cstdint>
using namespace std;typedef float F;
struct V{F x,y,z;V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(F s)const{return{x*s,y*s,z*s};}F operator[](int i)const{return(&x)[i];}};
static F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static F len(V a){return sqrtf(dot(a,a));}static V norm(V a){F l=len(a);return l>0?a*(1/l):a;}
struct Rng{uint32_t s;F operator()(){s=s*747796405u+2891336453u;uint32_t w=((s>>((s>>28)+4))^s)*277803737u;w=(w>>22)^w;return w*2.3283064e-10f;}};
struct Tri{V a,e1,e2,n;F alb;int kind;};struct Node{V lo,hi;int l,r,s,c;};
struct Bvh{vector<Tri>t;vector<Node>n;
 int build(int s,int e){Node q;q.lo={1e9,1e9,1e9};q.hi={-1e9,-1e9,-1e9};V cl=q.lo,ch=q.hi;for(int i=s;i<e;i++){V p[3]={t[i].a,t[i].a+t[i].e1,t[i].a+t[i].e2};for(V v:p)for(int k=0;k<3;k++){(&q.lo.x)[k]=min(q.lo[k],v[k]);(&q.hi.x)[k]=max(q.hi[k],v[k]);}V c=(p[0]+p[1]+p[2])*(1/3.f);for(int k=0;k<3;k++){(&cl.x)[k]=min(cl[k],c[k]);(&ch.x)[k]=max(ch[k],c[k]);}}
  int id=n.size();n.push_back(q);n[id].s=s;n[id].c=e-s;n[id].l=-1;if(e-s<=3)return id;int bk=-1,bs=0;F bc=1e30;const int B=16;
  for(int k=0;k<3;k++){F w=ch[k]-cl[k];if(w<1e-6)continue;struct{V lo,hi;int c;}b[B];for(auto&x:b){x.lo={1e9,1e9,1e9};x.hi={-1e9,-1e9,-1e9};x.c=0;}
   for(int i=s;i<e;i++){V p[3]={t[i].a,t[i].a+t[i].e1,t[i].a+t[i].e2};F c=(p[0][k]+p[1][k]+p[2][k])/3;int j=min(B-1,int((c-cl[k])/w*B));b[j].c++;for(V v:p)for(int m=0;m<3;m++){(&b[j].lo.x)[m]=min(b[j].lo[m],v[m]);(&b[j].hi.x)[m]=max(b[j].hi[m],v[m]);}}
   auto ar=[](V l,V h){V d=h-l;return d.x<0?0.f:d.x*d.y+d.y*d.z+d.z*d.x;};F R[B];int rc[B];V l={1e9,1e9,1e9},h={-1e9,-1e9,-1e9};int c=0;for(int j=B-1;j>0;j--){for(int m=0;m<3;m++){(&l.x)[m]=min(l[m],b[j].lo[m]);(&h.x)[m]=max(h[m],b[j].hi[m]);}c+=b[j].c;R[j]=ar(l,h)*c;rc[j]=c;}
   l={1e9,1e9,1e9};h={-1e9,-1e9,-1e9};c=0;for(int j=0;j<B-1;j++){for(int m=0;m<3;m++){(&l.x)[m]=min(l[m],b[j].lo[m]);(&h.x)[m]=max(h[m],b[j].hi[m]);}c+=b[j].c;if(!c||!rc[j+1])continue;F co=ar(l,h)*c+R[j+1];if(co<bc){bc=co;bk=k;bs=j;}}}
  int m;if(bk<0)m=(s+e)/2;else{F w=ch[bk]-cl[bk],c0=cl[bk];m=partition(t.begin()+s,t.begin()+e,[&](const Tri&q){F c=q.a[bk]+(q.e1[bk]+q.e2[bk])/3;return min(B-1,int((c-c0)/w*B))<=bs;})-t.begin();if(m==s||m==e)m=(s+e)/2;}
  int L=build(s,m),Rr=build(m,e);n[id].l=L;n[id].r=Rr;return id;}
 int hit(V o,V d,F&tm,bool any)const{V i={1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z)};int st[64],sp=0,best=-1;st[sp++]=0;
  auto box=[&](const Node&q){F a=(q.lo.x-o.x)*i.x,b=(q.hi.x-o.x)*i.x,c=(q.lo.y-o.y)*i.y,e=(q.hi.y-o.y)*i.y,f=(q.lo.z-o.z)*i.z,g=(q.hi.z-o.z)*i.z;F t0=max(max(min(a,b),min(c,e)),min(f,g)),t1=min(min(max(a,b),max(c,e)),max(f,g));return t1>=max(t0,0.f)&&t0<tm?t0:1e30f;};
  while(sp){const Node&q=n[st[--sp]];if(q.l<0){for(int k=q.s;k<q.s+q.c;k++){const Tri&T=t[k];V p=cross(d,T.e2);F D=dot(T.e1,p);if(fabsf(D)<1e-12f)continue;F I=1/D;V s=o-T.a;F u=dot(s,p)*I;if(u<0||u>1)continue;V r=cross(s,T.e1);F v=dot(d,r)*I;if(v<0||u+v>1)continue;F h=dot(T.e2,r)*I;if(h>1e-4f&&h<tm){tm=h;best=k;if(any&&T.kind<2)return k;}}}
   else{F a=box(n[q.l]),b=box(n[q.r]);if(a<b){if(b<1e29f)st[sp++]=q.r;st[sp++]=q.l;}else{if(a<1e29f)st[sp++]=q.l;if(b<1e29f)st[sp++]=q.r;}}}
  return best;}};
struct Li{V p,n;F i,c;int dir;};struct Qd{V p[4];int w,h;F den;};
Bvh S[2];vector<Li>L;vector<Qd>Q;vector<V>P;int spp;
struct Cell{vector<int>id;vector<F>cdf;F sum=0;};vector<Cell>G;const int GX=20,GY=9,GZ=38;// 1 m x 1.5 m cells from (-2,-0.5,-2)
Cell*cell(V p){int x=floorf(p.x+2),y=floorf((p.y+.5f)/1.5f),z=floorf(p.z+2);if(x<0||y<0||z<0||x>=GX||y>=GY||z>=GZ)return 0;return&G[(y*GZ+z)*GX+x];}
int trace(const Bvh&b,V&o,V d,F mx,F&t,Rng&r,bool any=false){for(int g=0;g<8;g++){t=mx;int k=b.hit(o,d,t,any);if(k<0)return-1;int q=b.t[k].kind;if((q==2&&r()<.55f)||(q==3&&r()<.45f)){o=o+d*(t+.002f);mx-=t+.002f;continue;}return k;}return-1;}
V cosd(V n,Rng&r){F q=sqrtf(r()),a=r()*6.2831853f;V t=norm(cross(fabsf(n.x)>.7f?V{0,1,0}:V{1,0,0},n)),b=cross(n,t);return norm(n*sqrtf(1-q*q)+t*(q*cosf(a))+b*(q*sinf(a)));}
F lamp(const Bvh&b,V p,V n,Rng&r){Cell*c=cell(p);if(!c||c->sum<=0)return 0;F u=r()*c->sum;int k=lower_bound(c->cdf.begin(),c->cdf.end(),u)-c->cdf.begin();k=min(k,(int)c->id.size()-1);F pr=(c->cdf[k]-(k?c->cdf[k-1]:0))/c->sum;const Li&l=L[c->id[k]];V v=l.p-p;F d=len(v);v=v*(1/d);F q=dot(v,n);if(q<=0)return 0;F w=l.i*q/(d*d+.02f);if(l.dir){F k2=-dot(v,l.n);w*=l.c>0?min(1.f,max(0.f,(k2-l.c+.25f)/.35f)):max(0.f,k2);}if(w<=0)return 0;F t;V o=p;if(trace(b,o,v,d-.03f,t,r,true)>=0)return 0;return min(w/pr,16.f);}
F sun(const Bvh&b,V p,V n,Rng&r){F h=(r()*9-4.5f)*.2618f,la=.211f,de=-.262f,al=asinf(sinf(la)*sinf(de)+cosf(la)*cosf(de)*cosf(h));V d={-cosf(de)*sinf(h),sinf(al),-(sinf(de)*cosf(la)-cosf(de)*sinf(la)*cosf(h))};F q=dot(d,n);if(q<=0)return 0;F t;return trace(b,p,d,1e9,t,r,true)>=0?0:q;}
bool path(const Bvh&b,V o,V n,F*res,Rng&r){const F ip=.31831f;F thr=1;res[2]+=lamp(b,o,n,r)*ip;for(int k=0;k<4;k++){V d=cosd(n,r);F t;int h=trace(b,o,d,1e9,t,r);if(h<0){res[0]+=thr*(d.y>0?.75f+.35f*d.y:.3f);return true;}const Tri&T=b.t[h];V m=T.n;if(dot(m,d)>0){if(T.kind==0)return k>0;m=m*-1;}o=o+d*t+m*.004f;thr*=T.alb;if(thr<.02f)break;n=m;res[1]+=thr*sun(b,o,n,r)*ip;res[2]+=thr*lamp(b,o,n,r)*ip;}return true;}
int main(int ac,char**av){spp=atoi(av[1]);FILE*f=fopen("cache/scene.bin","rb");int h[6];auto rd=[&](void*p,size_t n){if(fread(p,1,n,f)!=n)exit(1);};rd(h,24);for(int s=0;s<2;s++){for(int i=0;i<h[s];i++){F v[11];rd(v,44);Tri T;T.a={v[0],v[1],v[2]};T.e1=V{v[3],v[4],v[5]}-T.a;T.e2=V{v[6],v[7],v[8]}-T.a;T.n=norm(cross(T.e1,T.e2));T.alb=v[9];T.kind=v[10];S[s].t.push_back(T);}S[s].build(0,h[s]);}
 for(int i=0;i<h[2];i++){F v[8];rd(v,32);Li l;l.p={v[0],v[1],v[2]};l.n={v[3],v[4],v[5]};l.dir=dot(l.n,l.n)>.1;l.i=v[6];l.c=v[7];L.push_back(l);}for(int i=0;i<h[3];i++){F v[15];rd(v,60);Qd q;for(int k=0;k<4;k++)q.p[k]={v[k*3],v[k*3+1],v[k*3+2]};q.w=v[12];q.h=v[13];q.den=v[14];Q.push_back(q);}for(int i=0;i<h[4];i++){V v;rd(&v,12);P.push_back(v);}fclose(f);
 G.resize(GX*GY*GZ);for(int y=0;y<GY;y++)for(int z=0;z<GZ;z++)for(int x=0;x<GX;x++){Cell&c=G[(y*GZ+z)*GX+x];V p={x-1.5f,y*1.5f+.25f,z-1.5f};for(size_t i=0;i<L.size();i++){V d=L[i].p-p;F q=dot(d,d);if(q>120)continue;F w=L[i].i/(q+.6f);if(w<.004f)continue;c.sum+=w;c.id.push_back(i);c.cdf.push_back(c.sum);}}
 vector<vector<F>>out(Q.size());atomic<int>nx(0);auto work=[&](int id){int qi;while((qi=nx++)<(int)Q.size()){const Qd&q=Q[qi];Rng r{uint32_t(qi*7919+13)};int w=q.w,H=q.h;V nn=norm(cross(q.p[1]-q.p[0],q.p[2]-q.p[0]));F lu=len(q.p[1]-q.p[0]),lv=max(1e-6f,len(q.p[3]-q.p[0])),iu=min(.03f,lu*.2f)/lu,iv=min(.03f,lv*.2f)/lv;vector<F>D(w*H*3),ok(w*H);int s=q.den<1?spp/2+1:spp;
   for(int y=0;y<H;y++)for(int x=0;x<w;x++){F res[3]={0,0,0};int bad=0,c=0;for(int k=0;k<s;k++){F a=(x+(r()-.5f)*.8f)/(w-1),b=(y+(r()-.5f)*.8f)/(H-1);a=min(1-iu,max(iu,a));b=min(1-iv,max(iv,b));V p=q.p[0]*((1-a)*(1-b))+q.p[1]*(a*(1-b))+q.p[2]*(a*b)+q.p[3]*((1-a)*b)+nn*.006f;F e[3]={0,0,0};if(path(S[0],p,nn,e,r)){c++;for(int m=0;m<3;m++)res[m]+=e[m];}else if(++bad>s*.4f&&k>7)break;}
    int i=y*w+x;if(c>s*.5f){ok[i]=1;for(int m=0;m<3;m++)D[i*3+m]=res[m]/c;}}
   for(int it=0;it<10;it++){vector<F>nk=ok;int left=0;for(int y=0;y<H;y++)for(int x=0;x<w;x++){int i=y*w+x;if(ok[i]>0)continue;int c=0;F e[3]={0,0,0};for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=H)continue;int j=Y*w+X;if(ok[j]>0){c++;for(int m=0;m<3;m++)e[m]+=D[j*3+m];}}if(c){for(int m=0;m<3;m++)D[i*3+m]=e[m]/c;nk[i]=.02f;}else left++;}ok=nk;if(!left)break;}
   if(w>2||H>2)for(int ps=0;ps<4;ps++){vector<F>E(D.size());int st=ps==0?1:ps==1?2:ps==2?3:1,R=2;F tol=ps==0?1.2f:ps==1?.6f:.3f;for(int y=0;y<H;y++)for(int x=0;x<w;x++)for(int m=0;m<3;m++){F c0=0,cw=0;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int X=min(w-1,max(0,x+dx)),Y=min(H-1,max(0,y+dy));F g=(dx?1:2)*(dy?1:2);c0+=D[(Y*w+X)*3+m]*g;cw+=g;}c0/=cw;F su=0,t=0;for(int dy=-R;dy<=R;dy++)for(int dx=-R;dx<=R;dx++){int X=x+dx*st,Y=y+dy*st;if(X<0||Y<0||X>=w||Y>=H)continue;int j=Y*w+X;F v=D[j*3+m],df=(v-c0)/(.012f+tol*c0),g=expf(-(dx*dx+dy*dy)*.35f-df*df)*max(ok[j],.01f);su+=v*g;t+=g;}E[(y*w+x)*3+m]=t>0?su/t:c0;}D=E;}
   out[qi]=D;}};
 int nt=max(2u,thread::hardware_concurrency()-1);vector<thread>T;for(int i=0;i<nt;i++)T.emplace_back(work,i);for(auto&t:T)t.join();
 FILE*o=fopen("cache/light.bin","wb");for(auto&d:out)fwrite(d.data(),4,d.size(),o);V dr[6]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};Rng r{99};for(V p:P)for(V d:dr){F e[3]={0,0,0};int c=0;for(int k=0;k<600;k++){F q[3]={0,0,0};if(path(S[1],p,d,q,r)){c++;for(int m=0;m<3;m++)e[m]+=q[m];}}for(int m=0;m<3;m++)e[m]/=max(c,1);fwrite(e,4,3,o);}fclose(o);printf("quads %zu tris %zu lights %zu\n",Q.size(),S[0].t.size(),L.size());}
