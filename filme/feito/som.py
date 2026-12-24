"""Trilha e efeitos do filme, sintetizados só com numpy. Uso: python3 feito/som.py saida.wav"""
import json, pathlib, subprocess, sys, wave
import numpy as np

AQUI = pathlib.Path(__file__).resolve().parent
T = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    f"import('{(AQUI.parent / 'tempo.js').as_uri()}').then(m=>console.log(JSON.stringify(m)))"]))
SR, N = 48000, int(T["DUR"] * 48000)
rng = np.random.default_rng(142)
musica, efeito, envio = (np.zeros((N, 2)) for _ in range(3))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
eixo = lambda d: np.arange(int(d * SR)) / SR

def por(bus, t, x, g=1., pan=0., rev=.15):
    i = round(t * SR); x = np.asarray(x)[:max(0, N - i)] * g
    if i < 0 or not len(x): return
    lr = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1)
    bus[i:i + len(x)] += lr; envio[i:i + len(x)] += lr * rev

def banda(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
ruido = lambda d, lo, hi: (lambda y: y / np.abs(y).max())(banda(rng.standard_normal(int(d * SR)), lo, hi))
solta = lambda x, ms=8: x * np.minimum(1, np.arange(len(x))[::-1] / (ms * SR / 1000))

def bumbo(d=.32, f0=150, f1=48): t = eixo(d); return solta(np.sin(2 * np.pi * (f1 * t + (f0 - f1) / 28 * (1 - np.exp(-28 * t)))) * np.exp(-t * 11))
def marimba(m, d=.9): t = eixo(d); f = hz(m); return solta(np.sin(2*np.pi*f*t)*np.exp(-t*6) + .32*np.sin(2*np.pi*3.93*f*t)*np.exp(-t*19) + .1*np.sin(2*np.pi*9.2*f*t)*np.exp(-t*45))
def baixo(m, d=.4): t = eixo(d); f = hz(m); return solta(np.tanh(1.7*np.sin(2*np.pi*f*t) + .5*np.sin(4*np.pi*f*t)*np.exp(-t*9)) * np.minimum(1, t/.006) * np.exp(-t*3.2), 25)
def tapete(ms, d): # acorde de fundo, serras suaves e levemente desafinadas
    t = eixo(d); x = sum(np.sin(2*np.pi*hz(m)*det*t*k + m*k) / k**1.8 for m in ms for det in (.997, 1.003) for k in (1, 2, 3, 4)); return x * np.minimum(1, t/.25) * np.minimum(1, (d-t)/.3) / len(ms)
def palma(): x = ruido(.2, 900, 5200); t = eixo(.2); return x * (np.exp(-t*30) + .7*np.exp(-((t-.012)*300)**2) + .6*np.exp(-((t-.024)*300)**2))
def chimbal(d=.05): return ruido(d, 6500, 15000) * np.exp(-eixo(d) * 80)
def folha(d=.22, tom=2600): t = eixo(d); return ruido(d, tom*.5, tom*2.2) * np.sin(np.pi*np.minimum(1, t/d))**1.5
def sino(m, d=2.2): t = eixo(d); f = hz(m); return solta(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*c) for r, a, c in ((1, 1, 2.4), (2.01, .5, 3.6), (3.02, .25, 6), (5.4, .12, 11))))

