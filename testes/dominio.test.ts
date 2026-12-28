import 'fake-indexeddb/auto'
import { strFromU8, unzipSync } from 'fflate'
import { beforeEach, expect, test } from 'vitest'
import { gerarBackup, restaurarBackup } from '../src/backup'
import { banco, excluirObra } from '../src/banco'
import { FASES, formatarFone, linkWhatsApp, obraVazia, sugerir, ultimaVisita, visitaVazia, type ItemCatalogo, type Obra, type Visita } from '../src/dominio'
import { gerarKml, gerarKmz } from '../src/kml'

const obra = (id: string, p: Partial<Obra> = {}): Obra => ({
  ...obraVazia(), id, nome: `Obra ${id}`, criadaEm: 1, atualizadoEm: 1, posicao: { lat: -28.5, lng: -49.25 }, ...p,
})
const visita = (id: string, obraId: string, fase: string, data: number, p: Partial<Visita> = {}): Visita => ({
  ...visitaVazia(), id, obraId, fase, data, atualizadoEm: 1, ...p,
})
const foto = (id: string, visitaId: string) => ({
  id, visitaId, criadaEm: 1, imagem: new Blob(['grande']), miniatura: new Blob(['mini']),
})

beforeEach(() => Promise.all(banco.tables.map((t) => t.clear())))

test('mão de obra segue a tabela do Módulo 5', () => {
  expect(Object.fromEntries(FASES.map((f) => [f.id, f.maoDeObra]))).toEqual({
    terraplanagem: ['Operador de máquina', 'Servente'],
    fundacao: ['Pedreiro de fundação', 'Armador', 'Carpinteiro de fôrma'],
    estrutura: ['Armador', 'Carpinteiro', 'Pedreiro estrutural'],
    alvenaria: ['Pedreiro de alvenaria', 'Servente'],
    cobertura: ['Telhador', 'Carpinteiro de telhado'],
    reboco: ['Pedreiro de reboco', 'Gesseiro'],
    piso: ['Azulejista', 'Pisista'],
    instalacoes: ['Eletricista', 'Encanador'],
    acabamento: ['Pintor', 'Serralheiro', 'Marceneiro'],
    pintura: ['Pintor'],
    outros: [],
  })
})

test('sugestões separam o catálogo das demais, sem repetir', () => {
  const item = (nome: string, fases: string[]): ItemCatalogo => ({ id: nome, tipo: 'material', nome, fases, atualizadoEm: 1 })
  const r = sugerir('fundacao', [item('CIMENTO', ['fundacao']), item('Telhas', ['cobertura'])])
  expect(r.meus.map((i) => i.nome)).toEqual(['CIMENTO'])
  expect(r.outros.map((i) => i.nome)).not.toContain('Cimento')
  expect(r.outros.map((i) => i.nome)).toContain('Armador')
})

test('fase atual vem da visita mais recente, não da última digitada', () => {
  expect(ultimaVisita([visita('a', '1', 'pintura', 20), visita('b', '1', 'fundacao', 10)])?.fase).toBe('pintura')
})

test('telefones', () => {
  expect(formatarFone('48999991234')).toBe('(48) 99999-1234')
  expect(linkWhatsApp('(48) 99999-1234')).toBe('https://wa.me/5548999991234')
  expect(linkWhatsApp('+55 48 99999-1234')).toBe('https://wa.me/5548999991234')
  // DDD 55 (Santa Maria/RS) não pode ser confundido com o código do país.
  expect(linkWhatsApp('(55) 99999-1234')).toBe('https://wa.me/5555999991234')
  expect(linkWhatsApp('1234')).toBeUndefined()
})

test('KML: ordem lng,lat, cor pela fase, texto escapado e obra sem GPS de fora', () => {
  const kml = gerarKml(
    {
      obras: [obra('1', { nome: 'Casa <A> & B', proprietario: ']]><script>\u0001' }), obra('2', { posicao: undefined }), obra('3')],
      visitas: [visita('v1', '1', 'fundacao', 1), visita('v2', '1', 'pintura', 2), visita('v3', '3', 'estrutura', 1)],
      profissionais: [],
      fotos: [{ id: 'f1', visitaId: 'v1' }],
    },
    true,
  )
  expect(kml).toContain('<coordinates>-49.25,-28.5,0</coordinates>')
  expect(kml).toContain('<name>Casa &lt;A&gt; &amp; B</name>\n<styleUrl>#acabamento</styleUrl>')
  expect(kml).toContain('<name>Obra 3</name>\n<styleUrl>#andamento</styleUrl>')
  expect(kml).toContain('fotos/f1.jpg')
  expect(kml).not.toContain('Obra 2')
  expect(kml).not.toContain('\u0001')
  expect(kml.match(/]]>/g)).toHaveLength(2)
})

test('KMZ leva doc.kml e as fotos', () => {
  const zip = unzipSync(
    gerarKmz({ obras: [obra('1')], visitas: [visita('v', '1', 'pintura', 1)], profissionais: [], fotos: [{ id: 'f', visitaId: 'v' }] }, new Map([['f', new Uint8Array([1, 2])]])),
  )
  expect(Object.keys(zip)).toEqual(['doc.kml', 'fotos/f.jpg'])
  expect(strFromU8(zip['doc.kml'])).toContain('src="fotos/f.jpg"')
})

test('backup restaura em aparelho vazio e não sobrescreve registro mais novo', async () => {
  await banco.obras.bulkAdd([obra('1'), obra('2')])
  await banco.visitas.add(visita('v', '1', 'pintura', 1))
  await banco.fotos.bulkAdd([foto('f', 'v'), foto('rascunho', 'sem-visita')])
  const copia = new Blob([(await gerarBackup()) as BlobPart])
  await banco.obras.clear()
  await banco.visitas.clear()
  await banco.fotos.clear()
  await banco.obras.add(obra('2', { nome: 'Editada depois', atualizadoEm: 9 }))

  expect(await restaurarBackup(copia)).toBe(2)
  expect((await banco.obras.get('1'))?.nome).toBe('Obra 1')
  expect((await banco.obras.get('2'))?.nome).toBe('Editada depois')
  expect((await banco.fotos.toArray()).map((f) => f.id)).toEqual(['f'])
  await expect(restaurarBackup(new Blob(['x']))).rejects.toThrow('não é um backup')
})

test('excluir obra leva visitas e fotos, e o backup antigo não a ressuscita', async () => {
  await banco.obras.add(obra('1'))
  await banco.visitas.add(visita('v', '1', 'pintura', 1))
  await banco.fotos.add(foto('f', 'v'))
  const copia = new Blob([(await gerarBackup()) as BlobPart])
  await excluirObra('1')
  expect(await banco.fotos.count()).toBe(0)
  await restaurarBackup(copia)
  expect((await banco.obras.get('1'))?.excluidoEm).toBeTruthy()
  expect(await banco.fotos.count()).toBe(0)
})
