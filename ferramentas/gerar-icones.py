# Ícone: a semana como uma barra, com anilhas de musculação (azul) à esquerda e de corrida (amarelo) à direita.
# Uso: python ferramentas/gerar-icones.py
from PIL import Image, ImageDraw
from pathlib import Path
S = 2048; TINTA, AZUL, AMARELO, FUNDO = '#12181C', '#2340C7', '#FFC21A', '#E9ECEE'
im = Image.new('RGB', (S, S), FUNDO); d = ImageDraw.Draw(im); m = S // 2
def bloco(x, y, l, a, r, cor): d.rounded_rectangle((x, y, x+l, y+a), r, fill=cor)
bloco(0, m-62, S, 124, 0, TINTA)                       # barra de ponta a ponta
L, V, B = 250, 44, 26                                  # largura da anilha, vão e borda
def anilha(x, alt, cor):
    bloco(x, m-alt//2, L, alt, 60, TINTA); bloco(x+B, m-alt//2+B, L-2*B, alt-2*B, 40, cor)
c = 130                                                # metade do cabo, no meio
anilha(m-c-L, 900, AZUL); anilha(m-c-2*L-V, 1240, AZUL)
anilha(m+c, 900, AMARELO); anilha(m+c+L+V, 1240, AMARELO)
out = Path(__file__).parent.parent/'app'/'icones'; out.mkdir(exist_ok=True)
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(out/f'icone-{n}.png')