# ---- música: Fá maior. A pilha é nua, o grupo entra quando a folha começa a correr, silêncio antes do carimbo.
ACORDES = {"F": (41, [65, 69, 72, 76]), "Dm": (38, [62, 65, 69, 72]), "Bb": (34, [58, 65, 69, 74]), "C": (36, [60, 64, 67, 74]), "Am": (45, [60, 64, 69, 72])}
seq = ["Dm", "Dm", "Bb", "F", "Dm", "Bb", "C", "F", "Dm", "Bb", "C"] # compassos de 2 s, 0 a 22
alegre = ["F", "C", "Dm", "Bb", "F", "C"]                            # 25 a 37
frase = [0, None, 2, 1, None, 3, 2, None]                            # colcheias sobre o acorde
def compasso(t0, nome, nivel):
    grave, notas = ACORDES[nome]
    por(musica, t0, tapete(notas, 2.1), .085 if nivel else .12, 0, .4)
    for i in range(8):
        t = t0 + i * .25
        if nivel and frase[i] is not None: por(musica, t, marimba(notas[frase[i]] + 12 * (nivel == 3 and i in (3, 6))), .2, -.35 + .1 * i, .3)
        if nivel: por(musica, t + (.012 if i % 2 else 0), chimbal(), .05 if i % 2 else .028, .3, .05)
        if nivel and i in (0, 3, 4, 6): por(musica, t, baixo(grave + (12 if i == 6 else 0)), .24, 0, .02)
        if nivel and i in (0, 4): por(musica, t, bumbo(), .5, 0, .03)
        if nivel > 1 and i in (2, 6): por(musica, t, palma(), .2, .1, .3)
for i, c in enumerate(seq): compasso(i * 2, c, 0 if i < 3 else 1 if i < 7 else 2)
for i, c in enumerate(alegre): compasso(25 + i * 2, c, 3)
for i, m in enumerate([65, 72, 77, 81, 84, 89]): por(musica, 38 + i * .06, marimba(m, 2), .3, -.5 + i * .2, .6)
por(musica, 37, tapete([60, 64, 67, 72], 1.1), .11, 0, .4); por(musica, 38, tapete([53, 60, 65, 69, 72, 76], 3.9), .17, 0, .5); por(musica, 38, baixo(29, 2.5), .4)
for i, m in enumerate([77, 81, 84, 88, 84, 89]): por(musica, 39 + i * .25, marimba(m, 1.4), .1, .3 - i * .1, .6)

# ---- efeitos, nos tempos exatos da imagem
for i in range(95): t = -.5 + 9 * (i / 95) ** .8; por(efeito, t, folha(.12 + .1 * rng.random(), 1500 + 2600 * rng.random()), .055 + .05 * rng.random(), rng.uniform(-.8, .8), .2)
def pulos(lista, ganho, base):
    for k, (a, b, x, y, z, h) in enumerate(lista):
        if h == 0: continue
        por(efeito, a, folha(b - a, 1900 + 250 * (k % 4)), .1 * ganho, 0, .1)
        por(efeito, b, bumbo(.13, 330, 120), .24 * ganho, 0, .12); por(efeito, b, ruido(.03, 1500, 6000) * np.exp(-eixo(.03) * 150), .16 * ganho, 0, .2)
        por(efeito, b, marimba(base + [0, 4, 7, 9, 12][k % 5], .5), .1 * ganho, 0, .3)
pulos(T["PULOS"], 1, 77); pulos(T["PULOS_58"], .7, 70)
a, b = T["LEITURA"]; t = eixo(b - a)
por(efeito, a, solta(np.sin(2*np.pi*(260*t + 85*t*t)) * (.5 + .5*np.sign(np.sin(2*np.pi*16*t))) * np.sin(np.pi*t/(b-a))**.5, 30), .05, 0, .3)
for i in range(5): por(efeito, 9.05 + i * .25, marimba(84 + i * 2, .3), .1, -.4 + i * .2, .3)
for t0 in (9.93, 10.18): por(efeito, t0, ruido(.09, 700, 3500) * np.exp(-eixo(.09) * 40), .3, 0, .1)  # tarja no CPF e no e-mail
for t0, m in zip(T["MARCAS"], (77, 81, 84)): por(efeito, t0, sino(m, 1.2), .15, 0, .4); por(efeito, t0, bumbo(.12, 500, 200), .22)
t = eixo(.34); por(efeito, 16, solta(np.tanh(3*np.sin(2*np.pi*116*t)) * np.exp(-t*5), 30), .13, .2, .2); por(efeito, 16.17, solta(np.tanh(3*np.sin(2*np.pi*98*t)) * np.exp(-t*5), 30), .13, .2, .2)
for t0 in (15.5, 17.7):
    for i in range(9): por(efeito, t0 + i * .028, ruido(.012, 2500, 8000), .08, .2, .1)
