/** Verified platform information, separate from live commercial records. */
export const LOCAPP_SITE_KNOWLEDGE = {
  name: "Locapp",
  area: "localidades onde a Locapp está disponível",
  currency: "moeda indicada em cada publicação",
  purpose: "Localizar produtos, estabelecimentos e serviços nas localidades disponíveis e comparar preços publicados pelas próprias empresas, apresentados na moeda correspondente.",
  categories: ["Farmácias", "Restaurantes", "Supermercados", "Lojas e comércio", "Hotéis", "Hospitais e clínicas", "Reboques", "Caixas automáticos (ATM)", "Outros"],
  pages: {
    inicio: "Pesquisa, categorias, cartões deslizantes de estabelecimentos e produtos, mapa interativo com os estabelecimentos nas localidades disponíveis.",
    estabelecimentos: "Lista por categoria, pesquisa por nome ou zona, Perto de mim e Ver no mapa para abrir o mapa em ecrã inteiro.",
    farmacias: "Pesquisa de farmácias e filtro Apenas 24/24; os horários são declarados pelos estabelecimentos.",
    produtos: "Catálogo e páginas de produto com fotografias, preço quando publicado, estabelecimento, contactos e comparação quando disponível.",
    empresa: "Perfil, catálogo e contactos publicados pelo estabelecimento; WhatsApp, telefone e mapa dependem dos dados fornecidos.",
    painel: "Conta empresarial: registar estabelecimento, editar perfil e gerir produtos ou serviços, preços, stock e fotografias.",
    sobre: "Apresentação, privacidade e termos da Locapp.",
  },
  accounts: { multipleEstablishments: true, manageOnlyOwnPublications: true, selection: "Escolher estabelecimento", add: "Adicionar estabelecimento", entry: "Entrar / Criar conta" },
  publishing: "Criar conta, registar o estabelecimento e usar o painel para publicar produtos ou serviços. Os campos variam com o tipo de negócio. Escolher fotografias da galeria. É possível editar, pausar ou publicar.",
  maps: { opensInsideApp: true, gpsRequiresExplicitClick: true, route: "Ver no mapa abre o mapa; Traçar rota pede localização e desenha o percurso dentro do mapa quando há coordenadas e o serviço de rotas responde." },
  appearance: { default: "claro", options: ["claro", "escuro"], savedOnDevice: true, control: "Botão de lua/sol no topo ou Aparência no menu lateral." },
  policies: { inventCommercialData: false, demoIsFictional: true, confirmWithEstablishment: true, medicalAdvice: false },
  missingData: "Preço em falta: Preço sob consulta. Não afirmar stock, horários, contactos, moradas ou localização que não estejam nos registos. Categoria existente não significa que já tenha negócios registados.",
  officialContacts: null,
} as const;

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[?!.,;:]/g, "").replace(/\s+/g, " ").trim();

