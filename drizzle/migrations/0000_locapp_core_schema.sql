-- Business profiles
CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid UNIQUE,
  business_name text NOT NULL,
  category text NOT NULL DEFAULT 'farmacia',
  business_type text,
  description text,
  phone text,
  whatsapp text,
  address text,
  municipality text,
  province text NOT NULL DEFAULT 'Luanda',
  latitude double precision,
  longitude double precision,
  open_24h boolean NOT NULL DEFAULT false,
  image_url text,
  verification_status text NOT NULL DEFAULT 'pending',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vendors_category_chk CHECK (category IN ('farmacia','restaurante','reboque','hotel','hospital','atm','outros')),
  CONSTRAINT vendors_name_len CHECK (char_length(business_name) BETWEEN 2 AND 160)
);
GRANT SELECT ON public.vendors TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendors TO authenticated;
GRANT ALL ON public.vendors TO service_role;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vendors are publicly readable" ON public.vendors FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners create their vendor" ON public.vendors FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() AND is_demo = false AND verification_status = 'pending');
CREATE POLICY "Owners update their vendor" ON public.vendors FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid() AND is_demo = false);
CREATE POLICY "Owners delete their vendor" ON public.vendors FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- Products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  owner_id uuid,
  name text NOT NULL,
  brand text,
  category text,
  detail text,
  description text,
  price numeric(14,2),
  currency text NOT NULL DEFAULT 'Kz',
  stock_quantity integer,
  available boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'draft',
  image_urls text[] NOT NULL DEFAULT '{}',
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_status_chk CHECK (status IN ('draft','published')),
  CONSTRAINT products_name_len CHECK (char_length(name) BETWEEN 1 AND 160),
  CONSTRAINT products_price_chk CHECK (price IS NULL OR price >= 0),
  CONSTRAINT products_stock_chk CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  CONSTRAINT products_images_chk CHECK (cardinality(image_urls) <= 5)
);
CREATE INDEX products_vendor_idx ON public.products(vendor_id);
CREATE INDEX products_status_idx ON public.products(status);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published products are public" ON public.products FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Owners read own products" ON public.products FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Owners create products for own vendor" ON public.products FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND is_demo = false AND EXISTS (SELECT 1 FROM public.vendors v WHERE v.id = vendor_id AND v.owner_id = auth.uid()));
CREATE POLICY "Owners update own products" ON public.products FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND is_demo = false AND EXISTS (SELECT 1 FROM public.vendors v WHERE v.id = vendor_id AND v.owner_id = auth.uid()));
CREATE POLICY "Owners delete own products" ON public.products FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- Knowledge contents used by AI search
CREATE TABLE public.contents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text,
  content text,
  category text,
  location text,
  source_type text NOT NULL DEFAULT 'conteúdo',
  source_url text,
  latitude double precision,
  longitude double precision,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contents_status_chk CHECK (status IN ('draft','published'))
);
GRANT SELECT ON public.contents TO anon, authenticated;
GRANT ALL ON public.contents TO service_role;
ALTER TABLE public.contents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published contents are public" ON public.contents FOR SELECT TO anon, authenticated USING (status = 'published');

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER vendors_touch BEFORE UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER products_touch BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER contents_touch BEFORE UPDATE ON public.contents FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Owners cannot self-verify or change ownership
CREATE OR REPLACE FUNCTION public.protect_vendor_verification()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    NEW.verification_status = OLD.verification_status;
    NEW.owner_id = OLD.owner_id;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER vendors_protect BEFORE UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_verification();

