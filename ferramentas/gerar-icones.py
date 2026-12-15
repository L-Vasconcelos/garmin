# Ícone: curva de pista com três raias, uma delas percorrida. Uso: python ferramentas/gerar-icones.py
from PIL import Image, ImageDraw
from pathlib import Path
S=2048; im=Image.new('RGB',(S,S),'#B5361C'); d=ImageDraw.Draw(im)
cx,cy=int(S*.98),int(S*.98)
def anel(r,cor): d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=cor)
R=[1.66,1.28,.90,.52]; L=26
anel(int(S*R[0]/2*1.06),'white'); anel(int(S*R[0]/2*1.06)-L*2,'#B5361C')
for a,b,c in ((1,2,'white'),):
    anel(int(S*R[a]/2*1.06),c); anel(int(S*R[b]/2*1.06),'#B5361C')
anel(int(S*R[3]/2*1.06),'white'); anel(int(S*R[3]/2*1.06)-L*2,'#2B663B')
out=Path(__file__).parent.parent/'app'/'icones'; out.mkdir(exist_ok=True)
for n in (180,192,512): im.resize((n,n),Image.LANCZOS).save(out/f'icone-{n}.png')
