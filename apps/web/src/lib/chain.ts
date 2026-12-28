export interface Record {
  etapa: string
  tempo: string
  dados: string
}

export interface Block {
  rec: Record
  dados: string
  prev: string
  hash: string
  stored: string
}

export const RECORDS: Record[] = [
  { etapa: 'Autorização', tempo: '11 DEZ 21:31:40', dados: 'finalidade=protecao_executiva; base_legal=LGPD art.7 IX; autorizante=[CONTRATANTE]; protegido=ALFA-3' },
  { etapa: 'Aquisição OSM', tempo: '11 DEZ 21:34:02', dados: 'fonte=OpenStreetMap; licenca=ODbL; edificacoes=572; versao=2026.12' },
  { etapa: 'Aquisição relevo', tempo: '11 DEZ 21:34:09', dados: 'fonte=SRTM v3; resolucao=30m; amostras=1024' },
  { etapa: 'Reconstrução 3D', tempo: '11 DEZ 21:36:19', dados: 'predios=572; arestas=7686; andar=3.4m; alvo=-17.2,18.7' },
  { etapa: 'Raycast de visada', tempo: '11 DEZ 21:42:08', dados: 'amostras=31221; visiveis=217; motor=0.7.0; semente=7' },
  { etapa: 'Contramedidas', tempo: '11 DEZ 21:44:30', dados: 'paineis=7m; marquise=6x5m; caminhao=4.6m' },
  { etapa: 'Laudo emitido', tempo: '11 DEZ 21:48:00', dados: 'pdf=laudo-0417-v3.pdf; assinatura=ICP-Brasil[A INTEGRAR]' },
]

const enc = new TextEncoder()

/** SHA-256 em hexadecimal, calculado agora no navegador (WebCrypto). */
export const sha256 = async (text: string): Promise<string> => {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

const ZERO = '0'.repeat(64)

/** Monta a cadeia. Com `tamper`, o registro 3 é alterado depois de gravado. */
export const buildChain = async (tamper: boolean): Promise<Block[]> => {
  const out: Block[] = []
  let prev = ZERO
  let prevStored = ZERO
  for (let i = 0; i < RECORDS.length; i++) {
    const rec = RECORDS[i] as Record
    const dados = tamper && i === 2 ? rec.dados.replace('amostras=1024', 'amostras=1025') : rec.dados
    const hash = await sha256(`${prev}|${rec.tempo}|${rec.etapa}|${dados}`)
    const stored = await sha256(`${prevStored}|${rec.tempo}|${rec.etapa}|${rec.dados}`)
    out.push({ rec, dados, prev, hash, stored })
    prev = hash
    prevStored = stored
  }
  return out
}
