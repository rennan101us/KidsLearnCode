// RGBA frames from scene.cjs to RGB24.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
constexpr int W=1672,H=941;
using RGB=unsigned char[3];
unsigned char src[H][W][4]; RGB frame[H][W];
double sat(double a){return clamp(a,0.,1.);}
double ease(double a){a=sat(a);return a*a*(3-2*a);}
double sq(double x){return x*x;}
struct Point{double x,y;};
double t;
void light(double x,double y,double r,double h,double strength,double red,double green,double blue){
 for(int j=max(0,int(y-h));j<min(H,int(y+h+1));j++)
 for(int i=max(0,int(x-r));i<min(W,int(x+r+1));i++){
 double f=strength*sq(sat(1-sq((i-x)/r)-sq((j-y)/h)));
 auto &c=frame[j][i]; c[0]+=(255-c[0])*sat(f*red);c[1]+=(255-c[1])*sat(f*green);c[2]+=(255-c[2])*sat(f*blue);}
}
// Procedural surf pass. Two translucent layers and a faster breaking lip.
// All oscillators complete whole cycles in eight seconds.
void surf(){
 for(int layer=0;layer<2;layer++){
 for(int x=0;x<W;x++){
 double a=.018*x+(4+layer)*t+layer*2.1;
 double b=.043*x+7*t+.7*sin(a);
 double energy=.5+.5*cos(a);
 double edge=918+29*layer-20*cos(a)-10*sin(b)-5*sin(3*b+.8*cos(a))
             -91*ease((x-1440.)/240)-53*ease((660.-x)/220);
 double opacity=ease((x-416.)/110);
 if(!opacity)continue;
 for(int y=max(0,int(edge-12));y<H;y++){
 double d=y-edge;
 double lace=sin(.125*x+.15*d+9*t)+sin(.22*x-.12*d+8*t)+.55*cos(.34*x+.31*d+11*t);
 double white=ease((10+8*energy+6*lace-d)/13)+.38*ease((lace-1.15)/.8)*ease((55-d)/30);
 white=sat(white);
 double alpha=opacity*ease((d+5+3*lace)/7)*(.49+.39*white);
 double glow=exp(-max(d,0.)/25);
 auto &c=frame[y][x];
 double col[]={8+38*glow,99+103*glow,148+83*glow};
 for(int k=0;k<3;k++)c[k]=c[k]*(1-alpha)+alpha*(col[k]*(1-white)+(k?255:223)*white);
 }
 if(x%3==0){
 double s=2+3*energy+1.4*sin(.51*x+9*t);
 light(x,edge-3+4*sin(.27*x+8*t),s*1.6,s,.65,.8,1,1);
 }
 }
 }
}
int main(){
 for(int n=0;n<240;n++){
 if(fread(src,1,sizeof src,stdin)!=sizeof src)return 1;
 t=n*M_PI/120;
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)
 for(int k=0;k<3;k++)frame[j][i][k]=src[j][i][k];
 // Work in the local frame of Baleio. The shoe translates as a whole.
 // Blend the load below each sole, with no second write from another foot.
 const double zoom=1.034+.004*cos(t),roll=.0028*sin(2*t-.6);
 const double bob=12*sin(2*t)+2*sin(4*t-.65);
 auto sampleY=[&](int x,int y,double pos,double shade){
 int i=int(pos);double fraction=pos-i;
 for(int k=0;k<3;k++)frame[y][x][k]=round((src[i][x][k]*(1-fraction)+src[i+1][x][k]*fraction)*(1-shade));
 };
 for(int y=445;y<695;y++)for(int x=975;x<1550;x++){
 double sink=0,shade=0;
 for(Point sole:{Point{1035,604},Point{1190,596},Point{1266,576},Point{1410,548}}){
 double cx=836+zoom*(sole.x-836+10*sin(t)-(sole.y-640)*roll);
 double cy=470+zoom*(sole.y-470+bob+(sole.x-836)*roll);
 double load=.5+.5*cos(2*t+1.15+(sole.x>1230?.38:0));
 if(abs(x-cx)>65)continue;
 double dx=x-cx,dy=y-cy+dx*.18;
 double pressure=ease((65-abs(dx))/20)*ease((82+dy)/35)*ease((40-dy)/36);
 sink=max(sink,(2.5+1.5*load)*pressure);
 shade=max(shade,.22*load*pressure*exp(-sq((dy-sink-3)/5)));
 }
 if(sink>.001)sampleY(x,y,y-sink,shade);
 }
 // Jaw hinges at the left corner. Move the lower lip up on the downbeat.
 double close=.5+.5*sin(2*t-.14);
 for(int j=670;j<912;j++)for(int i=1280;i<1650;i++){
 double x=(i-836)/zoom+836-10*sin(t);
 double y=(j-470)/zoom+470-bob-(x-836)*roll;
 double jaw=ease((x-1305)/178)*ease((1625-x)/92)*ease((y-691)/104)*ease((888-y)/75);
 if(jaw>0)sampleY(i,j,j+25*close*jaw,0);
 }
 // Flowing highlights follow the water, leaving the dark tentacles intact.
 for(int y=520;y<H;y++)for(int x=0;x<W;x++){
 auto &c=frame[y][x];
 if(c[1]<116||c[1]<c[0]+24||c[2]<c[0]+40)continue;
 double water=ease((y-818.)/55);
 if(x<215|| (x<550&&y>710)||x>1580)water=1;
 if(!water)continue;
 double phase=x*.034+y*.071+6*t+1.7*sin(y*.042-3*t);
 double f=water*ease((c[1]-116.)/100)*(.14+.28*pow(.5+.5*sin(phase),5));
 c[0]+=(255-c[0])*f;c[1]+=(255-c[1])*f;c[2]+=(255-c[2])*f;
 }
 // Short-lived threads of foam around the tail behind the front wave.
 for(int i=0;i<3;i++){
 double cx[]={127,350,484},cy[]={594,799,792};
 for(int j=0;j<144;j++){
 double a=j/144.,phase=6*t+11*a+2*i;
 double x=cx[i]+142*(a-.5)+5*sin(t);
 double y=cy[i]-34*sin(a*M_PI)+7*sin(phase)+4*sin(phase*2);
 light(x,y,4,3+sin(phase),.36*sq(sin(phase))*sin(a*M_PI),.8,1,1);
 }}
 surf();
 double flare=.5+.5*cos(3*t);
 light(382,54,194,169,.21+.51*flare,1,.64,.22);
 for(int i=0;i<=110;i++){
 double theta=-3.05+i*.033;
 light(274+101*cos(theta),91+101*sin(theta),35,35,.009+.104*flare,1,.55,.21);
 }
 light(133,45,200,170,.45*pow(max(0.,cos(2*t+.4)),70),.7,.4,1);
 double pulse=pow(.5+.5*cos(4*t),2)*ease(abs(n-121)/6.);
 for(Point eye:{Point{293,274},Point{367,299}}){
 double y=eye.y+2*sin(t);
 double r=eye.x<350?1:.67;
 light(eye.x+2*sin(t),y,82*r,58*r,.12+.62*pulse,1,.006,.006);
 light(eye.x,y,29*r,20*r,.22+.7*pulse,1,.095,.018);
 }
 light(995+10*sin(t),449+12*sin(2*t),108,104,.29+.17*sin(6*t),1,.49,.98);
 mt19937 rng(57);auto R=[&](){return rng()/4294967296.;};
 for(int i=0;i<850;i++){
 double x=R()*W,y=R()*H,z=R(),p=fmod(R()+t/(2*M_PI)*(2+i%5),1.);
 double f=sin(p*M_PI),r=1+z*4;
 if(i<700){
 // Droplet trajectories launch from the individual crests.
 static const Point crests[]={{140,594},{378,799},{824,873},{1160,863},{1645,811},{613,748}};
 auto crest=crests[i%6];
 x=crest.x+R()*146-44;y=crest.y+R()*59+11*sin(5*t+.02*x);
 if(i%6>=2&&i%6<=4){
 y=917-20*cos(.018*x+4*t)-91*ease((x-1440)/240);
 }
 // Separate the distant mist, wake and near spray by speed and size.
 if(i%6==0||i%6==5){r*=.59;x+=3*sin(t);}
 else {r*=1.04;x+=18*sin(t);}

 x-=p*(48+z*98);y-=4*p*(1-p)*(16+z*87);
 light(x,y,r,r*(1+1.7*abs(1-2*p)),f,.8,1,1);
 if(i%4==0)light(x,y,r*3,r*3,.18*f,.4,.93,1);
 }else{
 if(i<740){x=995+10*sin(t)+(34+p*64)*cos(7*z+t*2);y=449+12*sin(2*t)+(34+p*64)*sin(7*z+t*2);}
 else{x-=p*96;y-=p*89;}
 f=pow(f,6);light(x,y,r*4,r*4,.24*f,1,.7,.4);
 light(x,y,r*.61,r*3,f,1,.96,.73);light(x,y,r*2,r*.63,f,1,.96,.73);}
 }
 fwrite(frame,1,sizeof frame,stdout);
 }
}
