# Design System · Aplicativo

**Vigente em12/12/2026.** Detalhes do produto seguem o ajuste pontual aprovado por Erick; as restantes telas preservam o padrão consolidado. [PRD](PRD.md) · [SRS](SRS.md) · [Arquitetura](ARCHITECTURE.md) · [Changelog](../CHANGELOG.md)

## Identidade e fontes

Confeitaria artesanal refinada, com fotos como destaque, superfícies claras, texto legível, bordô nas ações e dourado em detalhes da marca/sacola. Lato é a fonte de interface (400/700); Great Vibes é reservada à expressão da marca. Fontes locais e licenças permanecem em public/fonts. Não substituir identidade ao refatorar o código.

Referência visual: [UI-App-Confeit/Figma](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=17-4341), PNGs privados aprovados, composição Coffee e hierarquia de gestão Gestly. PNGs de revisão ficam fora de public/dist. A marca Presente Doce continua no piloto; a extração para um produto neutro é etapa posterior.

## Onde alterar

| Arquivo | Responsabilidade |
| --- | --- |
| src/design-system/tokens.css | Fontes locais, cores semânticas, dimensões, pesos e temas |
| src/design-system/typography.css | Classes e hierarquia tipográfica compartilhadas |
| src/design-system/components.css | Superfícies, formulários, navegação, catálogo, compra, gestão e breakpoints vigentes |
| src/design-system/top-header.css | Geometria comum de navegação |
| src/design-system/brand.ts | Validação de contraste da cor configurável |
| src/index.css | Entrada/ordem de imports, sem remendos por rodada |

As folhas antigas de aparência/jornada/MVP/prints foram consolidadas respeitando ordem de cascata e layers. Não criar outra folha datada para sobrepor o padrão. Corrigir a regra/componente vigente, preservando estados de hover, foco, desativado, erro e tema. Classes utilitárias ainda compõem detalhes locais; uma alteração de tokens não autoriza afirmar que não resta nenhum valor específico de componente.

## Grid, tipografia e controles

- Base8px; seções16px. Título de categoria até o card16px; produtos vizinhos8px horizontal/vertical. Conteúdo responsivo, sem largura mínima que exceda320px.
- Títulos de páginas20px; texto-base16px; tópicos15px na composição atual. Peso700 para hierarquia/valores e400 para texto. Campos mobile mantêm pelo menos16px para evitar zoom automático de foco, sem bloquear o zoom manual.
- Alvo de toque44px mesmo quando o ícone visível é menor. Ação principal à direita; cancelar/voltar secundário e excluir destrutivo distintos. Não agrupar retorno e favorito numa ação só nem duplicar menu.
- Estados de publicação/erro não se confundem com sucesso. Bordas/sombras discretas separam grupos; glassmorphism onde já aprovado, com contraste e alternativa legível.
- Claro/Escuro/Sistema e cor configurável têm base preservada para evolução. A interface de perfil/aparência continua oculta no recorte atual; não expor só porque o tema existe.

## Cabeçalho único

TopHeader é a base de Header na Home, PageHeader nas internas e AdminPage na gestão; Login usa a mesma geometria com variante da marca. Slots: retorno/avatar, título/marca central, ação de menu quando fornecida pela tela.

Laterais/topo/base8px, linha48px, controles44×44px; altura64px mais safe-area superior aplicada uma vez. Laterais respeitam recortes do aparelho. Medir a superfície disponível: viewport público, conteúdo após sidebar no desktop administrativo e diálogo no Login centralizado. Cabeçalho da sacola/checkout não fica limitado à largura dos cards. Título longo usa reticências sem perder nome acessível.

No detalhe, o mesmo cabeçalho sobrepõe a foto, sem título central, com ícones brancos e fundo de vidro suave/translúcido. Mantém geometria/área segura e rola junto à página; não duplica navegação. Rolagem normal, sem sticky. Não tingir artificialmente a barra de hora/Wi-Fi. Navegador e sistema controlam suas barras/gestos; PWA instalada e app Capacitor têm contextos próprios. Não prometer imersão nativa por abrir um link.

## Catálogo, detalhe e sacola

- Produto usa ProductCard/CatalogCard e variantes comuns para visitante/Live Mode. Foto livre de likes; + padrão no canto superior esquerdo e edição contextual à direita. Categoria tem edição maior e área de toque suficiente. Preço legível, sem A partir de ou disponibilidade de pronta entrega no recorte ativo.
- Home começa em Todos, categorias horizontais sem scrollbar e sem busca. Categoria escolhida não repete título acima dos produtos; Todos agrupa por título.
- Ficha tem área da foto de ponta a ponta até o topo, imagem inteira com object-fit:contain (sem recorte/distorção), fundo neutro quando as proporções diferem e cantos inferiores18px, cabeçalho sobreposto e quantidade no card superior. A borda inferior da foto mantém a posição anterior: a linha natural do cabeçalho e o antigo recuo de8px são absorvidos pela imagem, sem deslocar título/preço. A descrição usa altura automática, texto completo, quebras de linha preservadas e padding12px, sem rolagem interna nem corte. Tópicos continuam em etapas. Sem observações genéricas, Incluído, Estimado ou bloco Feito para si. Detalhes opcionais pertencem ao card de referências habilitado.
- Tópicos: título8px do topo/lateral internos; lista8px após título; opções4px entre si; Avançar8px após última opção. Círculos de escolha coerentes, sem prefixo + antes dos preços. Grupo base define preço, extras acrescentam; texto obrigatório/limites não vira ruído visual além do necessário para validar.
- Check de confirmação aparece antes de voltar à origem; feedback não cobre a sacola. Sacola expandida após adicionar e compacta depois de interação, inferior direita, ícone dourado e quantidade.
- Linhas da sacola/checkout compartilham frame, padding8px junto às divisórias, topo dos textos/ações alinhado à foto e controles inferiores na base dela. Valor sob título é total por quantidade; lápis/lixeira no topo direito. Selecionar todos e estado parcial são visíveis; rodapé da sacola é fixo com área segura e espaço para o conteúdo.

## Checkout e gestão

Finalização inicia no topo com foco no título, sem teclado automático. Cards para itens, entrega/recolha, data/hora, dados, pagamento e resumo. Data/hora ficam em coluna até420px e não ultrapassam bordas. Morada estruturada sem API Google nesta etapa. Não reintroduzir convite de conta nem recibo intermediário.

Gestão usa o mesmo padrão de cabeçalho, controles e fontes; seções em superfícies com hierarquia clara, abas/pílulas horizontais e dados carregados antes de avaliação visual. Módulos avançados preservam os mesmos componentes no sandbox. Cores de ação/status precisam de semântica e contraste, sem tornar todos os elementos bordô por conveniência.

## Verificação e manutenção

Conferir320/393/768/1440, contraste, teclado/foco, scroll, movimento reduzido e estados de rede. Capturar a tela estabilizada: não comparar enquanto carregando, animando ou com hover acidental. Mudanças de aparência começam por um componente/tela no tamanho de referência antes de replicar. Regressão automatizada, Preview, produção, teste físico e aceite operacional são evidências distintas.

A limpeza de03/12 inclui comparação de estilos/geometria contra a base, além das jornadas de compra/gestão e regras. Resultados, limitações, versões e parecer ficam no Daily Log compartilhado; o changelog resume a entrega. As decisões anteriores estão preservadas na versão Git anterior e no arquivo técnico privado, sem competir com este padrão vigente.
