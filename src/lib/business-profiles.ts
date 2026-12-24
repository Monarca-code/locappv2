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
  categoryGroups?: { label: string; items: { value: string; label: string }[] }[];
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
    priceLabel: "Preço",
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
    stockLabel: null,
    showBrand: true,
    descriptionLabel: "Descrição / ingredientes",
    priceLabel: "Preço",
    priceRequired: true,
    categories: ["Prato do Dia", "Combos e Promoções", "Pratos Tradicionais / Típicos", "Entradas", "Petiscos e Tira-gostos", "Saladas", "Sopas e Caldos", "Carnes", "Aves", "Peixes e Frutos do Mar", "Massas e Risotos", "Pizzas", "Vegetariano / Vegano", "Hambúrgueres", "Sanduíches e Pregos", "Salgados e Pastéis", "Acompanhamentos", "Molhos e Extras", "Sobremesas e Doces", "Bolos e Pastelaria", "Gelados", "Sumos Naturais", "Refrigerantes e Águas", "Cervejas e Cidras", "Vinhos e Espumantes", "Cocktails e Espirituosas", "Cafetaria e Chás"],
    categoryGroups: [
      { label: "Destaques", items: [{ value: "prato-do-dia", label: "Prato do Dia" }, { value: "combos-promocoes", label: "Combos e Promoções" }, { value: "tradicionais", label: "Pratos Tradicionais / Típicos" }] },
      { label: "Entradas e Leves", items: [{ value: "entradas", label: "Entradas" }, { value: "petiscos", label: "Petiscos e Tira-gostos" }, { value: "saladas", label: "Saladas" }, { value: "sopas-caldos", label: "Sopas e Caldos" }] },
      { label: "Pratos Principais", items: [{ value: "carnes", label: "Carnes" }, { value: "aves", label: "Aves" }, { value: "peixes-mariscos", label: "Peixes e Frutos do Mar" }, { value: "massas-risotos", label: "Massas e Risotos" }, { value: "pizzas", label: "Pizzas" }, { value: "vegetariano-vegano", label: "Vegetariano / Vegano" }] },
      { label: "Lanches e Rápidos", items: [{ value: "hamburgueres", label: "Hambúrgueres" }, { value: "sanduiches-pregos", label: "Sanduíches e Pregos" }, { value: "salgados-pasteis", label: "Salgados e Pastéis" }] },
      { label: "Complementos", items: [{ value: "acompanhamentos", label: "Acompanhamentos" }, { value: "molhos-extras", label: "Molhos e Extras" }] },
      { label: "Sobremesas", items: [{ value: "sobremesas-doces", label: "Sobremesas e Doces" }, { value: "bolos-pastelaria", label: "Bolos e Pastelaria" }, { value: "gelados", label: "Gelados" }] },
      { label: "Bebidas", items: [{ value: "sumos-naturais", label: "Sumos Naturais" }, { value: "refrigerantes-aguas", label: "Refrigerantes e Águas" }, { value: "cervejas-cidras", label: "Cervejas e Cidras" }, { value: "vinhos-espumantes", label: "Vinhos e Espumantes" }, { value: "cocktails-espirituosas", label: "Cocktails e Espirituosas" }, { value: "cafetaria-chas", label: "Cafetaria e Chás" }] },
    ],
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
    priceLabel: "Preço",
    priceRequired: true,
    categories: ["Frutas, Legumes e Verduras", "Talho e Carnes", "Peixaria e Frutos do Mar", "Charcutaria, Queijos e Fiambres", "Laticínios e Ovos", "Padaria e Pastelaria", "Congelados e Pré-cozinhados", "Arroz, Massas, Feijão e Grãos", "Fuba, Farinhas e Cereais", "Óleos, Azeites, Molhos e Temperos", "Enlatados e Conservas", "Pequeno-Almoço", "Chocolates, Doces e Snacks", "Águas, Sumos e Néctares", "Refrigerantes e Energéticos", "Cervejas e Cidras", "Vinhos e Espumantes", "Bebidas Espirituosas e Licores", "Higiene Pessoal", "Cosméticos e Perfumaria", "Mundo do Bebé", "Produtos de Limpeza e Detergentes", "Tratamento de Roupa", "Papel Higiénico e Descartáveis", "Utilidades Domésticas e Bazar", "Animais de Estimação", "Promoções e Ofertas"],
    categoryGroups: [
      { label: "Frescos e Perecíveis", items: [{ value: "frutas-legumes", label: "Frutas, Legumes e Verduras" }, { value: "talho-carnes", label: "Talho e Carnes" }, { value: "peixaria-mariscos", label: "Peixaria e Frutos do Mar" }, { value: "charcutaria-queijos", label: "Charcutaria, Queijos e Fiambres" }, { value: "laticinios-ovos", label: "Laticínios e Ovos" }, { value: "padaria-pastelaria", label: "Padaria e Pastelaria" }, { value: "congelados", label: "Congelados e Pré-cozinhados" }] },
      { label: "Mercearia e Despensa", items: [{ value: "arroz-massas-graos", label: "Arroz, Massas, Feijão e Grãos" }, { value: "fuba-farinhas", label: "Fuba, Farinhas e Cereais" }, { value: "oleos-azeites-temperos", label: "Óleos, Azeites, Molhos e Temperos" }, { value: "enlatados-conservas", label: "Enlatados e Conservas" }, { value: "pequeno-almoco", label: "Pequeno-Almoço (Café, Chá, Açúcar, Bolachas)" }, { value: "doces-snacks", label: "Chocolates, Doces e Snacks" }] },
      { label: "Bebidas", items: [{ value: "aguas-sumos", label: "Águas, Sumos e Néctares" }, { value: "refrigerantes-energeticos", label: "Refrigerantes e Energéticos" }, { value: "cervejas-cidras", label: "Cervejas e Cidras" }, { value: "vinhos-espumantes", label: "Vinhos e Espumantes" }, { value: "bebidas-espirituosas", label: "Bebidas Espirituosas e Licores" }] },
      { label: "Higiene e Beleza", items: [{ value: "higiene-pessoal", label: "Higiene Pessoal (Sabonetes, Champô, Pasta)" }, { value: "cosmeticos-perfumaria", label: "Cosméticos e Perfumaria" }, { value: "mundo-bebe", label: "Mundo do Bebé (Fraldas, Leites, Toalhitas)" }] },
      { label: "Limpeza e Casa", items: [{ value: "limpeza-casa", label: "Produtos de Limpeza e Detergentes" }, { value: "lavandaria", label: "Tratamento de Roupa (Sabão, Amaciador)" }, { value: "papel-descartaveis", label: "Papel Higiénico, Guardanapos e Descartáveis" }, { value: "utilidades-domesticas", label: "Utilidades Domésticas e Bazar" }] },
      { label: "Outros", items: [{ value: "animais-estimacao", label: "Animais de Estimação (Ração e Acessórios)" }, { value: "promocoes", label: "Promoções e Ofertas" }] },
    ],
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
    priceLabel: "Preço",
    priceRequired: true,
    categories: ["Roupa Feminina", "Roupa Masculina", "Moda Infantil e Bebé", "Calçado e Sapatilhas", "Malas, Relógios e Acessórios", "Telemóveis e Tablets", "Computadores e Informática", "TV, Áudio e Colunas de Som", "Videojogos e Consolas", "Carregadores, Cabos e Capas", "Eletrodomésticos", "Móveis e Decoração", "Cama, Mesa e Banho", "Utensílios de Cozinha", "Perfumaria e Cosméticos", "Cuidados com o Cabelo e Perucas", "Saúde e Bem-Estar", "Ferramentas e Ferragens", "Material de Construção e Tintas", "Iluminação e Material Elétrico", "Peças e Acessórios Auto / Moto", "Papelaria, Livros e Material Escolar", "Desporto e Fitness", "Brinquedos e Jogos", "Outros Produtos"],
    categoryGroups: [
      { label: "Moda e Acessórios", items: [{ value: "roupa-feminina", label: "Roupa Feminina" }, { value: "roupa-masculina", label: "Roupa Masculina" }, { value: "moda-infantil", label: "Moda Infantil e Bebé" }, { value: "calcado", label: "Calçado e Sapatilhas" }, { value: "malas-acessorios", label: "Malas, Relógios e Acessórios" }] },
      { label: "Tecnologia e Eletrónicos", items: [{ value: "telemoveis-tablets", label: "Telemóveis e Tablets" }, { value: "computadores-informatica", label: "Computadores e Informática" }, { value: "tv-audio-som", label: "TV, Áudio e Colunas de Som" }, { value: "videojogos-consolas", label: "Videojogos e Consolas" }, { value: "acessorios-eletronicos", label: "Carregadores, Cabos e Capas" }] },
      { label: "Casa, Móveis e Eletrodomésticos", items: [{ value: "eletrodomesticos", label: "Eletrodomésticos (Frigoríficos, Fogões, Micro-ondas)" }, { value: "moveis-decoracao", label: "Móveis e Decoração" }, { value: "cama-mesa-banho", label: "Cama, Mesa e Banho" }, { value: "cozinha-utensilios", label: "Utensílios de Cozinha" }] },
      { label: "Beleza, Saúde e Cuidados", items: [{ value: "perfumaria-cosmeticos", label: "Perfumaria e Cosméticos" }, { value: "cabelo-estetica", label: "Cuidados com o Cabelo e Perucas" }, { value: "saude-bem-estar", label: "Saúde e Bem-Estar" }] },
      { label: "Ferragens, Auto e Construção", items: [{ value: "ferramentas-bricolage", label: "Ferramentas e Ferragens" }, { value: "material-construcao", label: "Material de Construção e Tintas" }, { value: "iluminacao-eletricidade", label: "Iluminação e Material Elétrico" }, { value: "pecas-acessorios-auto", label: "Peças e Acessórios Auto / Moto" }] },
      { label: "Lazer, Papelaria e Outros", items: [{ value: "papelaria-escritorio", label: "Papelaria, Livros e Material Escolar" }, { value: "desporto-fitness", label: "Desporto e Fitness" }, { value: "brinquedos-jogos", label: "Brinquedos e Jogos" }, { value: "outros-produtos", label: "Outros Produtos" }] },
    ],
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
    showBrand: true,
    descriptionLabel: "O que está incluído",
    priceLabel: "Preço por noite",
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
    priceLabel: "Preço (opcional)",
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
    detailPlaceholder: "Cidade, região ou países onde atua",
    stockLabel: null,
    showBrand: false,
    descriptionLabel: "Como funciona",
    priceLabel: "Preço base (opcional)",
    priceRequired: false,
    categories: ["Reboque ligeiro", "Reboque pesado", "Assistência no local", "Pneus", "Bateria", "Outros"],
    intro: "Publique os serviços de assistência e a zona onde atua.",
  },
  atm: {
    key: "atm",
    canPublishItems: false,
    item: "serviço",
    newWord: "novo",
    itemsNav: "Caixas ATM",
    namePlaceholder: "Ex.: ATM Angomart — Zango 3",
    detailLabel: "Localização",
    detailPlaceholder: "Indique o nome do estabelecimento ou ponto de referência",
    stockLabel: null,
    showBrand: false,
    descriptionLabel: "Observações",
    priceLabel: "Taxa (opcional)",
    priceRequired: false,
    categories: ["Levantamento", "Pagamentos", "Depósito", "Consulta de saldo", "Outros"],
    intro: "Registe o local onde existem caixas ATM e mantenha a disponibilidade atualizada.",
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
    priceLabel: "Preço (opcional)",
    priceRequired: false,
    categories: ["Produtos", "Serviços", "Outros"],
    intro: "Publique o que oferece, com preço e fotografias.",
  },
};

export function businessProfile(category: string | null | undefined): BusinessProfile {
  return PROFILES[normalizeCategoryKey(category)];
}