-- Platform guide contents
INSERT INTO public.contents (title, summary, content, category, source_type, status) VALUES
('Como funciona a Locapp', 'A Locapp ajuda a encontrar produtos, farmácias e serviços em Luanda.', 'A Locapp é uma plataforma de pesquisa e localização de produtos, estabelecimentos e prestadores de serviços em Luanda, Angola. Os consumidores podem pesquisar produtos, comparar preços publicados pelas empresas e ver os estabelecimentos no mapa. A primeira fase dá prioridade a farmácias, medicamentos e produtos de saúde. Restaurantes, reboques, hotéis, hospitais, ATM e outros serviços serão adicionados por fases.', 'Plataforma', 'guia', 'published'),
('Como publicar produtos na Locapp', 'Empresas criam uma conta, registam o estabelecimento e publicam produtos.', 'Para publicar produtos: 1) criar uma conta empresarial em Entrar; 2) preencher o perfil da empresa com nome comercial, telefone, morada, município e localização; 3) adicionar produtos com nome, categoria, preço em Kz, stock e fotografias da galeria; 4) marcar como publicado. Cada empresa só pode editar os seus próprios produtos.', 'Empresas', 'guia', 'published'),
('Preços e disponibilidade', 'Os preços são publicados pelas empresas e podem mudar.', 'Os preços e o stock apresentados na Locapp são declarados pelas próprias empresas e indicam a data da última atualização. Não são garantidos em tempo real. Confirme sempre o preço e a disponibilidade diretamente com o estabelecimento antes de se deslocar. Registos marcados como demonstração são fictícios.', 'Informação', 'guia', 'published');

-- Demo vendors (clearly flagged)
INSERT INTO public.vendors (id, owner_id, business_name, category, business_type, description, address, municipality, province, latitude, longitude, open_24h, verification_status, is_demo) VALUES
('00000000-0000-4000-a000-000000000001', NULL, 'Kiala Saúde Demo', 'farmacia', 'Loja de produtos de saúde', 'Estabelecimento de demonstração para testar a Locapp. Os dados são fictícios.', 'Avenida de Demonstração, 12', 'Luanda', 'Luanda', -8.8383, 13.2344, true, 'demo', true),
('00000000-0000-4000-a000-000000000002', NULL, 'BemEstar Luanda Demo', 'farmacia', 'Higiene e cuidados pessoais', 'Estabelecimento de demonstração para testar a Locapp. Os dados são fictícios.', 'Rua Fictícia do Bem-Estar, 25', 'Belas', 'Luanda', -8.918, 13.185, false, 'demo', true),
('00000000-0000-4000-a000-000000000003', NULL, 'VidaPlena Comercial Demo', 'farmacia', 'Produtos de saúde e primeiros socorros', 'Estabelecimento de demonstração para testar a Locapp. Os dados são fictícios.', 'Largo de Exemplo, 8', 'Viana', 'Luanda', -8.9035, 13.374, true, 'demo', true),
('00000000-0000-4000-a000-000000000004', NULL, 'MwanaCare Demo', 'farmacia', 'Cuidados de bebé e família', 'Estabelecimento de demonstração para testar a Locapp. Os dados são fictícios.', 'Travessa Imaginária, 41', 'Talatona', 'Luanda', -8.9147, 13.183, false, 'demo', true),
('00000000-0000-4000-a000-000000000005', NULL, 'ProntoMed Loja Demo', 'farmacia', 'Dispositivos e acessórios médicos', 'Estabelecimento de demonstração para testar a Locapp. Os dados são fictícios.', 'Avenida Modelo, 100', 'Cacuaco', 'Luanda', -8.781, 13.372, false, 'demo', true);

