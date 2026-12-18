export interface RouteInfo {
  path: string
  title: string
}

export const ROUTES: RouteInfo[] = [
  { path: '/', title: 'Landing' },
  { path: '/acesso', title: 'Acesso' },
  { path: '/cadastro', title: 'Solicitar acesso' },
  { path: '/casos', title: 'Mesa de casos' },
  { path: '/local', title: 'Selecionar local' },
  { path: '/scan', title: 'Console de scan' },
  { path: '/fontes', title: 'Câmeras e fontes' },
  { path: '/auditoria', title: 'Cadeia de custódia' },
  { path: '/laudo', title: 'Laudo' },
  { path: '/engenharia', title: 'Engenharia' },
  { path: '/legal', title: 'Legal e LGPD' },
  { path: '/conta', title: 'Conta e equipe' },
  { path: '/config', title: 'Configurações' },
]

export const titleOf = (path: string) => ROUTES.find((r) => r.path === path)?.title ?? ''
