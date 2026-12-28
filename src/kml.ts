import { strToU8, zipSync, type Zippable } from 'fflate'
import {
  dataCurta,
  dataHora,
  GRUPOS,
  grupoDaVisita,
  nomeDaFase,
  ultimaVisita,
  type Foto,
  type Grupo,
  type Obra,
  type Profissional,
  type Visita,
} from './dominio'

export interface Exportacao {
  obras: Obra[]
  visitas: Visita[]
  profissionais: Profissional[]
  fotos: Pick<Foto, 'id' | 'visitaId'>[]
}

const ICONES: Record<Grupo, string> = {
  inicial: 'grn-circle',
  andamento: 'ylw-circle',
  acabamento: 'red-circle',
}

const esc = (s: string) =>
  s
    // Caracteres de controle são inválidos em XML e fariam o Google Earth recusar o arquivo inteiro.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const nomeDaFoto = (id: string) => `fotos/${id}.jpg`

const contato = (nome: string, fone: string) => [nome, fone].filter(Boolean).join(' · ')

export function gerarKml(d: Exportacao, fotosEmbutidas: boolean): string {
  const estilos = (Object.keys(GRUPOS) as Grupo[])
    .map(
      (g) =>
        `<Style id="${g}"><IconStyle><scale>1.1</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/${ICONES[g]}.png</href></Icon><hotSpot x="32" y="1" xunits="pixels" yunits="pixels"/></IconStyle></Style>`,
    )
    .join('\n')

  const pontos = d.obras.flatMap((o) => {
    if (!o.posicao) return []
    const visitas = d.visitas.filter((v) => v.obraId === o.id).sort((a, b) => b.data - a.data)
    const atual = ultimaVisita(visitas)
    const prof = d.profissionais.find((p) => p.id === o.profissionalId)
    const fotos = visitas.flatMap((v) => d.fotos.filter((f) => f.visitaId === v.id))
    const linhas: [string, string][] = [
      ['Proprietário', contato(o.proprietario, o.foneProprietario)],
      ['Pedreiro responsável', contato(o.pedreiro, o.fonePedreiro)],
      ['Profissional técnico', prof ? contato(`${prof.nome} (${prof.tipo})`, [prof.registro, prof.fone].filter(Boolean).join(' · ')) : ''],
      ['Estado atual', nomeDaFase(atual)],
      ['Última visita', atual ? dataHora(atual.data) : ''],
      ['Cadastro', dataCurta(o.criadaEm)],
      ['Localização', `${o.posicao.lat.toFixed(6)}, ${o.posicao.lng.toFixed(6)}`],
      ['Observações', atual?.obs ?? ''],
      ['Fotos', fotos.length ? `${fotos.length} no aplicativo` : 'Nenhuma'],
    ]
    const tabela = linhas
      .filter(([, v]) => v)
      .map(([r, v]) => `<tr><td><b>${r}</b></td><td>${esc(v)}</td></tr>`)
      .join('')
    const imagens = fotosEmbutidas
      ? fotos.map((f) => `<p><img src="${nomeDaFoto(f.id)}" width="320"/></p>`).join('')
      : ''
    return [
      `<Placemark id="obra-${o.id}">
<name>${esc(o.nome)}</name>
<styleUrl>#${grupoDaVisita(atual)}</styleUrl>
<description><![CDATA[<table cellpadding="4">${tabela}</table>${imagens}]]></description>
<Point><coordinates>${o.posicao.lng},${o.posicao.lat},0</coordinates></Point>
</Placemark>`,
    ]
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
<name>Obras visitadas</name>
${estilos}
${pontos.join('\n')}
</Document>
</kml>
`
}

export function gerarKmz(d: Exportacao, imagens: Map<string, Uint8Array>): Uint8Array {
  const arquivos: Zippable = { 'doc.kml': strToU8(gerarKml(d, imagens.size > 0)) }
  // JPEG já é compactado: nível 0 evita gastar processamento do celular à toa.
  for (const [id, bytes] of imagens) arquivos[nomeDaFoto(id)] = [bytes, { level: 0 }]
  return zipSync(arquivos)
}
