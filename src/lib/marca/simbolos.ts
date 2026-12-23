import { petalo, ruedaInterior } from './rueda';

// Portadas de las notas sin imagen: símbolos nacionales de Costa Rica.
// Cada nota recibe uno según su id y lo conserva siempre. Quitar o reordenar
// símbolos cambia las portadas ya publicadas.
//
// La bandera y el escudo no están a propósito: su uso está regulado por ley.

export const SIMBOLOS = [
  'guaria', 'yiguirro', 'guanacaste', 'venado', 'marimba', 'esferas', 'crestones',
  'manati', 'perezoso', 'cafe', 'colibri', 'morpho', 'carreta',
] as const;
export type Simbolo = (typeof SIMBOLOS)[number];
type Luz = 'maiz' | 'cielo' | 'monte' | 'guaria';

export const NOMBRES: Record<Simbolo, string> = {
  guaria: 'Guaria morada', yiguirro: 'Yigüirro', guanacaste: 'Guanacaste', venado: 'Venado cola blanca',
  marimba: 'Marimba', esferas: 'Esferas de piedra', crestones: 'Crestones', manati: 'Manatí', perezoso: 'Perezoso',
  cafe: 'Café', colibri: 'Colibrí', morpho: 'Morpho azul', carreta: 'Carreta',
};


