const arquivos = import.meta.glob<string>('./icones/*.svg', { query: '?raw', import: 'default', eager: true })

export type NomeIcone =
  | 'adicionar' | 'alvenaria' | 'avancar' | 'buscar' | 'calendario' | 'camadas' | 'camera' | 'casa' | 'catalogo'
  | 'confirmar' | 'editar' | 'exportar' | 'fechar' | 'filtros' | 'fundacao' | 'localizar' | 'mapa' | 'marcador'
  | 'nova-visita' | 'obras' | 'pintura' | 'profissionais' | 'remover' | 'responsavel' | 'rota' | 'salvar'
  | 'servicos' | 'voltar'

export function Icone({ nome }: { nome: NomeIcone }) {
  return <span className="icone" dangerouslySetInnerHTML={{ __html: arquivos[`./icones/${nome}.svg`] }} />
}
