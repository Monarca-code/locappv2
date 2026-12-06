import { normalizeCategoryKey, type CategoryKey } from "./locapp";

/**
 * How the business dashboard adapts to each establishment type:
 * wording, which fields appear, product categories and whether a price is required.
 */
export type BusinessProfile = {
  key: CategoryKey;
  /** Whether this establishment may publish catalog items. */
  canPublishItems: boolean;
  /** Singular noun for what the business publishes ("produto", "prato", "serviço"…). */
  item: string;
  /** Feminine/masculine article for the noun: "novo" or "nova". */
  newWord: "novo" | "nova";
  /** Nav label for the list of items. */
  itemsNav: string;
  namePlaceholder: string;
  detailLabel: string;
  detailPlaceholder: string;
  /** null hides the quantity field (services without stock). */
  stockLabel: string | null;
  showBrand: boolean;
  descriptionLabel: string;
  priceLabel: string;
  priceRequired: boolean;
  categories: string[];
  intro: string;
};

const PROFILES: Record<CategoryKey, BusinessProfile> = {
  farmacia: {
    key: "farmacia",
    canPublishItems: true,
    item: "produto",
    newWord: "novo",
    itemsNav: "Medicamentos e produtos",
    namePlaceholder: "Ex.: Paracetamol 500 mg",
    detailLabel: "Dosagem / apresentação",
    detailPlaceholder: "Ex.: Caixa de 20 comprimidos",
    stockLabel: "Quantidade em stock",
    showBrand: true,
    descriptionLabel: "Descrição",
    priceLabel: "Preço em Kz",
    priceRequired: true,
    categories: ["Medicamentos", "Analgésicos", "Antibióticos", "Higiene", "Cuidados pessoais", "Primeiros socorros", "Bebé e família", "Dispositivos médicos", "Outros"],
    intro: "Publique medicamentos e produtos de saúde com preço e stock atualizados.",
  },
  restaurante: {
    key: "restaurante",
    canPublishItems: true,
    item: "prato",
    newWord: "novo",
    itemsNav: "Menu e pratos",
    namePlaceholder: "Ex.: Muamba de galinha",
    detailLabel: "Tempo de preparação",
    detailPlaceholder: "Ex.: 30 min",
    stockLabel: "Doses disponíveis",
    showBrand: false,
    descriptionLabel: "Descrição / ingredientes",
    priceLabel: "Preço em Kz",
    priceRequired: true,
    categories: ["Carne", "Peixe", "Tradicional", "Acompanhamentos", "Bebidas", "Sobremesas", "Outros"],
    intro: "Mantenha o menu do dia atualizado, com fotografias dos pratos.",
  },
  supermercado: {
    key: "supermercado",
    canPublishItems: true,
    item: "produto",
    newWord: "novo",
    itemsNav: "Produtos",
    namePlaceholder: "Ex.: Arroz agulha 5 kg",
    detailLabel: "Embalagem / peso",
    detailPlaceholder: "Ex.: Pack de 6, 1 kg",
    stockLabel: "Quantidade em stock",
    showBrand: true,
    descriptionLabel: "Descrição",
    priceLabel: "Preço em Kz",
    priceRequired: true,
    categories: ["Mercearia", "Bebidas", "Frescos", "Talho e peixaria", "Padaria", "Limpeza", "Higiene", "Bebé", "Outros"],
    intro: "Mostre os preços das prateleiras para que os clientes comparem antes de sair de casa.",
  },
  loja: {
    key: "loja",
    canPublishItems: true,
    item: "produto",
    newWord: "novo",
    itemsNav: "Produtos",
    namePlaceholder: "Ex.: Samsung Galaxy A15",
    detailLabel: "Modelo / tamanho",
    detailPlaceholder: "Ex.: 128 GB, tamanho M",
    stockLabel: "Quantidade em stock",
    showBrand: true,
    descriptionLabel: "Descrição",
    priceLabel: "Preço em Kz",
    priceRequired: true,
    categories: ["Telemóveis", "Computadores", "Eletrónica", "Moda", "Calçado", "Casa", "Beleza", "Acessórios", "Outros"],
    intro: "Publique o seu catálogo com fotografias, preços e disponibilidade.",
  },
  hotel: {
    key: "hotel",
    canPublishItems: true,
    item: "quarto ou serviço",
    newWord: "novo",
    itemsNav: "Quartos e serviços",
    namePlaceholder: "Ex.: Quarto duplo standard",
    detailLabel: "Capacidade / tipo",
    detailPlaceholder: "Ex.: 2 pessoas, cama de casal",
    stockLabel: "Quartos disponíveis",
    showBrand: false,
    descriptionLabel: "O que está incluído",
    priceLabel: "Preço por noite (Kz)",
    priceRequired: false,
    categories: ["Quarto individual", "Quarto duplo", "Suite", "Restaurante", "Eventos", "Outros serviços"],
    intro: "Mostre os quartos, os serviços e quantos quartos tem livres.",
  },
  hospital: {
    key: "hospital",
    canPublishItems: false,
    item: "serviço",
    newWord: "novo",
    itemsNav: "Serviços e consultas",
    namePlaceholder: "Ex.: Consulta de clínica geral",
    detailLabel: "Especialidade / duração",
    detailPlaceholder: "Ex.: Pediatria, 30 min",
    stockLabel: null,
    showBrand: false,
    descriptionLabel: "Informação para o paciente",
    priceLabel: "Preço em Kz (opcional)",
    priceRequired: false,
    categories: ["Consultas", "Análises", "Exames", "Urgência", "Vacinação", "Outros"],
    intro: "Mantenha o perfil institucional, a localização e os contactos do estabelecimento atualizados.",
  },
  reboque: {
    key: "reboque",
    canPublishItems: true,
    item: "serviço",
    newWord: "novo",
    itemsNav: "Serviços",
    namePlaceholder: "Ex.: Reboque de ligeiros",
    detailLabel: "Área de cobertura",
    detailPlaceholder: "Ex.: No país",
    stockLabel: null,
    showBrand: false,
    descriptionLabel: "Como funciona",
    priceLabel: "Preço base em Kz (opcional)",
    priceRequired: false,
    categories: ["Reboque ligeiro", "Reboque pesado", "Assistência no local", "Pneus", "Bateria", "Outros"],
    intro: "Publique os serviços de assistência e a zona onde atua.",
  },
  atm: {
    key: "atm",
    canPublishItems: false,
    item: "serviço",
    newWord: "novo",
    itemsNav: "Serviços e estado",
    namePlaceholder: "Ex.: Levantamento de dinheiro",
    detailLabel: "Estado atual",
    detailPlaceholder: "Ex.: Com dinheiro e papel",
    stockLabel: null,
    showBrand: false,
    descriptionLabel: "Observações",
    priceLabel: "Taxa em Kz (opcional)",
    priceRequired: false,
    categories: ["Levantamento", "Pagamentos", "Depósito", "Consulta de saldo", "Outros"],
    intro: "Mantenha a localização e os dados de identificação do Multicaixa atualizados.",
  },
  outros: {
    key: "outros",
    canPublishItems: true,
    item: "produto ou serviço",
    newWord: "novo",
    itemsNav: "Produtos e serviços",
    namePlaceholder: "Ex.: Lavagem completa",
    detailLabel: "Detalhe",
    detailPlaceholder: "Ex.: Duração, tamanho ou modelo",
    stockLabel: "Quantidade disponível",
    showBrand: true,
    descriptionLabel: "Descrição",
    priceLabel: "Preço em Kz (opcional)",
    priceRequired: false,
    categories: ["Produtos", "Serviços", "Outros"],
    intro: "Publique o que oferece, com preço e fotografias.",
  },
};

export function businessProfile(category: string | null | undefined): BusinessProfile {
  return PROFILES[normalizeCategoryKey(category)];
}