por(efeito, 18, sino(84), .2, .2, .5); por(efeito, 18.12, sino(89), .2, .2, .5); por(efeito, T["CANCELA"], folha(.35, 900), .16, .3)
# espera: 22 a 24 é um laço exato, para a página repetir até alguém carimbar
bater = np.zeros(2 * SR)
def nolaco(t, x, g):
    np.add.at(bater, (np.arange(len(x)) + round(t * SR)) % len(bater), x * g)
for k in range(2): nolaco(k, bumbo(.3, 80, 44), .34); nolaco(k + .22, bumbo(.3, 75, 42), .22)
for k in range(4): nolaco(k * .5, ruido(.015, 2500, 7000) * np.exp(-eixo(.015) * 200), .11 if k % 2 else .07)
E = T["ESPERA"]
t = eixo(.3); por(efeito, 24.7, ruido(.3, 250, 1800) * (t / .3) ** 2, .35)          # descida do carimbo
def pancada(t0, g):
    por(efeito, t0, bumbo(1.1, 120, 36), 1.0 * g, 0, .25); por(efeito, t0, bumbo(.22, 420, 110), .5 * g, 0, .2)
    x = ruido(.5, 120, 2600) * np.exp(-eixo(.5) * 14); por(efeito, t0, x, .5 * g, 0, .5)
pancada(T["CARIMBO"], 1)
for i, m in enumerate([65, 69, 72, 77, 81, 84, 89]): por(efeito, 25.03 + i * .045, sino(m), .1, -.6 + i * .2, .6)
por(efeito, 25.5, folha(.9, 700), .2, 0, .3)                                         # o carimbo sobe
t = eixo(.55); por(efeito, 30.45, solta(np.sin(2*np.pi*(1500*t - 1000*t*t)) * (t/.55), 5), .06, .1, .2); pancada(T["ESMAGA"], .8)
for i in range(64): por(efeito, 31 + i * .055, folha(.25, 2200 + 900 * rng.random()), .045, -.8 + i / 40, .3)
for i in range(15): por(efeito, 32 + i * .03, marimba(77 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 10), .3), .07, -.4 + i * .05, .3)
for ini, n in ((35.8, 9), (36.55, 12), (37.2, 6)): # letras da assinatura caindo
    for i in range(n): por(efeito, ini + .32 + i * .07, bumbo(.12, 300, 110), .2, -.5 + i / n, .15); por(efeito, ini + .32 + i * .07, marimba(65 + [0, 4, 7, 12][i % 4], .3), .07, -.5 + i / n, .3)
pancada(38, .45)

# ---- sala única para todos os sons, e a música abaixa nas pancadas
L = int(1.3 * SR); ir = np.stack([banda(rng.standard_normal(L), 250, 5000) * np.exp(-eixo(1.3)[:L] * 5.2) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0))
n2 = 1 << int(np.ceil(np.log2(N + L))); sala = np.fft.irfft(np.fft.rfft(envio, n2, 0) * np.fft.rfft(ir, n2, 0), n2, 0)[:N]
tt = np.arange(N) / SR; abaixa = np.ones(N)
for h, q in ((25, .7), (31, .6), (38, .35)): abaixa *= np.where(tt >= h, 1 - q * np.exp(-(tt - h) * 5), 1)
mix = musica * abaixa[:, None] + efeito + sala * .5
i0, i1 = 22 * SR, int(E * SR); f = SR // 20 # troca por cruzamento curto e deixa o trecho do laço puro
mix[i0 - f:i0] *= np.linspace(1, 0, f)[:, None]; mix[i0:i1] = bater[:, None]
mix[i1:i1 + int(.7 * SR)] = 0; por(mix, 24, bumbo(.3, 80, 44), .34, 0, 0); por(mix, 24.05, folha(.6, 500) , .16, 0, 0)
mix *= np.minimum(1, np.maximum(0, (T["DUR"] - tt) / .8))[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 2.6); mix *= .84 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