INSERT INTO public.products (vendor_id, name, brand, category, description, price, status, is_demo) SELECT ('00000000-0000-4000-a000-00000000000'||v.n)::uuid, v.name, v.brand, v.cat, 'Produto fictício de demonstração.', v.price, 'published', true FROM (VALUES (1,'Gel de mãos Fresh','KialaCare Demo','Higiene',767),(1,'Champô Diário','KialaCare Demo','Higiene',1401),(1,'Escova Dentária Soft','KialaCare Demo','Higiene',2035),(1,'Algodão Hidrófilo','KialaCare Demo','Higiene',2669),(1,'Creme Hidratante Dia','KialaCare Demo','Higiene',3303),(1,'Solução de Limpeza Skin','KialaCare Demo','Higiene',3937),(1,'Gel de Banho Neutro','KialaCare Demo','Higiene',4571),(1,'Loção Corporal Suave','KialaCare Demo','Higiene',5205),(1,'Pente Compacto','KialaCare Demo','Higiene',5839),(1,'Creme de Mãos Nutri','KialaCare Demo','Higiene',6473),(2,'Creme Solar Solare','BemViva Demo','Cuidados pessoais',7318),(2,'Óleo Corporal Leve','BemViva Demo','Cuidados pessoais',7952),(2,'Creme Facial Balance','BemViva Demo','Cuidados pessoais',8586),(2,'Máscara Facial Soft','BemViva Demo','Cuidados pessoais',9220),(2,'Creme de Pés Comfort','BemViva Demo','Cuidados pessoais',9854),(2,'Esponja de Banho Soft','BemViva Demo','Cuidados pessoais',10488),(2,'Creme de Barbear Smooth','BemViva Demo','Cuidados pessoais',11122),(2,'Sabonete Facial Clear','BemViva Demo','Cuidados pessoais',11756),(2,'Creme de Mãos Silk','BemViva Demo','Cuidados pessoais',12390),(2,'Condicionador Daily','BemViva Demo','Cuidados pessoais',13024),(3,'Pensos Adesivos Flex','VidaPlena Demo','Primeiros socorros',13869),(3,'Fita Médica Soft','VidaPlena Demo','Primeiros socorros',14503),(3,'Soro de Limpeza Demo','VidaPlena Demo','Primeiros socorros',15137),(3,'Máscara de Proteção Basic','VidaPlena Demo','Primeiros socorros',15771),(3,'Tesoura de Primeiros Socorros','VidaPlena Demo','Primeiros socorros',16405),(3,'Gaze Não Tecida','VidaPlena Demo','Primeiros socorros',17039),(3,'Fita de Fixação Skin','VidaPlena Demo','Primeiros socorros',17673),(3,'Estojo Primeiros Socorros','VidaPlena Demo','Primeiros socorros',18307),(3,'Saco Térmico Reutilizável','VidaPlena Demo','Primeiros socorros',18941),(3,'Almofada Térmica Soft','VidaPlena Demo','Primeiros socorros',1075),(4,'Fraldas Bebé Mini','MwanaBem Demo','Bebé e família',1920),(4,'Creme de Assadura Demo','MwanaBem Demo','Bebé e família',2554),(4,'Loção Bebé Daily','MwanaBem Demo','Bebé e família',3188),(4,'Biberão Eco 150 ml','MwanaBem Demo','Bebé e família',3822),(4,'Escova de Biberão','MwanaBem Demo','Bebé e família',4456),(4,'Soro Nasal Demo','MwanaBem Demo','Bebé e família',5090),(4,'Creme Familiar Calm','MwanaBem Demo','Bebé e família',5724),(4,'Fraldas Bebé Maxi','MwanaBem Demo','Bebé e família',6358),(4,'Gel de Banho Bebé','MwanaBem Demo','Bebé e família',6992),(4,'Kit Higiene Bebé','MwanaBem Demo','Bebé e família',7626),(5,'Termómetro Digital Basic','ProntoMed Demo','Dispositivos médicos',8471),(5,'Oxímetro de Dedo Demo','ProntoMed Demo','Dispositivos médicos',9105),(5,'Máscara Reutilizável Basic','ProntoMed Demo','Dispositivos médicos',9739),(5,'Caixa de Comprimidos Semanal','ProntoMed Demo','Dispositivos médicos',10373),(5,'Muleta Ajustável Demo','ProntoMed Demo','Dispositivos médicos',11007),(5,'Penso Elástico Sport','ProntoMed Demo','Dispositivos médicos',11641),(5,'Medidor de Temperatura Flex','ProntoMed Demo','Dispositivos médicos',12275),(5,'Luvas Reutilizáveis Care','ProntoMed Demo','Dispositivos médicos',12909),(5,'Suporte de Pulso Flex','ProntoMed Demo','Dispositivos médicos',13543),(5,'Luz de Leitura Clínica','ProntoMed Demo','Dispositivos médicos',14177)) AS v(n,name,brand,cat,price);