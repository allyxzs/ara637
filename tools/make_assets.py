#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 637.

Cena: projetor de cinema antigo com dois rolos à esquerda, feixe de
luz atravessando a sala escura e tela de projeção à direita com a
ata. O GIF gira os rolos, acende o feixe e faz a ata aparecer na
tela linha a linha.
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
LARG, ALT = 820, 460

FUNDO = (14, 13, 18)
METAL = (51, 48, 62)
METAL_CLARO = (76, 70, 92)
CREME = (240, 230, 204)
PAPEL = (244, 236, 212)
TINTA = (44, 36, 18)
LATAO = (201, 162, 39)
VERMELHO = (122, 46, 34)
CINZA = (168, 156, 128)
LUZ = (255, 232, 160)


def fonte(tamanho, negrito=False, serif=True):
    if serif:
        candidatos = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if negrito
            else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        ]
    else:
        candidatos = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if negrito
            else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        ]
    for caminho in candidatos:
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def desenhar_rolo(d, cx, cy, r, giro_graus):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(23, 21, 30), outline=METAL_CLARO, width=4)
    for i in range(4):
        ang = math.radians(giro_graus + i * 90)
        fx, fy = cx + (r - 26) * math.cos(ang), cy + (r - 26) * math.sin(ang)
        d.ellipse([fx - 15, fy - 15, fx + 15, fy + 15], fill=FUNDO, outline=METAL, width=2)
    d.ellipse([cx - 13, cy - 13, cx + 13, cy + 13], fill=METAL, outline=METAL_CLARO, width=2)


def desenhar_projetor(d, giro):
    desenhar_rolo(d, 104, 168, 62, giro)
    desenhar_rolo(d, 238, 168, 62, -giro)
    d.rounded_rectangle([96, 222, 268, 306], 14, fill=METAL, outline=METAL_CLARO, width=3)
    d.text((116, 240), "PONTE DE VÍDEO", font=fonte(13, True), fill=LATAO)
    d.text((116, 278), "127.0.0.1:6370", font=fonte(11, serif=False), fill=CINZA)
    # lente acesa
    d.ellipse([262, 244, 300, 282], fill=LUZ, outline=METAL_CLARO, width=4)
    d.ellipse([272, 254, 290, 272], fill=(255, 250, 225))
    # tripé
    d.line([130, 306, 104, 368], fill=METAL, width=8)
    d.line([234, 306, 260, 368], fill=METAL, width=8)
    d.line([182, 306, 182, 368], fill=METAL, width=8)


LINHAS_ATA = [
    ("Ata — Lançamento da loja", True, TINTA),
    ("15/12/2026 · Ana, Bruno, Carla", False, CINZA),
    ("", False, TINTA),
    ("DECISÕES", True, VERMELHO),
    ("• Lançar a loja no dia 22", False, TINTA),
    ("• Orçamento aprovado", False, TINTA),
    ("TAREFAS", True, VERMELHO),
    ("☐ Bruno — roteiro até 18/12", False, TINTA),
    ("☐ Carla — página até 16/12", False, TINTA),
    ("PENDÊNCIAS", True, VERMELHO),
    ("• Fornecedor das caixas", False, TINTA),
]


def desenhar_tela(d, linhas_visiveis):
    x0, y0, x1, y1 = 452, 96, 776, 384
    d.rounded_rectangle([x0 + 26, y0 - 14, x1 - 26, y0 - 2], 6, fill=METAL)
    d.rounded_rectangle([x0, y0, x1, y1], 6, fill=PAPEL, outline=(38, 35, 46), width=5)
    d.rounded_rectangle([x0 + 26, y1 + 2, x1 - 26, y1 + 14], 6, fill=METAL)
    for i, (linha, negrito, cor) in enumerate(LINHAS_ATA[:linhas_visiveis]):
        d.text((x0 + 26, y0 + 24 + i * 24), linha, font=fonte(15, negrito), fill=cor)


def cena(giro, linhas, feixe=True):
    img = Image.new("RGB", (LARG, ALT), FUNDO)
    d = ImageDraw.Draw(img, "RGBA")
    d.text((410, 36), "ARA 637 · Ponte de Vídeo", font=fonte(27, True), fill=CREME, anchor="mm")
    d.text((410, 64), "o projetor roda, a ata acende na tela", font=fonte(14), fill=CINZA, anchor="mm")
    if feixe:
        d.polygon([(300, 254), (452, 116), (452, 364), (300, 274)], fill=(255, 232, 160, 52))
    desenhar_projetor(d, giro)
    desenhar_tela(d, linhas)
    # tira de filme no rodapé
    d.rectangle([0, ALT - 40, LARG, ALT], fill=(23, 21, 30))
    for x in range(10, LARG, 42):
        d.rounded_rectangle([x, ALT - 34, x + 16, ALT - 22], 3, fill=(58, 54, 68))
        d.rounded_rectangle([x, ALT - 16, x + 16, ALT - 5], 3, fill=(58, 54, 68))
    return img.convert("RGB")


def main():
    assets = os.path.join(RAIZ, "assets")
    os.makedirs(assets, exist_ok=True)
    cena(0, len(LINHAS_ATA)).save(os.path.join(assets, "print.png"))
    quadros = []
    for passo in range(16):
        linhas = 0 if passo < 3 else min(len(LINHAS_ATA), passo - 2)
        quadros.append(cena(passo * 24, linhas, feixe=passo >= 2))
    quadros[0].save(
        os.path.join(assets, "demo.gif"), save_all=True,
        append_images=quadros[1:], duration=240, loop=0,
    )
    print("print.png e demo.gif gerados em", assets)


if __name__ == "__main__":
    main()
