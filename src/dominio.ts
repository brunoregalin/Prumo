export type Grupo = 'inicial' | 'andamento' | 'acabamento'
export type TipoItem = 'material' | 'servico'

export interface Fase {
  id: string
  nome: string
  grupo: Grupo
  materiais: string[]
  maoDeObra: string[]
}

export const GRUPOS: Record<Grupo, { nome: string; cor: string }> = {
  inicial: { nome: 'Fase inicial', cor: '#009D6B' },
  andamento: { nome: 'Em andamento', cor: '#F6B500' },
  acabamento: { nome: 'Acabamento', cor: '#F14F40' },
}

export const FASES: Fase[] = [
  {
    id: 'terraplanagem',
    nome: 'Terraplanagem',
    grupo: 'inicial',
    materiais: ['Aterro / saibro', 'Brita', 'Rachão', 'Tubo de concreto para drenagem', 'Locação de máquinas', 'Caçamba para entulho', 'Tapume'],
    maoDeObra: ['Operador de máquina', 'Servente'],
  },
  {
    id: 'fundacao',
    nome: 'Fundação',
    grupo: 'inicial',
    materiais: ['Concreto usinado', 'Cimento', 'Areia', 'Brita', 'Aço CA-50 / CA-60', 'Arame recozido', 'Tábua e sarrafo para fôrma', 'Impermeabilizante para baldrame', 'Lona plástica'],
    maoDeObra: ['Pedreiro de fundação', 'Armador', 'Carpinteiro de fôrma'],
  },
  {
    id: 'estrutura',
    nome: 'Estrutura',
    grupo: 'andamento',
    materiais: ['Concreto usinado', 'Aço CA-50 / CA-60', 'Tela soldada', 'Laje treliçada', 'Chapa compensada para fôrma', 'Escoras', 'Espaçadores', 'Desmoldante', 'Prego'],
    maoDeObra: ['Armador', 'Carpinteiro', 'Pedreiro estrutural'],
  },
  {
    id: 'alvenaria',
    nome: 'Alvenaria',
    grupo: 'andamento',
    materiais: ['Tijolo / bloco cerâmico', 'Bloco de concreto', 'Cimento', 'Cal hidratada', 'Areia média', 'Vergas e contravergas', 'Tela para amarração', 'Locação de andaime'],
    maoDeObra: ['Pedreiro de alvenaria', 'Servente'],
  },
  {
    id: 'cobertura',
    nome: 'Cobertura',
    grupo: 'andamento',
    materiais: ['Telhas', 'Madeira para telhado', 'Estrutura metálica', 'Manta térmica', 'Cumeeira', 'Calhas e rufos', 'Parafusos para telha', 'Caixa d’água'],
    maoDeObra: ['Telhador', 'Carpinteiro de telhado'],
  },
  {
    id: 'reboco',
    nome: 'Reboco / Massa',
    grupo: 'andamento',
    materiais: ['Cimento', 'Cal hidratada', 'Areia fina', 'Argamassa pronta para reboco', 'Aditivo para chapisco', 'Tela para reboco', 'Gesso', 'Locação de andaime'],
    maoDeObra: ['Pedreiro de reboco', 'Gesseiro'],
  },
  {
    id: 'piso',
    nome: 'Piso e Revestimento',
    grupo: 'acabamento',
    materiais: ['Porcelanato', 'Piso cerâmico', 'Azulejo', 'Argamassa colante', 'Rejunte', 'Espaçador / nivelador de piso', 'Impermeabilizante para áreas molhadas', 'Rodapé', 'Soleiras e peitoris'],
    maoDeObra: ['Azulejista', 'Pisista'],
  },
  {
    id: 'instalacoes',
    nome: 'Instalações (Elétrica / Hidráulica)',
    grupo: 'andamento',
    materiais: ['Eletroduto', 'Fios e cabos', 'Quadro de distribuição', 'Disjuntores, DR e DPS', 'Caixas de luz', 'Tubos e conexões de água fria', 'Tubos e conexões de esgoto', 'Registros', 'Caixa de gordura e inspeção'],
    maoDeObra: ['Eletricista', 'Encanador'],
  },
  {
    id: 'acabamento',
    nome: 'Acabamento',
    grupo: 'acabamento',
    materiais: ['Portas e batentes', 'Janelas e esquadrias', 'Vidros', 'Louças sanitárias', 'Metais e torneiras', 'Bancadas de granito', 'Tomadas e interruptores', 'Luminárias', 'Forro de gesso ou PVC', 'Fechaduras'],
    maoDeObra: ['Pintor', 'Serralheiro', 'Marceneiro'],
  },
  {
    id: 'pintura',
    nome: 'Pintura',
    grupo: 'acabamento',
    materiais: ['Selador acrílico', 'Massa corrida (interno)', 'Massa acrílica (externo)', 'Tinta acrílica', 'Textura', 'Esmalte para madeira e metal', 'Lixas', 'Rolos, pincéis e fita crepe'],
    maoDeObra: ['Pintor'],
  },
  { id: 'outros', nome: 'Outros', grupo: 'andamento', materiais: [], maoDeObra: [] },
]

