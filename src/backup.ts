import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import type { Table } from 'dexie'
import { banco } from './banco'

const TABELAS = ['obras', 'profissionais', 'visitas', 'catalogo'] as const

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer())

export async function gerarBackup(): Promise<Uint8Array> {
  const dados: Record<string, unknown> = { formato: 1 }
  for (const t of TABELAS) dados[t] = await banco[t].toArray()
  const visitas = new Set((await banco.visitas.toArray()).map((v) => v.id))
  const fotos = (await banco.fotos.toArray()).filter((f) => visitas.has(f.visitaId))
  dados.fotos = fotos.map(({ id, visitaId, criadaEm }) => ({ id, visitaId, criadaEm }))
  const zip: Zippable = { 'dados.json': strToU8(JSON.stringify(dados)) }
  for (const f of fotos) {
    zip[`fotos/${f.id}.jpg`] = [await bytes(f.imagem), { level: 0 }]
    zip[`miniaturas/${f.id}.jpg`] = [await bytes(f.miniatura), { level: 0 }]
  }
  return zipSync(zip)
}

/** Junta o backup com o que já está no aparelho. Entre duas versões do mesmo registro, fica a mais nova. */
export async function restaurarBackup(arquivo: Blob): Promise<number> {
  let zip: ReturnType<typeof unzipSync>
  let dados
  try {
    zip = unzipSync(await bytes(arquivo))
    dados = JSON.parse(strFromU8(zip['dados.json']))
  } catch {
    throw new Error('Este arquivo não é um backup do Prumo.')
  }
  if (dados.formato !== 1) throw new Error('Backup de uma versão que este aplicativo não conhece.')

  return banco.transaction('rw', [...TABELAS.map((t) => banco[t]), banco.fotos], async () => {
    for (const t of TABELAS) {
      const tabela = banco[t] as Table<{ id: string; atualizadoEm: number }, string>
      for (const r of dados[t]) {
        const local = await tabela.get(r.id)
        if (!local || local.atualizadoEm < r.atualizadoEm) await tabela.put(r)
      }
    }
    for (const f of dados.fotos) {
      const visita = await banco.visitas.get(f.visitaId)
      const imagem = zip[`fotos/${f.id}.jpg`]
      const miniatura = zip[`miniaturas/${f.id}.jpg`]
      if (!visita || visita.excluidoEm || !imagem || !miniatura) continue
      const jpg = (b: Uint8Array) => new Blob([b as BlobPart], { type: 'image/jpeg' })
      await banco.fotos.put({ ...f, imagem: jpg(imagem), miniatura: jpg(miniatura) })
    }
    return dados.obras.filter((o: { excluidoEm?: number }) => !o.excluidoEm).length
  })
}