const HELP = [
  { match: /^(?:o que (?:e|faz)|quem e|para que serve|como funciona) (?:a |o )?(?:locapp|site|plataforma)$/, answer: `A Locapp ajuda a encontrar produtos, estabelecimentos e serviços nas localidades onde está disponível. Pode explorar categorias, comparar preços na moeda indicada em cada publicação e abrir a localização no mapa. Os dados são fornecidos pelas empresas; confirme preços, stock e horários diretamente com elas.` },
  { match: /^(?:como|onde) (?:posso |faco para )?(?:criar (?:uma |a |minha )?conta|(?:me )?registar(?:-me)?)(?: (?:na|no) (?:locapp|site))?$/, answer: "Abra Entrar / Criar conta e escolha o registo. Depois, no painel, registe o seu estabelecimento para gerir as suas publicações." },
  { match: /^(?:como|onde) (?:posso |faco para )?(?:publicar|adicionar|cadastrar|registar) (?:o meu |meu |um |uma |os meus |)(?:negocio|estabelecimento|empresa|produto|produtos|servico|servicos)(?: (?:na|no) (?:locapp|site))?$/, answer: LOCAPP_SITE_KNOWLEDGE.publishing },
  { match: /^(?:posso ter|como (?:adicionar|gerir|registar)) (?:mais de um|varios|outro|dois) estabelecimentos(?: (?:na mesma conta|na locapp))?$/, answer: "Sim, uma conta pode gerir vários estabelecimentos. No painel, use Adicionar estabelecimento; depois use Escolher estabelecimento para gerir o perfil e os produtos ou serviços de cada um separadamente." },
  { match: /^(?:como|onde) (?:posso |faco para )?(?:ver|abrir|usar|expandir) (?:o )?mapa(?: (?:da |na |do |no )?(?:locapp|site))?$/, answer: "Use Ver no mapa nas listas ou nos cartões dos estabelecimentos para abrir o mapa em ecrã inteiro. Para um percurso, escolha Traçar rota; a localização só é pedida após a sua ação. Estabelecimentos sem coordenadas publicadas não podem ser posicionados no mapa." },
  { match: /^(?:como|onde) (?:posso |faco para )?(?:mudar|alterar|ativar|activar|selecionar|escolher) (?:o |a |)(?:tema|aparencia|modo escuro|modo claro)(?: (?:da |na |do |no )?(?:locapp|site))?$/, answer: `Use ${LOCAPP_SITE_KNOWLEDGE.appearance.control} O site abre claro por padrão e guarda a escolha neste dispositivo.` },
  { match: /^(?:quais (?:sao )?(?:as )?categorias|que (?:categorias|tipos de (?:empresas|estabelecimentos)) (?:existem|ha))(?: (?:na|no|da|do) (?:locapp|site))?$/, answer: `As áreas da Locapp são: ${LOCAPP_SITE_KNOWLEDGE.categories.join(", ")}. Uma área pode estar ainda sem estabelecimentos registados; a sua existência não confirma negócios, preços ou disponibilidade.` },
  { match: /^(?:o que (?:e|significa)|porque aparece) (?:demo|demonstracao)(?: (?:na|no) (?:locapp|site))?$/, answer: "Demonstração identifica dados fictícios de teste. Não os trate como ofertas reais nem como confirmação de preço, stock ou localização." },
  { match: /^(?:a locapp (?:usa|pede|guarda) (?:o meu |meu |a minha |minha )?(?:gps|localizacao)|como funciona (?:o |a )?(?:gps|localizacao)(?: na locapp)?)$/, answer: "A localização só é pedida após tocar em Perto de mim ou pedir uma rota. Serve para localizar estabelecimentos ou traçar o percurso; não é pedida automaticamente." },
  { match: /^(?:qual (?:e )?(?:o )?(?:contacto|telefone|email)|quais (?:sao )?(?:os )?contactos) (?:oficiais? )?(?:da locapp|do site)$/, answer: "Ainda não tenho um telefone ou e-mail oficial confirmado da Locapp. Não vou indicar contactos inventados; a página Sobre reúne a apresentação e os termos da plataforma." },
] as const;

/** Only complete platform-help questions bypass the existing live search. */
export function answerSiteQuestion(question: string): string | null {
  const value = normalize(question);
  return HELP.find(({ match }) => match.test(value))?.answer ?? null;
}

export const SITE_KNOWLEDGE_INSTRUCTIONS = `
INFORMAÇÃO ADICIONAL VERIFICADA SOBRE A PRÓPRIA LOCAPP:
${JSON.stringify(LOCAPP_SITE_KNOWLEDGE)}
Para perguntas sobre o funcionamento da Locapp, usa esta informação da plataforma; não precisas de registos comerciais para explicar o site.
Para produtos, empresas, preços, stock, horários e contactos comerciais, mantém todas as regras anteriores: apenas registos publicados relevantes, sem completar dados em falta.
Se a pergunta misturar ajuda sobre o site e pesquisa comercial, distingue as duas partes e não apresentes funcionalidades da plataforma como prova de ofertas existentes.
Não confundas dados de demonstração com ofertas reais. Não inventes contactos oficiais, utilizadores, número de empresas, planos, comissões ou datas de lançamento.
A informação da plataforma não é uma fonte comercial numerada: não a incluas em sourceNumbers. Mantém o mesmo formato JSON de resposta.
`;