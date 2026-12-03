# Design System — Aplicativo Presente Doce

**Atualização vigente ·03/12/2026:** [fechamento e precedência das decisões de28/29nov e03dez](CABECALHO-E-FECHAMENTO-0312.md). As decisões datadas mais recentes substituem os trechos históricos correspondentes abaixo.

**Versão 2.1 · 26/11/2026 · Europe/Lisbon**  
**Estado:** direção visual vigente do MVP e dos módulos em sandbox. Os frames aprovados no UI-App-Confeit são a fonte oficial para a próxima implementação.

[Índice](README.md) · [PRD](PRD.md) · [Mapa](MAPA-DE-TELAS.md) · [SRS](SRS.md) · [Figma UI-App-Confeit](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=17-4341)

## 1. Propósito e fonte única

A linguagem visual combina confeitaria artesanal refinada, leitura simples e autonomia de uso pelo celular. A direção de 26/11 estabelece a precedência do Figma aprovado sobre as composições e orientações visuais anteriores.

Usar tokens de cor, tipografia, ícones, componentes de formulário, bottom sheets e espaçamentos do padrão aprovado em toda a interface, inclusive nos módulos em sandbox. Mapear estilos e variáveis do Figma a [tokens.css](../src/design-system/tokens.css). Valores divergentes devem ser reconciliados nos tokens e componentes comuns.

