// Fonte única de tempo: a imagem (filme.js) e o som (feito/som.py) leem daqui. 120 bpm, 1 tempo = 0,5 s.
export const DUR = 42, ESPERA = 24, CARIMBO = 25;
export const TOPO = 5.2; // altura da pilha central quando a folha aparece

// pulos da folha 0142: [saída, chegada, x, y, z, altura]
export const PULOS = [
  [3, 3.5, 0, TOPO, 0, 2.2], [4.75, 5.5, 4.5, 0, 1.5, 2.2],
  [5.6, 6, 8, 0, 1, 1.5], [6.1, 6.5, 11.5, 0, .5, 1.5], [6.6, 7, 15, 0, 0, 1.5], [7.1, 7.5, 18.5, 0, 0, 1.5], [7.6, 8, 22, 0, 0, 1.6],
  [13.1, 13.5, 25.7, 0, 0, 1.5], [13.6, 14, 29.4, 0, 0, 1.5], [14.1, 14.5, 33, 0, 0, 1.5], [14.6, 15, 35.6, 0, 0, 1.2],
  [17.1, 17.5, 40, 0, 0, 1.4], [19, 19.5, 45.5, 0, 0, 1.6], [19.6, 20, 51, 0, 0, 1.5], [20.1, 20.5, 56.5, 0, 0, 1.5], [20.6, 21, 62, .3, 0, 1.6],
  [27, 27.5, 62, .3, 0, 2.4], [27.6, 28, 67.5, 0, 1, 1.7], [28.1, 28.5, 73, 0, 2, 1.7], [28.6, 29, 78, 0, 3, 1.6], [29.1, 29.5, 82, 0, 3.4, 1.4],
  [34.1, 34.5, 89, 0, 5, 2], [34.6, 35, 96, 0, 5, 2], [35.1, 35.5, 103, 0, 4, 2], [35.6, 36, 107.3, 0, 3, 1.8],
  [37.5, 38, 107.3, 0, 3, 2.2],
];
// a outra folha: 58% de confiança, vai para a fila humana
export const PULOS_58 = [[13.4, 13.5, 40, 0, 0, 0], [16.6, 17, 38, 0, 3.2, 1.3], [17.1, 17.5, 35.6, 0, 5.4, 1.2]];
export const MARCAS = [11, 11.5, 12];      // Auto, Sinistro, 91%
export const LEITURA = [8.5, 10.5];
export const PONTEIRO = [[15.5, 58], [17.7, 91]];
export const CANCELA = 18.25, ESMAGA = 31, LETRAS = 36;
