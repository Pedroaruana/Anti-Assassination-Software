export interface LegalDoc {
  key: string
  label: string
  kicker: string
  title: string
  lead: string
  sections: [string, string][]
}

export const DOCS: LegalDoc[] = [
      { key: 'termos', label: 'Termos de uso', kicker: 'Documento 01', title: 'Termos de uso', lead: 'Regras para usar o Cordon. Resumo: ferramenta defensiva, com autorização, sem balística, com tudo registrado.', sections: [
        ['Objeto', 'O Cordon analisa a exposição visual de um local a pontos de vantagem do entorno e sugere contramedidas. Não calcula trajetória, alcance ou efeito de armas.'],
        ['Quem pode usar', 'Profissionais de segurança, equipes de proteção executiva e pesquisadores com contrato ou autorização do protegido ou de seu contratante. Cada caso exige finalidade, base legal e declaração de uso defensivo.'],
        ['Usos proibidos', 'Planejar, facilitar ou simular ataques; mirar pessoas determinadas sem autorização; tentar identificar pessoas em feeds de câmera; contornar a trava de autorização ou a trilha de auditoria.'],
        ['Registro e auditoria', 'Cada sessão e cada etapa de um caso são gravadas em uma cadeia de custódia com SHA-256. O titular da conta aceita que esses registros sejam consultados pelo contratante e por autoridades, nos termos da lei.'],
        ['Fontes de terceiros', 'Dados de mapas, relevo, clima e câmeras públicas seguem a licença de cada fonte, listada em cada caso. A precisão não é garantida: alturas são estimativas.'],
        ['Responsabilidade', 'O laudo apoia decisões, não as substitui. [EMPRESA] não responde por decisões de segurança tomadas apenas com base no laudo. Foro: [COMARCA].'],
      ] },
      { key: 'privacidade', label: 'Privacidade', kicker: 'Documento 02', title: 'Política de privacidade', lead: 'Quais dados tratamos, por quê, por quanto tempo e com quem. O modelo 3D de um local não contém dados pessoais.', sections: [
        ['Controlador', '[EMPRESA], CNPJ [CNPJ], endereço [ENDEREÇO]. Encarregado (DPO): [E-MAIL DO DPO].'],
        ['Dados dos usuários', 'Nome, e-mail institucional, função, registros de acesso (IP, dispositivo, horário) e finalidade declarada em cada caso. Base legal: execução de contrato e legítimo interesse em segurança (art. 7º, V e IX).'],
        ['Dados dos casos', 'Endereços, datas de eventos e codinome do protegido. O nome real do protegido não é obrigatório e, quando informado, fica cifrado e separado do modelo.'],
        ['Câmeras', 'Feeds públicos são processados no navegador do analista e viram contagens por classe (veículo, pedestre). Nenhuma imagem é gravada e nenhum rosto é identificado.'],
        ['Retenção', 'Casos: 90 dias após o laudo, renováveis pelo contratante. Registros de auditoria: 5 anos, por dever de comprovação.'],
        ['Compartilhamento', 'Operadores de infraestrutura (hospedagem, e-mail) sob contrato. Nunca vendemos dados. Autoridades, só mediante ordem legal.'],
      ] },
      { key: 'cookies', label: 'Cookies', kicker: 'Documento 03', title: 'Política de cookies', lead: 'Só usamos o necessário para a sessão funcionar e ser segura. Qualquer medição de uso exige o seu consentimento.', sections: [
        ['O que são', 'Pequenos arquivos guardados no navegador. Classificamos em essenciais, de preferência e de medição.'],
        ['Como escolher', 'No primeiro acesso, o banner oferece Aceitar essenciais ou Personalizar. A escolha pode ser mudada a qualquer momento no rodapé.'],
      ] },
      { key: 'lgpd', label: 'LGPD e direitos', kicker: 'Documento 04', title: 'Seus direitos (LGPD)', lead: 'Você pode saber o que tratamos sobre você e pedir correção ou eliminação. Respondemos em até 15 dias.', sections: [
        ['Direitos', 'Confirmação e acesso, correção, anonimização ou eliminação, portabilidade, informação sobre compartilhamento e revogação do consentimento (LGPD, art. 18).'],
        ['Como pedir', 'Pelo formulário abaixo ou por [E-MAIL DO DPO]. Podemos pedir prova de identidade para evitar que terceiros acessem seus dados.'],
        ['Incidentes', 'Em caso de incidente com risco relevante, avisamos os afetados e a ANPD em prazo razoável, conforme o art. 48.'],
      ] },
    ]

export const COOKIES = [
      { name: 'cdn_session', purpose: 'Mantém a sessão autenticada e liga cada ação ao registro de auditoria.', ttl: 'Sessão', kind: 'ESSENCIAL', color: '#5CE0A4' },
      { name: 'cdn_csrf', purpose: 'Protege formulários contra requisições forjadas.', ttl: 'Sessão', kind: 'ESSENCIAL', color: '#5CE0A4' },
      { name: 'cdn_consent', purpose: 'Guarda a sua escolha sobre cookies.', ttl: '12 meses', kind: 'ESSENCIAL', color: '#5CE0A4' },
      { name: 'cdn_theme', purpose: 'Lembra preferências de interface, como horário padrão do modelo.', ttl: '6 meses', kind: 'PREFERÊNCIA', color: '#8FE2FF' },
      { name: 'cdn_metrics', purpose: 'Medição agregada de uso, sem identificar a pessoa. Só com consentimento.', ttl: '3 meses', kind: 'MEDIÇÃO', color: '#FFB547' },
    ]
