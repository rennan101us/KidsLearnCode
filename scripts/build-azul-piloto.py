"""Gera o estudo animado a partir das três vistas aprovadas do Azul."""
from pathlib import Path
from math import sin, cos, pi
from xml.etree import ElementTree as ET
import re

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "docs/art/arcos"
OUT = ART / "movimento-azul"
OUT.mkdir(exist_ok=True)
FOREST = ROOT / "assets/Dragon/dragon_land_forest/flying_side_layers"
NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", NS)
CYCLES = {"idle": (48, 4.2), "walk": (24, pi/4), "riding": (1, 0)}


def xml(node):
    return ET.tostring(node, encoding="unicode").replace(f' xmlns="{NS}"', '')


def group(art, transform="", attr=""):
    return f'<g transform="{transform}" {attr}>{art}</g>'


def move(art, x=0, y=0):
    return group(art, f"translate({x:.2f} {y:.2f})")


def rotate(art, deg, x, y):
    return group(art, f"rotate({deg:.2f} {x} {y})")


def use(*names):
    return ''.join(f'<use href="#{name}"/>' for name in names)


def svg(title, defs, art, w=320, h=512):
    return (f'<svg xmlns="{NS}" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<title>Azul · {title}</title><defs>{defs}</defs>\n{art}</svg>\n')


def load_pose(name):
    root = ET.parse(ART / f'azul-piloto{name}.svg').getroot()
    defs = list(root.find(f'{{{NS}}}defs'))
    parts = list(root)[2:]
    if name == '-costas':
        # O grupo base das costas desloca o corpo inteiro em quatro unidades.
        parts = list(parts[0]) + parts[1:]
    for part in parts:
        for eye in part.findall('.//{*}g'):
            if eye.get('id') not in ('eye', 'eye-l', 'eye-r'):
                continue
            # A sobrancelha permanece imóvel na piscada.
            for pupil in list(eye)[:3]:
                pupil.set('data-lid','open')
    return defs, parts


def artwork(name, closed=False):
    defs, parts = load_pose(name)
    if closed:
        for part in parts:
            for eye in part.findall('.//{*}g'):
                if eye.get('id') not in ('eye','eye-l','eye-r'):
                    continue
                for lid in eye.findall("./*[@data-lid='open']"):
                    eye.remove(lid)
                x = {'eye':221,'eye-l':119,'eye-r':120}[eye.get('id')]
                r = 14 if name else 20
                ET.SubElement(eye,'path',{'d':f'M{x-r} 168q{r} -23 {2*r} 0',
                    'fill':'none','stroke':'#57210d','stroke-width':'5','stroke-linecap':'round'})
        # Somente a cabeça muda, mantendo o mesmo registro.
        return xml(next(p for p in parts if p.get('id')=='head')).replace('id="','id="closed-')
    return ''.join(xml(p) for p in defs+parts)


def limb(d, color, width):
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'


def side_leg(i, s, c, bob):
    # O pé avança no ar e fica com a sola horizontal durante o apoio.
    lift = max(0, -i*s)
    x = 157 + i*51*c
    y = 456 - 32*lift
    knee = 158 + i*25*c + 20*lift
    ky = 406 - 17*lift + bob/2
    leg = limb(f'M158 {376+bob}L{knee} {ky}L{x} {y}', '#ffbc7f' if i==1 else '#dd8a50', 38)
    leg += move(rotate('<path fill="url(#denim)" d="M130 359H185V396Q159 402 130 396Z"/>',-i*19*c,158,359),0,bob)
    shoe = move(rotate(use('shoe'), 9*lift,157,470), x-157,y-456)
    return group(leg+shoe,attr=f'data-leg="{i}"')


def side_body(mode,s,c,bob):
    top = use('shirt')
    if mode=='walk':
        far = side_leg(-1,s,c,bob)
        near = side_leg(1,s,c,bob)
        far_arm = rotate(use('arm-side'), -32*c,157,279)
        near_arm = rotate(use('arm-side'), 32*c,157,279)
        return far + move(far_arm,0,bob) + near + move(use('shorts')+top+near_arm,0,bob)
    if mode=='riding':
        # O quadril fica na sela, o joelho avança e o tornozelo recua.
        thigh = ('<path fill="url(#denim)" d="M122 346Q149 320 180 343L222 362Q232 365 227 375L206 404Q201 411 194 406L144 386Q116 375 122 346"/>'
                 '<path fill="#286070" d="M149 344Q165 339 188 351L221 366L205 390Q199 368 149 344" opacity=".5"/>'
                 '<path fill="#0b3641" d="M219 361L228 367L204 408L196 406Z"/>')
        shin = '<path fill="url(#arm)" d="M191 383L224 387L202 439L163 430Z"/>'
        shoe = move(rotate(use('shoe'),-5,157,465),24,-26)
        arm = rotate(use('arm-side'),-53,157,279)
        return shin+thigh+rotate(top,7,163,345)+shoe+arm
    return use('legs','shoe','shorts')+move(top+rotate(use('arm-side'),1.7*s,157,279),0,bob)


