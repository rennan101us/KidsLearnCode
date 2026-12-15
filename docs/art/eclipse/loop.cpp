// RGBA frames from actors.cjs to RGB24.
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
Point grid[237][420];
double t;
Point motion(double x,double y){
 auto mask=[&](double a,double b,double w,double h){return ease(1.55*(1-sq((x-a)/w)-sq((y-b)/h)));};
 double u=0,v=0;
 // Only lateral sway, at most four output pixels per arm.
 double sway=0;
 for(auto p:{Point{24,35},Point{78,178},Point{227,150},Point{51,293},Point{120,347}}){
 double width=p.x>200?38:p.y<60?34:65;
 sway+=1.4*mask(p.x,p.y,width,35)*sin(2*t+p.y*.04);
 }
 v+=mask(107,111,89,71)*3*sin(2*t);
 // flight and hinged wings
 double fly=mask(313,80,160,92);
 v+=fly*(6*sin(4*t)+4*cos(11*t-.6));u+=fly*4*cos(2*t);
 v+=mask(233,119,45,24)*5*sin(6*t+x*.08);
 // Shared deck transform. The region around Pingo rides rigidly with Brutus.
 const double heave=6.4*sin(2*t)+1.1*sin(4*t-.65);
 double deck=ease((y-137)/40)*ease((x-70)/31);
 deck=max(deck,ease((x-383)/52)*ease((y-80)/34));
 double pingo=ease((x-131)/26)*ease((231-x)/28)*ease((y-133)/24)*ease((225-y)/19);
 deck=max(deck,pingo);
 u=u*(1-deck)+deck*1.8*cos(2*t);
 v=v*(1-deck)+deck*(heave+.004*(x-370)*sin(2*t-.7));
 // Breathing and shoulder rotations, with a common wrist constraint.
 auto pivot=[&](double a,double b,double angle,double m){
 u-=(y-b)*angle*m;v+=(x-a)*angle*m;};
 for(auto p:{Point{451,155},Point{522,140},Point{349,183}}){
 double breath=sin(3*t+p.x*.055);
 double m=mask(p.x,p.y,p.x>400?44:28,p.x>400?53:32)*(1-pingo);
 v+=m*1.65*breath; pivot(p.x,p.y+21,.028*cos(3*t+p.x*.055),m);
 }
 pivot(426,171,.143*sin(3*t+.7),mask(407,181,26,21));
 pivot(538,174,.165*sin(3*t-.5),mask(553,170,20,20));
 v+=3.3*sin(3*t+.2)*mask(480,188,29,16);
 pivot(362,192,.09*cos(3*t),mask(376,177,20,18));
 // Wind travels from the hair roots into the tips and fabric hems.
 for(auto p:{Point{431,133},Point{317,193},Point{321,212}}){
 double m=mask(p.x,p.y,14,13);
 double wind=4*t+.09*x+.06*y;
 u+=m*1.45*cos(wind);v+=m*(2.6*sin(wind)+.65*sin(7*t+.14*x));
 }
 v+=mask(250,311,103,38)*6.2*sin(2*t-1.4);
 // Keep the whole face on one transform. Blend at the neck and beyond
 // the hairline, with clearance for the full vertical travel of the whale.
 auto box=[&](double l,double r,double top,double bottom,double margin){
 return ease(1+min({x-l,r-x,y-top,bottom-y})/margin);
 };
 double head=box(495,550,104,163,12);
 double breath=sin(3*t+522*.055);
 u+=(1.8*cos(2*t)-u)*head;
 v+=(heave+.61*sin(2*t-.7)+1.65*breath-v)*head;
 // Only the outer ends of the pigtails respond to the breeze.
 v+=1.8*sin(4*t+.5)*mask(484,162,12,11)*ease((500-x)/12);
 v+=1.7*sin(4*t-.2)*mask(559,151,10,9)*ease((x-550)/8);
 // One translation for Pingo, Brutus, Vlad and Carmilla, including their silhouettes.
 double group=ease((x-128)/23)*ease((336-x)/18)*ease((y-130)/22)*ease((279-y)/18);
 // Include the sailor at the tail, from cap to shoes.
 group=max(group,box(90,155,186,266,17));
 u=(u+sway)*(1-group)+group*1.8*cos(2*t);
 v=v*(1-group)+group*heave;
 return {u*W/640*ease(min(x,640-x)/33),v*H/360*ease(min(y,360-y)/31)};
}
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
 for(int j=0;j<=236;j++)for(int i=0;i<=418;i++)grid[j][i]=motion(i*4.*640/W,j*4.*360/H);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 double a=(x%4)*.25,b=(y%4)*.25;
 auto p=&grid[y/4][x/4],q=p+420;
 auto mix=[&](double Point::*d){return (1-b)*((1-a)*(p[0].*d)+a*(p[1].*d))+b*((1-a)*(q[0].*d)+a*(q[1].*d));};
 double X=clamp(x-mix(&Point::x),0.,W-1.001),Y=clamp(y-mix(&Point::y),0.,H-1.001);
 int i=X,j=Y; a=X-i;b=Y-j;
 for(int k=0;k<3;k++)frame[y][x][k]=.5+(1-b)*((1-a)*src[j][i][k]+a*src[j][i+1][k])+b*((1-a)*src[j+1][i][k]+a*src[j+1][i+1][k]);}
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
 surf();
 light(398,67,164,146,.27+.17*sin(3*t),1,.63,.2);
 light(133,45,200,170,.45*pow(max(0.,cos(2*t+.4)),70),.7,.4,1);
 double pulse=pow(.5+.5*cos(4*t),2);
 for(Point eye:{Point{311,280},Point{382,304}}){
 double y=eye.y+7.8*sin(2*t);
 double r=eye.x<350?1:.67;
 light(eye.x,y,82*r,58*r,.12+.62*pulse,1,.006,.006);
 light(eye.x,y,29*r,20*r,.22+.7*pulse,1,.095,.018);
 }
 light(990,449+17*sin(2*t),108,104,.29+.17*sin(6*t),1,.49,.98);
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
 r*=.92;
 x-=p*(48+z*98);y-=4*p*(1-p)*(16+z*87);
 light(x,y,r,r*(1+1.7*abs(1-2*p)),f,.8,1,1);
 if(i%4==0)light(x,y,r*3,r*3,.18*f,.4,.93,1);
 }else{
 if(i<740){x=990+(34+p*64)*cos(7*z+t*2);y=449+(34+p*64)*sin(7*z+t*2);}
 else{x-=p*96;y-=p*89;}
 f=pow(f,6);light(x,y,r*4,r*4,.24*f,1,.7,.4);
 light(x,y,r*.61,r*3,f,1,.96,.73);light(x,y,r*2,r*.63,f,1,.96,.73);}
 }
 fwrite(frame,1,sizeof frame,stdout);
 }
}