export const faseDe = (id: string | undefined) => FASES.find((f) => f.id === id)

export const TIPOS_PROFISSIONAL = [
  'Arquiteto',
  'Engenheiro Civil',
  'Técnico em Edificações',
  'Mestre de obras',
  'Designer de interiores',
  'Outro',
]

interface Registro {
  id: string
  atualizadoEm: number
  excluidoEm?: number
}

export interface Posicao {
  lat: number
  lng: number
  precisao?: number
}

export interface DadosObra {
  nome: string
  posicao?: Posicao
  proprietario: string
  foneProprietario: string
  pedreiro: string
  fonePedreiro: string
  profissionalId: string
}

export interface Obra extends Registro, DadosObra {
  criadaEm: number
}

export interface DadosProfissional {
  tipo: string
  nome: string
  fone: string
  registro: string
  obs: string
  /** Data URL já reduzida, para seguir dentro do JSON da cópia de segurança. */
  foto?: string
}

export interface Profissional extends Registro, DadosProfissional {}

export interface ItemSugerido {
  tipo: TipoItem
  nome: string
}

export interface DadosVisita {
  data: number
  fase: string
  faseLivre: string
  obs: string
  posicao?: Posicao
  interesses: ItemSugerido[]
}

export interface Visita extends Registro, DadosVisita {
  obraId: string
}

export interface ItemCatalogo extends Registro, ItemSugerido {
  fases: string[]
  foto?: string
}

export interface Foto {
  id: string
  visitaId: string
  criadaEm: number
  imagem: Blob
  miniatura: Blob
}

export const obraVazia = (): DadosObra => ({
  nome: '',
  proprietario: '',
  foneProprietario: '',
  pedreiro: '',
  fonePedreiro: '',
  profissionalId: '',
})

export const visitaVazia = (): DadosVisita => ({
  data: Date.now(),
  fase: '',
  faseLivre: '',
  obs: '',
  interesses: [],
})

export const profissionalVazio = (): DadosProfissional => ({
  tipo: TIPOS_PROFISSIONAL[0],
  nome: '',
  fone: '',
  registro: '',
  obs: '',
})

export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export const mesmoItem = (a: ItemSugerido, b: ItemSugerido) =>
  a.tipo === b.tipo && normalizar(a.nome) === normalizar(b.nome)

/** Modo 1: itens do catálogo que servem para a fase. Modo 2: o que a base do app sugere além deles. */
export function sugerir(faseId: string, catalogo: ItemCatalogo[]) {
  const fase = faseDe(faseId)
  const meus: ItemSugerido[] = catalogo
    .filter((i) => i.fases.includes(faseId))
    .map(({ tipo, nome }) => ({ tipo, nome }))
  const base: ItemSugerido[] = [
    ...(fase?.materiais ?? []).map((nome) => ({ tipo: 'material' as const, nome })),
    ...(fase?.maoDeObra ?? []).map((nome) => ({ tipo: 'servico' as const, nome })),
  ]
  return { meus, outros: base.filter((b) => !meus.some((m) => mesmoItem(m, b))) }
}

/** A fase atual da obra é a da visita com a data mais recente. */
export function ultimaVisita(visitas: Visita[]): Visita | undefined {
  return visitas.reduce<Visita | undefined>((a, v) => (!a || v.data > a.data ? v : a), undefined)
}

export function nomeDaFase(v: Pick<DadosVisita, 'fase' | 'faseLivre'> | undefined) {
  if (!v) return 'Sem visita'
  const nome = faseDe(v.fase)?.nome ?? 'Fase não informada'
  if (!v.faseLivre) return nome
  return v.fase === 'outros' ? v.faseLivre : `${nome} (${v.faseLivre})`
}

export const grupoDaVisita = (v: Pick<DadosVisita, 'fase'> | undefined): Grupo =>
  faseDe(v?.fase)?.grupo ?? 'inicial'

export function distancia(a: Posicao, b: Posicao) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

export const textoDistancia = (m: number) =>
  m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`

export function formatarFone(v: string) {
  const d = v.replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return v.trim()
}

export function linkWhatsApp(fone: string) {
  const d = fone.replace(/\D/g, '').replace(/^0+/, '')
  if (d.length < 10) return undefined
  return `https://wa.me/${d.length >= 12 ? d : `55${d}`}`
}

export const linkRota = (p: Posicao) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`

export const dataCurta = (t: number) => new Date(t).toLocaleDateString('pt-BR')
export const dataHora = (t: number) =>
  new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