def straight_body(mode,s,c,bob,back):
    legs,arms='',''
    for i,tag in [(-1,'l'),(1,'r')]:
        leg = use('leg-'+tag,'shoe-'+tag)
        arm = use('arm-'+tag)
        if mode=='riding':
            # Joelhos abertos sobre o dorso, solas niveladas.
            knee = ('<path fill="url(#arm)" d="M70 383L110 392L99 441H59Z"/>'
                    '<path fill="url(#denim)" d="M109 343H161V382L108 407Q103 410 98 406L61 388Q63 359 109 343Z"/>'
                    '<path fill="#255769" d="M62 383Q87 389 109 405L104 409L60 390Z"/>')
            legs += group(knee,'translate(322 0) scale(-1 1)' if i==1 else '')
            legs += move(use('shoe-'+tag),50*i,-25)
            arm = rotate(arm,i*(8 if back else 19),161+40*i,273)
        elif mode=='walk':
            step = s*i*(-1 if back else 1)
            legs += move(leg,0,-23*max(0,step))
            arm = rotate(arm,7*c,161+40*i,273)
            arm = move(arm,0,i*c*4)
        else:
            legs += leg
            arm = rotate(arm,i*s*1.7,161+40*i,273)
        arms += arm
    shirt=use('shirt')
    upper = shirt+arms if mode=='riding' and not back else arms+shirt
    pants = '' if mode=='riding' else use('shorts')
    return move(legs+move(pants+upper,0,bob),-4 if back else 0)


def pose(direction,mode,t):
    side = direction in ('east','west')
    back = direction=='north'
    s,c=sin(2*pi*t), cos(2*pi*t)
    bob = -5*s*s if mode=='walk' else -2.8*sin(4*pi*t) if mode=='idle' else 0
    head = 'closed-head' if mode=='idle' and .73<=t<.79 else 'head'
    if side:
        body=side_body(mode,s,c,bob)
        face=use(head,'hair-locks','ear-side')
    else:
        body=straight_body(mode,s,c,bob,back)
        face=use('ears','nape','hair-locks') if back else use('ear-l','ear-r',head)
    if mode=='riding' and side:
        face=move(rotate(face,5,163,232),13,2)
    else:
        tilt=1.1*s if mode=='idle' else .85*c if mode=='walk' else 0
        face=move(rotate(face,tilt,160,231),0,bob*1.4)
    return group(body+face,'translate(320 0) scale(-1 1)' if direction=='west' else '')


def cycle(frames,duration):
    count=len(frames)
    if count==1:
        return frames[0]
    out=[]
    for k,art in enumerate(frames):
        stops=sorted({0,k,k+1,count})
        times=';'.join(f'{x/count:.8f}' for x in stops)
        values=';'.join(str(int(x==k)) for x in stops)
        anim=(f'<animate attributeName="opacity" calcMode="discrete" dur="{duration:.6f}s" '
              f'repeatCount="indefinite" keyTimes="{times}" values="{values}"/>')
        out.append(group(anim+art,attr=f'opacity="{int(k==0)}"'))
    return '\n'.join(out)


def prefix_ids(art, prefix):
    return re.sub(r'(id="|href="#|url\(#)([\w.-]+)',
                  lambda m:m[1]+prefix+m[2],art)


def dragon(layer,k):
    root=ET.parse(FOREST/f'{layer}_{k+1}.svg').getroot()
    art=xml(root[0])
    art=prefix_ids(art,f'{layer}{k}-')
    return art,root[0].get('transform').split(' scale')[0]


def build():
    for direction,source in [('south',''),('east','-direita'),('north','-costas'),('west','-direita')]:
        for mode,(n,duration) in CYCLES.items():
            defs=artwork(source)
            if mode=='idle' and direction!='north':
                defs+=artwork(source,True)
            frames=[pose(direction,mode,k/n) for k in range(n)]
            title=mode+'-'+direction
            (OUT/f'{title}.svg').write_text(svg(title,defs,cycle(frames,duration)))
            if n>1:
                strip=''.join(move(frame,320*k) for k,frame in enumerate(frames))
                (OUT/f'{title}-strip.svg').write_text(svg(title,defs,strip,320*n))
    frames=[]
    for k in range(8):
        rear,center=dragon('back',k)
        front,_=dragon('front',k)
        angle = -2.5*sin(k*pi/4)
        rider=rotate(group(pose('east','riding',0),'translate(-83 -137) scale(.42)'),angle,0,0)
        frames.append(rear+group(rider,center)+front)
    (OUT/'forest.svg').write_text(svg('Forest',artwork('-direita'),cycle(frames,.8),440,440))


def preview():
    cards=[]
    for state,title in [('idle','Repouso'),('walk','Caminhada'),('riding','Montaria')]:
        images=[]
        for key,label in [('south','Frente'),('east','Direita'),('north','Costas'),('west','Esquerda')]:
            name=state+'-'+key
            art=prefix_ids((OUT/(name+'.svg')).read_text(),name+'-')
            images.append(f'<figure>{art}<figcaption><a download href="{name}.svg">{label}</a></figcaption></figure>')
        cards.append(f'<section><h2>{title}</h2><div>{"".join(images)}</div></section>')
    template=Path(__file__).with_name('azul-movimento.html').read_text()
    (OUT/'index.html').write_text(template.replace('<!-- poses -->',''.join(cards))
        .replace('<!-- forest -->',prefix_ids((OUT/'forest.svg').read_text(),'forest-')))


if __name__=='__main__':
    build()
    preview()
