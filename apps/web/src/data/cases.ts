export interface Case {
  num: string
  loc: string
  date: string
  /** etapa: 0 aguarda autorização ... 5 laudo emitido */
  st: number
  pr: number
  /** pico de exposição, 0 quando ainda não há cálculo */
  p: number
  x: number
  z: number
  hash: string
  log: [string, string, string]
}

export const CASES: Case[] = [
  { num: '0417', loc: 'Av. Paulista, entrada norte', date: '18 DEZ', st: 4, pr: 0.62, p: 0.8, x: -17.2, z: 18.7, hash: '7f3a9c…e1b2', log: ['AUT  LGPD art. 7, IX · autorização do protegido anexada', 'AQS  OSM, SRTM, Open-Meteo, 5 câmeras', 'VIS  13.680 amostras · 7 vantagens · pico 0.80 na entrada'] },
  { num: '0416', loc: 'Teatro, saída de artistas', date: '14 DEZ', st: 5, pr: 1, p: 0.58, x: -170, z: -120, hash: 'a01b77…52d9', log: ['AUT  LGPD art. 7, IX · contrato 4471', 'LAU  laudo emitido 12 DEZ · assinado', 'VIS  pico 0.58 · 3 contramedidas aplicadas'] },
  { num: '0412', loc: 'Hotel, garagem', date: '09 DEZ', st: 5, pr: 1, p: 0.31, x: 150, z: 120, hash: '5be2c0…8a14', log: ['AUT  LGPD art. 7, IX · contrato 4398', 'LAU  laudo emitido 08 DEZ · assinado', 'VIS  pico 0.31 · sem pendências'] },
  { num: '0409', loc: 'Estádio, túnel de acesso', date: '22 JAN', st: 3, pr: 0.4, p: 0.82, x: -100, z: 170, hash: 'c7d490…3f6e', log: ['AUT  LGPD art. 7, IX · contrato 4502', 'REC  reconstrução 3D em andamento', 'VIS  aguardando reconstrução'] },
  { num: '0407', loc: 'Sede corporativa, doca', date: '05 JAN', st: 2, pr: 0.8, p: 0.46, x: 190, z: -60, hash: '19ee3a…b0c2', log: ['AUT  LGPD art. 7, IX · contrato 4489', 'AQS  SRTM e OSM obtidos, clima pendente', 'REC  aguardando aquisição'] },
  { num: '0403', loc: 'Fórum, entrada lateral', date: '[PENDENTE]', st: 0, pr: 0.5, p: 0, x: 60, z: -200, hash: 'sem snapshot', log: ['AUT  aguardando autorização do contratante', 'AQS  bloqueada até a autorização', 'Nenhum dado foi adquirido'] },
]

export const caseColor = (c: Case): [number, number, number] => (c.st === 0 ? [140, 160, 175] : c.p >= 0.7 ? [255, 77, 122] : c.p >= 0.4 ? [255, 181, 71] : [79, 216, 255])

export const caseStatus = (c: Case) =>
  c.st === 5 ? 'LAUDO EMITIDO' : c.st === 0 ? 'AGUARDA AUTORIZAÇÃO' : ['', 'AUTORIZADO', `AQUISIÇÃO ${Math.round(c.pr * 100)}%`, `RECONSTRUÇÃO ${Math.round(c.pr * 100)}%`, `VISADA ${Math.round(c.pr * 100)}%`][c.st] ?? ''