/* ---------- Trazos ---------- */
const p = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const l = (d: string, color: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const c = (x: number, y: number, r: number, fill: string, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const o = (x: number, y: number, rx: number, ry: number, fill: string, giro = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${giro ? ` transform="rotate(${giro} ${x} ${y})"` : ''}/>`;
/** Pétalo u hoja que nace en (x, y) y apunta hacia `giro` grados (0 = arriba). */
const hoja = (x: number, y: number, largo: number, ancho: number, giro: number, fill: string, tipo: 'hoja' | 'gota' = 'hoja') =>
  `<path transform="translate(${x} ${y}) rotate(${giro})" d="M${petalo(tipo, 0, largo, ancho).map(([a, b]) => `${a.toFixed(1)} ${(-b).toFixed(1)}`).join('L')}Z" fill="${fill}"/>`;
/** Dibuja la mitad izquierda y la refleja sobre x = 160. */
const espejo = (medio: string) => `${medio}<g transform="translate(320 0) scale(-1 1)">${medio}</g>`;

/** Tonos de la sección: el fondo va en CSS (--tapa); `disco` y `suelo` son un poco más claros. */
type Tono = { disco: string; suelo: string; luz: string };
const TONOS: Record<Luz, Tono> = {
  maiz: { disco: '#FFD978', suelo: '#1F7A54', luz: '#FFC83D' },
  cielo: { disco: '#8AD3EA', suelo: '#1B5263', luz: '#F7FBFA' },
  monte: { disco: '#8FD6A5', suelo: '#17593F', luz: '#FFC83D' },
  guaria: { disco: '#EDC3E6', suelo: '#5E2F6B', luz: '#E9A3DC' },
};

// Luz de fondo de cada símbolo y dónde va el sol.
const ENCUADRE: Record<Simbolo, { luz: Luz; x: number; y: number }> = {
  guaria: { luz: 'maiz', x: 160, y: 96 },
  yiguirro: { luz: 'maiz', x: 200, y: 84 },
  guanacaste: { luz: 'maiz', x: 210, y: 80 },
  venado: { luz: 'maiz', x: 190, y: 88 },
  marimba: { luz: 'guaria', x: 160, y: 92 },
  esferas: { luz: 'cielo', x: 200, y: 84 },
  crestones: { luz: 'maiz', x: 216, y: 78 },
  manati: { luz: 'cielo', x: 170, y: 92 },
  perezoso: { luz: 'monte', x: 160, y: 96 },
  cafe: { luz: 'maiz', x: 160, y: 96 },
  colibri: { luz: 'guaria', x: 170, y: 92 },
  morpho: { luz: 'maiz', x: 160, y: 96 },
  carreta: { luz: 'cielo', x: 160, y: 104 },
};

/* ---------- Los símbolos, en 320 x 200 ---------- */
const DIBUJOS: Record<Exclude<Simbolo, 'carreta'>, (t: Tono) => string> = {
  guaria: () =>
    l('M160 110C164 150 150 180 138 210', '#4E9A5B', 7) +
    hoja(150, 190, 88, 13, 62, '#3E8A50') + hoja(146, 196, 84, 13, -58, '#57A863') +
    [0, 128, 232].map((g) => hoja(160, 98, 84, 15, g, '#CF7FC4') + hoja(160, 98, 78, 3, g, '#B563AC')).join('') +
    [64, 296].map((g) => hoja(160, 98, 90, 34, g, '#EDB0E2') + hoja(160, 98, 78, 4, g, '#D58ACB')).join('') +
    p('M160 92C140 94 136 112 142 124C128 128 124 144 136 150C138 160 150 164 160 158C170 164 182 160 184 150C196 144 192 128 178 124C184 112 180 94 160 92Z', '#8A2F92') +
    p('M160 98C149 100 147 114 151 126C154 136 166 136 169 126C173 114 171 100 160 98Z', '#FFC83D') +
    l('M160 104V146M153 110C152 124 149 134 145 142M167 110C168 124 171 134 175 142', '#5E1A66', 2.4) +
    o(160, 95, 8, 10, '#FBEAF7'),

  yiguirro: () =>
    l('M-10 164C80 150 200 172 330 150', '#6B4630', 10) + hoja(252, 158, 46, 12, 38, '#57A863') + hoja(276, 156, 42, 11, 118, '#3E8A50') + hoja(40, 157, 44, 12, -34, '#57A863') +
    l('M150 140L146 160M166 140L166 162', '#C9A24C', 4) +
    p('M92 116L28 152L40 166L112 138Z', '#6E4A31') +
    p('M84 122C92 88 126 78 152 68C160 46 184 36 204 44C220 51 224 66 218 80C212 116 188 146 148 146C116 146 88 142 84 122Z', '#A87850') +
    p('M218 78C212 116 188 146 148 146C136 146 126 145 117 143C158 138 190 112 200 80Z', '#D3A376') +
    p('M84 122C96 92 134 86 164 94C166 116 142 134 112 132C98 131 88 128 84 122Z', '#7E5539') +
    l('M100 120C118 122 138 116 152 102M112 128C130 128 146 120 158 106', '#A87850', 3) +
    p('M217 54L246 46L219 66Z', '#E0CB62') + p('M218 67L240 72L215 77Z', '#BFA845') +
    c(203, 60, 6.5, '#D9683A') + c(203, 60, 4, '#1C1210') + c(204.5, 58.5, 1.3, '#fff') +
    l('M262 42C268 46 268 54 262 58M274 34C284 42 284 58 274 66', '#F7FBFA', 3.4),

  guanacaste: (t) =>
    c(238, 74, 30, '#FFC83D') + p('M-10 172C70 150 230 150 330 170V210H-10Z', t.suelo) +
    p('M148 176C154 150 152 132 128 112L134 106C148 114 156 122 160 132C164 118 176 108 196 102L200 109C178 118 170 134 172 176Z', '#6B4630') +
    l('M152 132C140 118 116 112 96 108M168 128C188 112 210 110 226 108', '#6B4630', 5) +
    '<g fill="#1F7A54"><ellipse cx="82" cy="98" rx="50" ry="20"/><ellipse cx="238" cy="98" rx="50" ry="20"/><ellipse cx="160" cy="88" rx="92" ry="30"/></g>' +
    '<g fill="#3FA06F"><ellipse cx="104" cy="82" rx="48" ry="20"/><ellipse cx="214" cy="82" rx="48" ry="20"/><ellipse cx="160" cy="68" rx="62" ry="24"/></g>' +
    '<g fill="#8FD6A5"><ellipse cx="146" cy="58" rx="34" ry="9"/><ellipse cx="92" cy="74" rx="24" ry="6"/><ellipse cx="222" cy="74" rx="24" ry="6"/></g>',

  venado: () =>
    espejo(
      l('M140 74C132 50 104 48 96 14M124 50C112 50 100 48 86 34M106 40C108 28 114 20 122 14', '#E8D2A6', 8) +
      p('M134 88C112 66 88 64 72 74C80 98 104 108 134 104Z', '#9A6238') + p('M128 92C112 78 96 74 84 78C92 92 108 100 128 100Z', '#F0D9C2') +
      p('M161 70C140 70 126 82 126 102C126 122 138 140 142 158C144 172 150 178 161 178Z', '#B97A48') +
      p('M160 210V168C144 170 128 180 118 210Z', '#9A6238') +
      p('M161 176V210H136C140 194 148 180 161 176Z', '#F7EFE2') +
      o(141, 112, 11, 12, '#F0D9C2') + o(142, 112, 6.5, 8, '#1C1210') + c(144, 109, 2.2, '#fff') +
      p('M161 138C148 140 144 152 146 164C149 174 154 178 161 178Z', '#F7EFE2')) +
    p('M160 72C152 84 152 104 160 124C168 104 168 84 160 72Z', '#8A552F') +
    p('M148 148C150 143 170 143 172 148C172 156 165 161 160 161C155 161 148 156 148 148Z', '#1C1210') + l('M160 160V167M152 170C156 173 164 173 168 170', '#1C1210', 2.6),

  marimba: () => {
    let s = l('M24 98L296 98', '#D03A16', 9) + l('M24 98L296 98', '#FFC83D', 2.4, 'stroke-dasharray=".1 9"') + l('M24 98V188M296 98V188', '#B32F10', 7);
    for (let i = 0; i < 11; i++) {
      const x = 36 + i * 23.2, alto = 58 - i * 3.6;
      s += p(`M${x} 112H${x + 16}L${x + 13} ${112 + alto}Q${x + 8} ${120 + alto} ${x + 3} ${112 + alto}Z`, i % 2 ? '#8A552F' : '#A5683C');
    }
    for (let i = 0; i < 11; i++) {
      const x = 34 + i * 23.2, alto = 40 - i * 1.9;
      s += `<rect x="${x}" y="${104 - alto}" width="20" height="${alto * 1.5}" rx="4" fill="${['#D9A05F', '#C98A4B', '#E3B377'][i % 3]}"/>` + c(x + 10, 110 - alto, 1.9, '#2A1710') + c(x + 10, 98 + alto * 0.5 - 4, 1.9, '#2A1710');
    }
    return s + l('M118 84L70 16M196 82L250 14', '#E8D2A6', 5) + c(120, 86, 10, '#2A1710') + c(194, 84, 10, '#2A1710') + c(117, 83, 3, '#6B4630') + c(191, 81, 3, '#6B4630');
  },

  esferas: (t) => {
    const bola = (x: number, y: number, r: number) =>
      o(x + r * 0.15, y + r * 0.96, r * 1.05, r * 0.16, t.suelo) + c(x, y, r, '#8E9A97') +
      p(`M${x + r * 0.5} ${y - r * 0.866}A${r} ${r} 0 1 1 ${x - r * 0.866} ${y + r * 0.5}A${r * 1.18} ${r * 1.18} 0 0 0 ${x + r * 0.5} ${y - r * 0.866}Z`, '#66736F') +
      o(x - r * 0.4, y - r * 0.45, r * 0.26, r * 0.15, '#C3CCC8', -42) +
      c(x + r * 0.1, y + r * 0.1, r * 0.05, '#525E5B') + c(x - r * 0.35, y + r * 0.3, r * 0.04, '#525E5B') + c(x + r * 0.42, y - r * 0.2, r * 0.045, '#525E5B');
    return p('M-10 150C80 130 240 132 330 152V210H-10Z', '#1F7A54') + p('M-10 176C90 158 230 160 330 180V210H-10Z', '#17603F') +
      hoja(20, 150, 90, 13, -8, '#3FA06F') + hoja(20, 150, 80, 12, 28, '#2F8D60') + hoja(20, 150, 76, 12, -44, '#2F8D60') +
      hoja(304, 152, 84, 13, 6, '#3FA06F') + hoja(304, 152, 78, 12, -32, '#2F8D60') + hoja(304, 152, 70, 12, 42, '#2F8D60') +
      bola(236, 128, 26) + bola(146, 104, 62) + bola(66, 154, 22);
  },

  crestones: (t) =>
    [[36, 30], [84, 54], [128, 22], [206, 34], [292, 66], [262, 20], [18, 84]].map(([x, y], i) => c(x, y, i % 3 ? 1.6 : 2.4, '#F7FBFA')).join('') +
    p('M-10 150L50 112L96 134L150 100L230 130L280 108L330 138V210H-10Z', t.disco) +
    p('M66 210L84 120L94 112L104 60L116 48L126 88L134 78L146 30L160 18L170 62L178 52L190 74L198 66L212 110L222 104L250 210Z', '#7C8F95') +
    p('M116 48L126 88L122 210H98L108 120ZM160 18L170 62L166 210H140L150 110ZM198 66L212 110L222 104L250 210H196L200 130ZM178 52L190 74L188 150L180 120Z', '#4E626A') +
    p('M104 60L116 48L110 92L100 118ZM146 30L160 18L152 84L140 116ZM84 120L94 112L88 160L76 190Z', '#B9C8CC') +
    p('M-10 184C60 160 110 172 160 178C220 168 270 162 330 180V210H-10Z', '#1F7A54') +
    [24, 52, 268, 296].map((x, i) => hoja(x, 186, 26 + (i % 2) * 8, 5, -12, '#3FA06F') + hoja(x, 186, 24, 5, 16, '#3FA06F')).join(''),

  manati: (t) =>
    l('M20 34C40 26 56 42 76 34S112 26 132 34M190 26C210 18 226 34 246 26S282 18 302 26', t.luz, 3.5, 'opacity=".55"') +
    p('M86 104C62 92 40 74 22 82C8 92 8 128 22 138C40 146 62 130 88 122Z', '#6F8790') +
    p('M70 112C96 66 160 52 214 66C250 74 284 92 288 114C290 134 268 144 244 142C196 162 116 158 70 112Z', '#8FA6AE') +
    p('M76 118C116 158 196 162 244 142C262 143 278 138 285 126C250 138 214 140 180 138C140 136 104 130 76 118Z', '#B9CBD0') +
    p('M196 128C210 140 206 170 184 180C172 182 168 172 174 160C178 148 180 138 182 128Z', '#6F8790') +
    p('M262 100C278 100 292 110 290 122C288 136 272 140 260 134C250 126 250 104 262 100Z', '#A9BDC3') +
    c(276, 109, 2.6, '#33464D') + l('M262 130C270 132 280 130 286 125', '#33464D', 2.6) + c(270, 118, 1.4, '#6F8790') + c(278, 120, 1.4, '#6F8790') + c(264, 122, 1.4, '#6F8790') +
    c(238, 96, 4.6, '#1C2A30') + c(239.4, 94.6, 1.5, '#fff') +
    l('M212 80C206 92 206 106 212 116M106 90C114 82 126 76 138 74', '#6F8790', 3) +
    c(296, 78, 6, 'none', `stroke="${t.luz}" stroke-width="3"`) + c(306, 58, 4, 'none', `stroke="${t.luz}" stroke-width="2.5"`) + c(294, 44, 3, 'none', `stroke="${t.luz}" stroke-width="2"`) +
    [36, 58, 118, 138].map((x, i) => l(`M${x} 206C${x - 8} 192 ${x + 8} 184 ${x} ${168 + (i % 2) * 8}`, '#3FA06F', 5)).join(''),

  perezoso: () =>
    l('M-10 40C90 26 220 52 330 30', '#6B4630', 14) + hoja(36, 38, 50, 14, 148, '#57A863') + hoja(60, 36, 44, 12, 36, '#3E8A50') + hoja(276, 38, 52, 14, 206, '#57A863') + hoja(292, 34, 40, 12, -24, '#3E8A50') +
    o(160, 146, 66, 60, '#8B7355') +
    l('M112 130C92 108 96 72 104 42M208 130C228 108 224 72 216 42', '#A08A69', 27) +
    l('M96 40L94 24M105 38L105 22M114 38L116 23M206 38L204 23M215 38L215 22M224 40L226 24', '#F0E3C8', 5) +
    o(160, 160, 40, 42, '#A89474') +
    p('M160 62C122 62 108 86 110 106C112 132 134 144 160 144C186 144 208 132 210 106C212 86 198 62 160 62Z', '#A08A69') +
    p('M160 76C132 76 120 92 122 108C124 126 140 136 160 136C180 136 196 126 198 108C200 92 188 76 160 76Z', '#F0E3C8') +
    espejo(p('M122 112C124 100 136 96 148 100C154 104 152 112 146 114C138 117 130 120 124 118Z', '#5C4632') + c(143, 106, 5, '#1C1210') + c(144.6, 104.4, 1.6, '#fff')) +
    o(160, 114, 8, 5.6, '#3A2A1E') + l('M143 122C150 130 170 130 177 122', '#3A2A1E', 3) +
    l('M142 66C146 58 150 58 152 64M160 64C162 56 168 56 170 63', '#8B7355', 4),

  cafe: () =>
    l('M-10 128C70 92 210 116 330 58', '#7A5236', 8) +
    [[58, 104, 200], [70, 104, -18], [150, 104, 196], [160, 102, 2], [238, 92, 188], [246, 90, 18]].map(([x, y, g], i) => {
      const largo = i % 2 ? 84 : 92;
      return hoja(x, y, largo, 23, g, i % 2 ? '#2F8D60' : '#1F7A54') + `<g transform="translate(${x} ${y}) rotate(${g})">` +
        l(`M0 -6V${-largo + 8}M0 -26L-12 -36M0 -26L12 -36M0 -46L-13 -56M0 -46L13 -56`, '#8FD6A5', 2, 'opacity=".7"') + '</g>';
    }).join('') +
    [[92, 98, 1], [112, 112, 0], [92, 120, 0], [114, 90, 2], [186, 94, 0], [206, 104, 1], [188, 114, 0], [208, 82, 0], [280, 76, 0], [292, 92, 2], [274, 96, 0], [20, 112, 0], [30, 128, 1]].map(([x, y, k]) =>
      c(x, y, 13, ['#D03A16', '#B32F10', '#F2A03D'][k]) + o(x - 4, y - 5, 4, 2.6, '#FFD9C9', -38) + c(x + 5, y + 6, 2.4, '#5A1808')).join(''),

  colibri: (t) =>
    l('M306 206C300 170 292 150 280 128', '#4E9A5B', 5) + hoja(300, 172, 44, 10, -64, '#57A863') +
    [-86, -50, -14, 22, 58].map((g, i) => hoja(284, 132, 44, 12, g - 28, i % 2 ? '#F06A44' : '#D03A16')).join('') + c(282, 129, 8, '#FFC83D') +
    p('M128 92C112 60 84 30 40 12C44 34 50 44 58 50C54 52 50 52 46 51C54 66 66 74 76 78C72 80 68 80 64 80C80 98 104 108 134 108Z', t.luz, 'opacity=".55"') +
    p('M88 134L30 168L42 170L34 182L50 180L48 192L108 150Z', '#14553B') +
    p('M84 140C96 108 130 92 160 84C164 66 180 58 194 62C206 66 210 76 206 86C198 118 160 150 112 152C98 152 88 148 84 140Z', '#2F9A68') +
    p('M205 88C196 120 158 150 112 152C106 152 100 151 95 149C136 142 170 118 182 90Z', '#F0F6EE') +
    p('M182 90C188 84 200 82 206 85C202 98 194 110 184 119C176 112 176 98 182 90Z', '#8A3F92') +
    p('M154 100C146 62 126 28 92 2C88 28 92 40 98 48C94 49 90 48 87 46C90 64 98 74 106 80C102 81 98 80 95 79C102 100 124 116 150 114Z', '#1F7A54') +
    l('M146 98C138 72 124 46 104 24M138 102C128 86 116 74 104 66', '#8FD6A5', 3) +
    l('M206 76L272 118', '#1C1210', 4) + c(192, 74, 4.4, '#1C1210') + c(193.4, 72.6, 1.5, '#fff') + c(185, 71, 1.8, '#fff'),

  morpho: () =>
    espejo(
      p('M156 96C136 48 84 12 26 22C22 58 44 100 92 110C76 122 66 150 84 176C116 184 148 154 157 118Z', '#0B1E2B') +
      p('M152 94C134 56 92 28 42 34C44 62 62 92 104 102C124 106 142 104 152 100Z', '#2F9BE0') +
      p('M152 108C132 108 100 114 90 132C82 146 86 160 94 166C120 168 144 144 152 116Z', '#1B7FC4') +
      p('M152 94C134 66 104 46 68 42C78 66 104 88 152 98Z', '#7CCBF5') +
      p('M150 112C132 114 112 122 106 138C120 146 142 130 150 116Z', '#5BB6EC') +
      l('M150 95L62 50M150 97L78 82M150 112L98 158', '#0B1E2B', 2.4) +
      c(34, 36, 3, '#fff') + c(36, 50, 2.6, '#fff') + c(42, 64, 2.6, '#fff') + c(80, 152, 2.6, '#fff') + c(86, 166, 2.6, '#fff')) +
    l('M158 74C152 58 142 48 130 44M162 74C168 58 178 48 190 44', '#0B1E2B', 3) + c(130, 44, 3.4, '#0B1E2B') + c(190, 44, 3.4, '#0B1E2B') +
    p('M160 72C166 72 168 80 166 88C169 104 167 134 160 148C153 134 151 104 154 88C152 80 154 72 160 72Z', '#33464D'),
};

/** Contenido del SVG de portada. viewBox 0 0 320 200. El id nunca aparece en la salida. */
export function simboloInterior(simbolo: Simbolo) {
  const { luz, x, y } = ENCUADRE[simbolo];
  const dibujo = simbolo === 'carreta'
    ? `<g transform="translate(160 104) scale(.86)">${ruedaInterior('Deep')}</g>`
    : DIBUJOS[simbolo](TONOS[luz]);
  return c(x, y, 94, TONOS[luz].disco) + dibujo;
}