Metadados do Figma foram conferidos em 26/11. A cota do conector impediu a extração dos valores aplicados e dos vínculos de variáveis. As tabelas de cores e dimensões abaixo identificam a base implementada até que o executor faça a correspondência com os frames. [Histórico da base](https://github.com/Erick-Douglas/App-PresenteDoce/blob/e79ff700e168527f28f9b5534e9de91e42e2ad3a/docs/DESIGN_SYSTEM.md)

### 1.1 Referências no Figma

| Fonte | Uso |
| --- | --- |
| [Brand Kit](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2048-746) · [Paleta](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2047-772) | Conferir assinaturas da marca e valores efetivamente aplicados nos frames. Nomes de camadas legadas não validam fontes ou cores. |
| [Componentes](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2032-14893) · [Top Header](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2066-1070) | Usar as variantes Loja e Gestão e manter uma base comum de ícones e espaçamentos. |
| [Card de Produto](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2066-1011) · [Carrinho Flutuante](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2032-14854) | Reusar variantes Visitante e Live Mode e a entrada de sacola. |
| [Telas e IDs na SRS](SRS.md#1-escopo-e-rastreabilidade) | Vincular layout, estado e critério de aceite por controle. Na Tela 05, confirmar a variante final da sacola e localizar ou aprovar o frame do formulário único. |

## 2. Identidade e tipografia

| Função                              | Base                                                               |
| ----------------------------------- | ------------------------------------------------------------------ |
| Marca                               | Presente Doce; assinatura clara com presente dourado no topo bordô |
| Bordô                               | #800000                                                            |
| Dourado                             | #FBCE00                                                            |
| Creme de apoio                      | #FFF6DB                                                            |
| Leitura, campos, navegação, títulos | Lato 400 e 700                                                     |
| Assinatura/saudação                 | Great Vibes 400, uso restrito                                      |
| Corpo                               | 1rem; entrelinha 1,5 na base                                       |
| Secundário/legenda                  | 0,875rem / 0,75rem                                                 |
| Escalas fluidas                     | Display, página, módulo e seção definidos em tokens.css            |

Usar pesos da família disponível; títulos se distinguem por hierarquia e espaçamento, não por aumentar tudo. Figma deve mostrar título de página, card, produto, valor, informação secundária e aviso em contexto.

## 3. Superfícies e semânticas

| Papel               | Claro   | Escuro  |
| ------------------- | ------- | ------- |
| Canvas              | #F7F5F3 | #151519 |
| Superfície          | #FFFFFF | #1E1E22 |
| Sutil               | #FAFAF9 | #242428 |
| Preenchimento suave | #F5F5F4 | #2C2C31 |
| Texto principal     | #1A1A1A | #F3F1ED |
| Texto secundário    | #57534E | #AAA6AD |
| Borda               | #E7E5E4 | #34343B |
| Sucesso             | #2D6446 | #91D4A6 |
| Atenção             | #855B1E | #EBC47C |
| Destrutivo/erro     | #A13B2E | #F4A69B |

As cores correspondem aos tokens do código local e servem para reconciliar a implementação com o Figma. Superfícies, bordas e textos semânticos acompanham o tema. Verificar contraste sobre a cor da loja. Preservar as cores originais de fotografias e logótipos.

## 4. Dimensões e componentes

Base: controle de toque 44 px, card 14 px de raio, campo 10 px, largura de página até 72rem e de formulário administrativo até 52rem; gutters/paddings fluidos. Um ícone compacto pode ocupar área de toque maior que sua parte visível.

Componentes do código: Header, AdminPage, Sidebar, ManagementNav, CatalogCard/Grid, CategoryEditButton, ProductEditButton, ProductChoices, OptionGroupsEditor, FloatingCart, StoreDialog, AppSelect e os blocos Panel/Field/Metrics/Empty/ActionForm. Mapear equivalentes editáveis no Figma, incluindo foco, hover, pressionado, ocupado, desativado e erro.

CSS de composição:

- [components.css](../src/design-system/components.css): elementos comuns e vitrine.
- [platform.css](../src/design-system/platform.css): módulos/gestão.
- [journey.css](../src/design-system/journey.css): jornada compartilhada.
- [modifiers.css](../src/design-system/modifiers.css): grupos e edição.
- [appearance.css](../src/design-system/appearance.css): perfil, menu e aparência.
- [cart.css](../src/design-system/cart.css): ficha/carrinho/checkout.
- [typography.css](../src/design-system/typography.css): papéis de texto.

O índice de importação é [src/index.css](../src/index.css). Nenhum arquivo de estilos é alterado nesta consolidação documental.

## 5. Composição e variantes de lançamento

As Telas 01–05 da [matriz de referência](SRS.md#1-escopo-e-rastreabilidade) governam a composição do MVP. Usar as variantes de header, card e ficha para distinguir visitante e Live Mode. Busca, categorias, grupos de escolha e retorno da sacola seguem os componentes e espaçamentos desses frames.

Na ficha pública, priorizar leitura e personalização. Controles de edição aparecem apenas no Live Mode autorizado. Medidas de toque da base e estados de foco devem ser conferidos ao reaproveitar os componentes.

Na sacola, distinguir cada linha e sua configuração, quantidades, valores e ações. Finalizar compra leva ao formulário único. Usar o mesmo padrão de campos, feedback e bottom sheets. Enquanto houver duas variantes de Tela 05, registrar a escolha e seus estados antes do aceite.

O desenho contém ações que precisam de ajuste de recorte. Cadastro e Google/Apple ficam fora do login de equipa, menu e barra inferior de produção só levam a destinos habilitados, e cupom/seleção parcial precisam de decisão funcional. Na sacola, os dois exemplos exibem subtotal de 64,80 € e total de 864,80 €. O exemplo deve ser reconciliado com o cálculo canónico. [Questões da SRS](SRS.md#8-questões-abertas-para-revisão)

## 6. Navegação, perfil e tema

Seguir as variantes aprovadas de cabeçalho e menu. No Live Mode, filtrar destinos e ações de acordo com as flags de produção. A prévia como cliente preserva a sessão e apresenta apenas a jornada pública.

Claro/Escuro/Sistema são escolhas persistidas no aparelho; Sistema acompanha a preferência do ambiente. Perfil da própria conta permite foto/nome; apresentação não concede papel administrativo.

Área segura faz parte da página, sem pseudo-elemento fixo pintando a área da hora/Wi-Fi e sem mudança de cor por scroll. Meta solicita transparent; aparência física depende do navegador/SO. Figma deve indicar essas limitações em vez de simular capacidades nativas como entregues.

## 7. Regras de UX para todos os módulos

- Usar o mesmo vocabulário e padrão de ação para guardar, cancelar, editar, excluir e voltar.
- Distinguir adicionar nova personalização de editar uma linha existente.
- Dar feedback local e acessível sem cobrir a sacola ou a confirmação.
- Preservar formulário ao falhar/voltar; seletores, teclado e diálogos mantêm foco/scroll.
- Diferenciar estado vazio, carregando, sem resultado, erro e sem permissão.
- Tema escuro deve manter texto, bordas, avisos e controles legíveis em todos os módulos.
- Validar celular/tablet/desktop; ações fixas não sobrepõem conteúdo ou teclado.

## 8. Critério da próxima revisão

O aceite do lançamento cobre as Telas 01–05, as variantes públicas e Live Mode, o formulário de checkout e os estados de acesso e falha que as acompanham. Usar frame aprovado, requisito SRS e teste de aceite. Os demais módulos conservam o mesmo padrão visual em sandbox e têm validação por lote próprio. [SRS](SRS.md)


### Refinamento solicitado por Erick · 28/11/2026

[Critérios e validação desta rodada](PD-2811-REFINAMENTO.md). O pedido atual substitui a sacola no topo/barra extensa por um único ícone inferior direito, iguala visitante e Live Mode em 16/8 px e reduz o topo da ficha. Cabeçalho comum: voltar, título central, menu. Login segue o PNG e o avatar abre diretamente o acesso; depois de autenticado fica inativo. Google/Apple permanecem indisponíveis por decisão de Erick. Em 28/11 ele confirmou que não há SMTP e pediu preparar a conexão para a próxima etapa: cadastro de cliente com campos pronto e ensaiado em fixture, sem ativação pública de envio. Agenda/Financeiro/Clientes permanecem restritos pelo recorte MVP; os quatro atalhos têm estados de disponibilidade explícitos. Sem nova migração ou alteração dos dados reais nesta rodada. Publicação e aceite são registrados separadamente no Daily Log.


### Decisão de Erick · ficha e compra · 28/11/2026

[Contrato vigente desta rodada](COMPRA-2811.md). Substitui a ficha compacta e a sacola em ícone da PR #32: foto 280 × 250 px com página rolável, quantidade no produto, sem favorito sobre a foto ou texto livre; tópicos 15 px com círculos, confirmação por etapas e sem Incluído/Estimado. Sacola compacta sem card de resumo, valor unitário abaixo do título; finalização inicia no topo e concentra itens, modalidade/endereço, data/hora, dados, pagamento e resumo/ação. O checkout MVP aceita pedidos para horários futuros sem prazo geral de 48 horas, ainda pendentes de confirmação; prazos específicos por produto aguardam definição. PWA instalada pode abrir sem barras; uma aba Safari não oferece controle integral das barras/gestos. SMTP/OAuth e demais lotes não foram ativados.


### Decisão de Erick · compra direta e vitrine inicial · 28/11/2026

[Contrato vigente](COMPRA-DIRETA-2811.md). Entrada raiz diretamente na vitrine, sem Welcome. Checkout sem pergunta de conta e sem ações de recibo: gravar e abrir WhatsApp na mesma aba, persistindo tentativa/referência e prevenindo duplicação. Voltar à vitrine após confirmação prepara uma compra nova. Ficha com cabeçalho normal, painel compacto e foto preservada; descrição 128 px, sem banner de edição. Sacola 196 px após adicionar, recolhida a 80 px após interação. Favoritos, perfil/aparência e instalação ficam ocultos no menu; os recursos futuros permanecem preservados. Cadastro público segue desativado. Esta decisão substitui os trechos correspondentes da PR #33, sem mudar a política de prazo ou o banco.


### 28/11/2026 · Referências, confirmação e busca

Decisão de Erick: card opcional de referências com fotos/miniaturas e detalhes de tema/cores/observações, resumo completo; check antes do retorno após confirmar; descrição uniforme de 104 px; mensagem WhatsApp por blocos. Busca cobre todo o catálogo independentemente da categoria, com campos de busca/login a 16 px no mobile e zoom manual preservado. [Contrato e critérios](REFERENCIAS-E-BUSCA-2811.md) substituem os trechos correspondentes da compra direta. Fotos privadas e checkout direto preservados; nenhuma migração/cadastro ativado.


### 28/11/2026 · Preço definido pelo tamanho

Erick confirmou que Tamanho define o preço absoluto e os outros grupos acrescentam valores. Mini 19,90; Pequeno 45; massa +2/recheio +3 = 50. Um grupo base obrigatório de escolha única, pré-seleção da primeira opção e preço da vitrine derivado. Cliente, editor e PostgreSQL seguem a mesma regra; pedidos históricos preservados. [Contrato e critérios](PRECOS-POR-TAMANHO-2811.md).


### 29/11/2026 · Vitrine, tópicos e sacola seletiva

Decisão de Erick: vitrine sem busca e sem scrollbar de categorias; tópicos com medidas 8/8/4/8 px e preços sem +. Seleção por configuração na sacola, subtotal/checkout somente dos marcados, linhas exibindo preço × quantidade e preservação dos não comprados. Frame compartilhado, rodapé fixo e data/hora contidos. Nakedcake corrigido para preço por tamanho, e primeiro grupo novo começa como base. [Contrato e critérios](VITRINE-E-SACOLA-2911.md).


### 03/12/2026 · Cabeçalho comum e fechamento

Decisão de Erick: todas as páginas usam TopHeader (PageHeader nas internas e AdminPage na gestão), com8px nas laterais/topo/base, linha48px e controles44px; total64px mais safe-area. Home/Login conservam variante de marca. A superfície administrativa desktop começa após o menu lateral; Login mede a superfície do diálogo. Sacola/checkout não limitam mais o cabeçalho pela largura dos cards. Rolagem normal e foco inicial da finalização preservados. [Contrato vigente, histórico consolidado, critérios e pendências](CABECALHO-E-FECHAMENTO-0312.md). Limpeza do repositório e novas features aguardam outro comando. Aceite da liderança separado do fechamento da execução.
