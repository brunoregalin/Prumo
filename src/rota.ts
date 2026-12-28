import { useSyncExternalStore } from 'react'

const assinar = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}

export function useRota(): [string, string] {
  const hash = useSyncExternalStore(assinar, () => location.hash)
  const [tela, id = ''] = hash.replace(/^#\/?/, '').split('/')
  return [tela || 'obras', id]
}

let anterior = ''

export function ir(caminho: string, trocar = false) {
  if (trocar) location.replace(`#/${caminho}`)
  else {
    anterior = location.hash
    location.hash = `/${caminho}`
  }
  scrollTo(0, 0)
}

export function voltar(padrao = 'obras') {
  if (history.length > 1) history.back()
  else ir(padrao, true)
}

/** Sai de um formulário já salvo. Se a tela de destino é a de onde ele foi aberto, volta em vez de duplicá-la no histórico. */
export function concluir(caminho: string) {
  if (anterior === `#/${caminho}`) history.back()
  else ir(caminho, true)
}
