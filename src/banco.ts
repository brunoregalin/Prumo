import Dexie, { type Table } from 'dexie'
import type { Foto, ItemCatalogo, Obra, Profissional, Visita } from './dominio'

export interface Rascunho {
  id: string
  dados: unknown
}

class Banco extends Dexie {
  obras!: Table<Obra, string>
  profissionais!: Table<Profissional, string>
  visitas!: Table<Visita, string>
  fotos!: Table<Foto, string>
  catalogo!: Table<ItemCatalogo, string>
  rascunhos!: Table<Rascunho, string>

  constructor() {
    super('prumo')
    this.version(1).stores({
      obras: 'id',
      profissionais: 'id',
      visitas: 'id, obraId',
      fotos: 'id, visitaId',
      catalogo: 'id',
      rascunhos: 'id',
    })
  }
}

export const banco = new Banco()

export const novoId = () => crypto.randomUUID()

const ativos = <T extends { excluidoEm?: number }>(t: Table<T, string>) =>
  t.filter((r) => !r.excluidoEm).toArray()

export const listarObras = () => ativos(banco.obras)
export const listarVisitas = () => ativos(banco.visitas)
export const listarProfissionais = async () =>
  (await ativos(banco.profissionais)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
export const listarCatalogo = async () =>
  (await ativos(banco.catalogo)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
export const visitasDaObra = (obraId: string) =>
  banco.visitas.where('obraId').equals(obraId).filter((v) => !v.excluidoEm).toArray()

// A exclusão deixa a marca no registro para a futura sincronização poder repassá-la a outros aparelhos.
const marca = () => ({ excluidoEm: Date.now(), atualizadoEm: Date.now() })

export const excluirVisita = (id: string) =>
  banco.transaction('rw', banco.visitas, banco.fotos, async () => {
    await banco.fotos.where('visitaId').equals(id).delete()
    await banco.visitas.update(id, marca())
  })

export const excluirObra = (id: string) =>
  banco.transaction('rw', banco.obras, banco.visitas, banco.fotos, async () => {
    for (const v of await visitasDaObra(id)) await excluirVisita(v.id)
    await banco.obras.update(id, marca())
  })

export const excluirProfissional = (id: string) =>
  banco.transaction('rw', banco.profissionais, banco.obras, async () => {
    await banco.obras
      .filter((o) => o.profissionalId === id)
      .modify({ profissionalId: '', atualizadoEm: Date.now() })
    await banco.profissionais.update(id, marca())
  })

export const excluirItem = (id: string) => banco.catalogo.update(id, marca())
