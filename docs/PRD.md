# PRD — Presente Doce e evolução da plataforma

**Atualização vigente ·03/12/2026:** [fechamento e precedência das decisões de28/29nov e03dez](CABECALHO-E-FECHAMENTO-0312.md). As decisões datadas mais recentes substituem os trechos históricos correspondentes abaixo.

**Versão 2.1 · 26/11/2026 · Europe/Lisbon**  
**Direção do produto:** Erick. **Operação e validação:** Gabriela. **Execução técnica:** agente do app.  
**Estado:** recorte de lançamento definido por Erick em 26/11/2026. A publicação da base anterior é evidência histórica. A implementação e o aceite do recorte MVP têm verificação própria.

[Índice dos documentos](README.md) · [Mapa de telas](MAPA-DE-TELAS.md) · [ERS/SRS do MVP](SRS.md) · [Design System](DESIGN_SYSTEM.md) · [Roadmap](ROADMAP.md)

## 1. O que é o produto

A Presente Doce é uma confeitaria artesanal em Portugal. O app apresenta produtos, permite personalizar uma encomenda, recolhe os dados necessários e encaminha o atendimento para o WhatsApp. A equipa gere a vitrine na mesma aplicação, com edição contextual na visão autenticada. As ferramentas internas avançadas integram a evolução da plataforma.

Para o cliente, a descrição é **loja online de confeitaria artesanal por encomenda**. Tecnicamente, a versão atual é um **web app de comércio direto de uma loja, com checkout assistido por WhatsApp**, instalável como PWA nos navegadores compatíveis. Cada loja é uma vendedora; não há um marketplace reunindo vendedores na mesma sacola.

A evolução pretendida é um **Micro-SaaS vertical B2B**, com assinatura para outros pequenos negócios de alimentação. A Presente Doce é a loja piloto. A infraestrutura já tem contexto por loja e controles de isolamento; isso ainda não representa lançamento comercial, cobrança ativa ou operação validada para terceiros.

O lançamento passa exclusivamente pelo link do Web App/PWA. A instalação pelo navegador é opcional onde estiver disponível. React/Vite permanece como base. A distribuição Android/iOS via Capacitor fica para uma etapa futura.

## 2. Por que existe

Gabriela concentra atendimento, catálogo, precificação e operação. Erick atua em tecnologia e soluções. O produto deve reduzir tarefas repetitivas e a dependência da presença de Erick, dar autonomia à operadora pelo celular e ajudar a manter constância nas encomendas.

O posicionamento da confeitaria combina apresentação refinada, ingredientes de qualidade e atendimento acessível a clientes pequenos e médios. Encomendas para empresas são uma oportunidade comercial, não uma obrigação de destacar essa mensagem na home.

Resultados a medir após estabelecer a linha de base: tempo para cadastrar produto e preparar orçamento; erros de personalização/preenchimento; pedidos confirmados; sinais pendentes; tempo dedicado à gestão. Não atribuir aumento de vendas ou redução de trabalho a funcionalidades sem medição.

## 3. Etapa atual e fontes de verdade

| Artefato                 | Responsabilidade                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| Este PRD                 | Propósito, público, escopo, módulos, regras e critérios de produto                                |
| Figma aprovado por Erick | Aparência, composição, componentes e estados visuais, com versão e links por frame                |
| ERS/SRS aprovada         | Comportamento de cada interação, validações, permissões, persistência, erros e critérios de teste |
| Código e migrações       | Implementação existente; base para levantamento, não aprovação automática de UX                   |
| Daily Log da empresa     | Execução, versão, evidência, pendências e parecer por ID                                          |
| Relatórios datados       | Evidência da entrega em questão; não requisitos automaticamente vigentes                          |

Os novos frames aprovados no arquivo UI-App-Confeit são a referência oficial de interface e substituem as orientações visuais anteriores onde houver divergência. A [ERS/SRS](SRS.md) descreve a execução do MVP e as decisões que ainda precisam de confirmação. A presença de um controle no desenho não define sua ativação. O [Design System](DESIGN_SYSTEM.md) vincula os frames observados e registra as diferenças de escopo. [Figma UI-App-Confeit](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=17-4341)

A última base funcional conferida é [main e79ff700](https://github.com/Erick-Douglas/App-PresenteDoce/commit/e79ff700e168527f28f9b5534e9de91e42e2ad3a), [PR #27](https://github.com/Erick-Douglas/App-PresenteDoce/pull/27). Ela foi publicada e ensaiada; Erick informou que ainda há pontos a resolver. **Publicado, testado, aprovado visualmente e aceito operacionalmente são estados diferentes.**

## 4. Pessoas, acesso e limites

| Perfil                 | Necessidade e acesso                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| Visitante/comprador    | Navegar, pesquisar, escolher opções, usar a sacola e finalizar a encomenda sem conta                          |
| Operadora da loja      | Mesma vitrine em Live Mode, com edição autorizada do catálogo da loja                                        |
| Dono da loja           | Gestão básica da vitrine da própria loja, com associação e papel verificados                                 |
| Cliente com conta      | Futuro módulo Meus Pedidos, em sandbox nesta etapa                                                          |
| Operador da plataforma | Papel futuro de suporte/comercial, a especificar e proteger; não disponível por inferência de metadados       |

Login usa Supabase Auth. A autorização depende da associação em store_members, do contexto da loja e dos direitos verificados no servidor/banco. Avatar, nome e outros metadados editáveis de perfil servem à apresentação. Pré-visualizar como cliente oculta controles sem alterar a autorização real.

## 5. Decisões operacionais vigentes

| ID de referência         | Regra                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PD-OPT / encomenda       | Somente produtos por encomenda, com antecedência mínima de 48 horas reais. Data e hora são escolhidas no checkout, no fuso da loja                     |
| PD-OPT / standby         | Pronta entrega/estoque por disponibilidade permanece preservada e desativada na jornada atual                                                          |
| PD-OPT / grupos          | Tópicos são grupos de escolha com título, opções, mínimo/máximo, obrigatoriedade e acréscimo zero ou positivo; não são uma faixa de etiquetas públicas |
| PD-CART / linhas         | O mesmo produto com escolhas/observações diferentes gera linhas independentes; configurações iguais somam quantidade                                   |
| PD-CART / novo ou editar | + inicia outra personalização; lápis do carrinho edita a linha exata. A ficha retomada oferece adicionar outro com novas escolhas                      |
| PD-CART / atendimento    | Assistente flutuante retirada. O contacto da loja é usado no encaminhamento do checkout para WhatsApp                                                 |
| PD-DARK / apresentação   | Claro/Escuro/Sistema na base. Para composição e hierarquia, aplicar o frame aprovado correspondente e o Design System vigente                          |
| PD-GAB-01 / categorias   | Todos no início e selecionado inicialmente. Categoria individual mostra produtos; Todos agrupa pelos títulos                                           |
| Checkout                 | Recolha ou entrega, conforme configuração. Taxa de entrega desconhecida é a combinar; não presumir gratuidade                                          |
| Pagamentos               | MB WAY, Wise e dinheiro são preferências de atendimento. Não há cobrança de encomenda por gateway nesta etapa                                          |
| Comercial                | Stripe para Portugal/Europa fica para depois: conta, valores, checkout, portal e webhooks ainda pendentes                                              |
| Automação                | Não existe provedor de WhatsApp Business API/n8n conectado. Abrir conversa não comprova envio nem confirmação do pedido                                |

As definições anteriores de operação híbrida ativa, assistente flutuante, barra artificial no topo e tópicos como etiquetas foram substituídas. Permanecem no histórico e não devem orientar o novo desenho.

### 5.1 Escopo de lançamento e sandbox

| Superfície | Produção no lançamento |
| --- | --- |
| Telas 01 e 02 | Entrada com caminho público para a vitrine e autenticação reservada a membros autorizados da equipa. |
| Tela 03 | Vitrine pública com catálogo, busca e categorias. Live Mode com edição direta de produtos e categorias pela administração autenticada. |
| Tela 04 | Detalhe e personalização, com grupos de escolha, quantidade e observações. |
| Tela 05 e checkout | Sacola, formulário rápido, captura de cliente no CRM e registo da solicitação antes do encaminhamento ao WhatsApp. |

As demais superfícies ficam fora da navegação ativa de produção. Manter em sandbox os módulos de precificação completa, ingredientes/sub-receitas, gestão de encomendas/orçamentos, agenda/produção avançada, financeiro detalhado, gestão de clientes, área autenticada de clientes, automações de IA e assinaturas SaaS. O mesmo recorte vale para atalhos, links diretos e ações no servidor. A agenda pode fornecer bloqueios e capacidade ao checkout sem expor seu módulo de gestão. O CRM recebe os dados sem abrir a tela de clientes ao visitante. As flags de produção devem operar com os módulos avançados desativados por padrão. [Requisitos de acesso e isolamento](SRS.md#6-limites-do-sandbox-e-feature-flags)

## 6. Jornada do comprador

### 6.1 Descobrir e escolher

A home apresenta marca, saudação, pesquisa e categorias com rolagem. A categoria Todos lista grupos de produtos por categoria. Busca e categorias devem funcionar em conjunto sem ocultar o caminho de retorno. Catálogo sem produtos, pesquisa sem resultado e falha de leitura exigem estados distintos.

Cada card apresenta foto, nome, descrição curta, preço ou preço inicial e +. O produto com opções abre a ficha; o simples pode entrar diretamente na sacola. Fotografias ficam livres de controles promocionais redundantes. Edição aparece apenas para a gestão autorizada. A ordem editorial das categorias pode priorizar vendas, margem e novidades; não há classificação automática comprovada por análise comercial.

### 6.2 Personalizar

A ficha contém foto, título, descrição, preço, grupos, observações, quantidade e ação de adicionar/atualizar. Entrega e recolha pertencem ao checkout. Categorias fornecem grupos padrão e cada produto pode herdar ou ter definição própria. A escolha precisa respeitar limites e IDs válidos.

Na base atual, o + da vitrine inicia outra configuração; clicar no título/imagem pode retomar a última configuração do produto. Adicionar outro com novas escolhas preserva a linha anterior e limpa o formulário. A SRS final deve confirmar essa distinção, inclusive como tratar várias linhas do mesmo produto.

O preço resulta da base/opção e dos adicionais, multiplicado pela quantidade. O servidor recalcula o valor canônico e conserva as escolhas no snapshot. Não confiar no total calculado pelo navegador.

### 6.3 Guardar e revisar

Favoritos existem na base e ficam fora da jornada ativa de lançamento. A sacola pode ser aberta da vitrine ou da ficha conforme o desenho aprovado.

A sacola fixa permite continuar a navegar e abrir o checkout. Cada linha distingue suas escolhas, quantidade e preço. Editar uma linha não altera outra. A volta da ficha conserva preenchimento e contexto da compra. Escolhas idênticas podem reunir quantidade; a regra deve ficar explícita na SRS.

### 6.4 Checkout e atendimento

Ao finalizar a compra, apresentar um formulário único. Nome completo, WhatsApp, modalidade e data/hora pretendidas são obrigatórios. Em entrega, exigir morada estruturada. E-mail e data de nascimento são opcionais para enriquecimento do CRM. Esses campos opcionais podem ficar vazios e a data de nascimento permanece no CRM privado.

Validar data/hora com 48 horas reais, bloqueios e capacidade. Preservar o rascunho ao editar itens ou em caso de erro. Após o registo bem-sucedido, guardar os dados de identificação e morada em `localStorage`, separados por loja, para preenchimento automático em visitas futuras no mesmo navegador. O preenchimento vem pré-editável e a pessoa revê os dados antes de submeter. A SRS distingue essa persistência da sacola, da modalidade e da data/hora.

O backend valida a encomenda, cria ou atualiza o cliente no CRM da loja e regista a solicitação vinculada em `orders` antes do encaminhamento. Uma nova tentativa do mesmo envio deve recuperar a mesma solicitação sem duplicá-la. Mantém-se a reserva temporária da base quando aplicável. A abertura do WhatsApp apenas prepara a mensagem. Se o encaminhamento falhar, a interface apresenta a referência e a opção de reabrir a mesma mensagem, com os dados preservados. Copiar uma mensagem, quando oferecido, não é uma confirmação de compra.

## 7. Gestão e módulos

A edição contextual é o perímetro de gestão do MVP. A equipa autorizada pode manter produtos, categorias e suas opções a partir da vitrine. O quadro abaixo preserva o inventário funcional para projetos em sandbox e retomadas futuras. O Design System comum vale para a jornada ativa e para esses módulos. [Mapa de telas](MAPA-DE-TELAS.md)

| Módulo                    | Comportamento e dados essenciais                                                            | Critério de produto                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Vitrine em gestão         | Editar produto/categoria; criar; alternar prévia                                            | Contexto preservado; controles internos não aparecem ao visitante                                                  |
| Catálogo                  | Produtos por categoria, publicados/rascunhos, pesquisa, ordenação e transferência           | Renomear/ordenar mantém relações; exclusão de categoria com itens exige destino válido                             |
| Produto                   | Foto, nome, descrição, categoria, preço, estado, opções próprias/herdadas, vínculo de ficha | Erro não perde dados; cancelar seletor de imagem não fecha editor; versão evita sobrescrita concorrente            |
| Categoria                 | Nome/capa, grupos de opções e ordem de produtos/categorias                                  | IDs estáveis; opções gratuitas/pagas; impactos da alteração visíveis; pedidos antigos preservados                  |
| Precificação              | Rascunho, ficha guardada, produto/opção, rendimento, custos, simulação e publicação         | Guardar ficha e aplicar preço são separados; publicação exige confirmação; limpar rascunho preserva ficha anterior |
| Ingredientes/sub-receitas | Unidade, embalagem, preço, quantidades e dependências                                       | Unidades compatíveis, recálculo canônico e bloqueio de ciclos                                                      |
| Encomendas/orçamentos     | Criar, consultar itens e cliente, data/hora, valores, status e taxa combinada               | Orçamento não reserva até confirmação; transições válidas; não confundir pagamento com status de produção          |
| Agenda e produção         | Calendário, bloqueios, capacidade especial, produção consolidada e compras                  | Pedido confirmado participa conforme regra; ficha/custo ausente aparece como pendência                             |
| Financeiro                | Sinal, saldo, recebimento, devolução, despesa, histórico                                    | Sem dupla contagem; edição/exclusão corrigem/anulam com auditoria; somente encomendas elegíveis                    |
| Clientes                  | Histórico, contactos, morada, nascimento opcional, notas, arquivo/união                     | Acesso da própria loja; contacto público novo não sobrescreve notas privadas existentes                            |
| Visão geral               | Encomendas, entregas e sinais pendentes; acesso aos módulos                                 | Indicadores definidos, origem e período claros; sem inventar dados ou gráficos                                     |
| Textos da loja            | Saudação, descrição, nome de apresentação e Sobre nós                                       | Mudança refletida na vitrine e protegida por versão                                                                |
| Configurações             | Marca, moeda, fuso, contactos, capacidade, prazo, sinal, entrega, massas/recheios e galeria | Validação, contraste e permissão; preservar pedidos antigos                                                        |
| Perfil/aparência          | Nome/foto da própria conta; claro/escuro/sistema                                            | Foto validada e limpeza proporcional; nenhuma promoção de papel                                                    |
| Pronta entrega            | Estoque, ajustes e opções de disponibilidade já modelados                                   | Standby nesta etapa; não oferecer compra dessa modalidade                                                          |

Os controles atuais não cobrem toda configuração imaginável do produto. O objetivo de autonomia pelo painel precisa ser convertido em campos/regras explícitos na SRS, sem prometer edição arbitrária do código.

## 8. Precificação e dados da planilha

Preservar o fluxo PD-GAB-06 / PD-REV-08. Custo de linha = preço da embalagem ÷ quantidade da embalagem × quantidade usada; custo unitário = custo total ÷ rendimento. Markup e margem têm bases diferentes. Rendimentos, unidades e custos incompletos devem impedir uma gravação apresentada como válida.

Fichas podem vincular produto e variante, ingredientes e sub-receitas. Atualizar custo não altera silenciosamente preço aprovado nem histórico da encomenda. Importação da planilha e comparação privada ao cêntimo com Gabriela continuam pendentes; os arquivos e dados originais devem ser preservados. A descrição de cálculos não comprova migração de dados comerciais. [Detalhes](PRECIFICACAO.md).

## 9. Arquitetura e limites de segurança

| Camada      | Base existente                                                                   |
| ----------- | -------------------------------------------------------------------------------- |
| Interface   | React 19 + TypeScript + Vite 6 + Tailwind; componentes e tokens comuns           |
| Publicação  | GitHub → Vercel no projeto existente; domínio oficial da Presente Doce           |
| Gateway web | /api/store na Vercel: tamanho/prazo/origem e encaminhamento controlado de JWT/IP |
| Backend     | Supabase Edge Function store-api; schemas Zod, identidade e escopo verificados   |
| Dados       | PostgreSQL com stores/store_members/store_id, RLS e operações transacionais      |
| Fotos       | Storage com pastas por loja e bucket de avatar por conta; validação e limite     |
| Mobilidade  | PWA e bases Capacitor sincronizadas; publicação nativa ainda não executada       |

Preço, extras, reserva/capacidade, idempotência e financeiro são garantidos no backend/banco. A visibilidade no frontend não concede acesso. Snapshots preservam dados do pedido. service_role e segredos permanecem no runtime gerenciado; só URL/chave publicável podem ir ao cliente.

O plano gratuito foi mantido. CAPTCHA e política nativa de Auth não estão comprovadamente ativos; a aplicação administrativa da configuração preparada continua pendente. A proteção nativa contra senhas vazadas depende de plano pago. Onboarding comercial fechado no app/banco não comprova que signup nativo do Auth esteja desativado. [Estado dos controles](SEGURANCA.md). Não preencher esses estados como resolvidos por ter criado um desenho no Figma.

## 10. Qualidade, interface e acessibilidade

O produto deve funcionar no celular, tablet e desktop. Validar 320, 390, 768, 1024, 1440 e 1920 px sem overflow, sobreposição da ação por barra fixa ou perda de formulário. Usar contraste adequado, foco visível, labels e tamanho de toque confortável. Movimento reduzido deve ser respeitado.

A identidade parte do manual da marca: bordô, dourado, creme como apoio; Lato para leitura e Great Vibes em assinatura/saudação. Superfícies claras neutras e modo escuro sem inverter fotos. Tokens de cor, fonte, escala, borda, sombra e espaçamento são centrais. [Design System](DESIGN_SYSTEM.md).

O Figma aprovado define a composição de títulos, cards, cabeçalhos, formulários, bottom sheets, ações e espaçamento. A validação cobre estados vazio, carregando, erro, preenchido, gravando, sucesso, permissão insuficiente, sessão expirada e conflito de edição nas superfícies em que se aplicam.

A meta transparente e a retirada da camada própria do topo eliminam a pintura do app; hora/Wi-Fi e instalação seguem capacidades do sistema/navegador. Pagamentos, notificações, envio de mensagens e segurança não surgem do protótipo visual.

<a id="plataforma-por-assinatura-para-outros-negócios"></a>

## 11. Evolução comercial e itens futuros

| Frente                 | Preparado ou desejado                                     | Dependência antes de ativar                                                                            |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Multi-loja             | Contexto /lojas/slug, marca, membros e RLS                | Revisão de isolamento, operação de terceiros, suporte/exportação e recuperação                         |
| Assinatura SaaS        | Direitos de plano modelados; Stripe escolhida para Europa | Conta, preços e regras por Erick; checkout/portal/webhooks testados, sem ativar por retorno de browser |
| Meus Pedidos           | Sandbox. Acesso sem senha por Magic Link/OTP e histórico próprio | Verificar posse do contacto, vincular ao cliente da loja e confirmar provedores, segurança e regras de recuperação |
| Pronta entrega         | Código/modelo preservados                                 | Regra operacional, estoque e reserva próprios, nova autorização                                        |
| Pagamento da encomenda | Evolução desejada                                         | Escolha e contrato próprios; independente da mensalidade SaaS                                          |
| WhatsApp/IA            | Contratos de ações limitadas por loja                     | Provedor/canal oficial, identidade, reenvio seguro, custos e autorização                               |
| Android/iOS            | Projeto Capacitor                                         | Assinatura, aparelho, permissões, testes e publicação nas lojas                                        |

Não priorizar essas ativações antes da definição/validação da operação piloto. Sushi, tapiocaria e outras lojas podem ser próximos segmentos; necessidades e taxonomia exigem validação, não somente trocar o logótipo.

## 12. Próxima sequência e aceite

1. Conferir os frames aprovados e as questões de interface da ERS/SRS com Erick. Vincular a etapa de formulário e os estados de checkout a frames identificados.
2. Implementar em sandbox os limites de produção, os ajustes de fluxo e a captura transacional de CRM/pedido. Preservar os dados históricos.
3. Validar a jornada PWA ponta a ponta, a repetição sem duplicação, a persistência por loja e o bloqueio dos módulos avançados, inclusive por URL e API diretas.
4. Registrar evidência técnica e o aceite de Erick/Gabriela antes de autorizar publicação. Manter um caminho de reversão para a versão anterior.

Critério de pronto da próxima entrega: cada requisito ligado a um frame e a um teste de aceite, escopo implementado no repositório, fluxo real verificado, pendências registradas e aceite de Erick/Gabriela separado dos testes. A clareza reduz interpretações; a validação continua necessária.

## 13. Evidência, pendências e histórico

A base e79ff700 registrou 68 testes Node/SQL e jornadas em claro/escuro, checkout em seis larguras, tipagem/build e sincronização Capacitor. Gravações dos ensaios usaram PostgreSQL isolado; Auth/transporte do provedor são simulados nesses cenários. O smoke público real não fez gravações. Essa evidência descreve a base testada, não aprovação do novo desenho ou ausência de todos os defeitos. [Evidência de carrinho](validation/2026-11-21-cart-checkout.json) · [Testes](TESTES.md).

Pendências do MVP: compatibilizar os controles observados no Figma com o escopo, aplicar as flags em todas as entradas, implementar a persistência local de identificação/morada e garantir atualização do CRM por contacto da loja. A comparação de precificação com a planilha, a distribuição nativa e as integrações comerciais ficam no roadmap futuro. [Roadmap e responsáveis](ROADMAP.md)

O PRD 2.0 consolida as decisões que estavam distribuídas em adendos das versões 0.x/1.x. Preserva a direção do PRD fornecido por Erick e os IDs PD-GAB, PD-ADM, PD-SAS, PD-REV, PD-OPT, PD-DARK e PD-CART. O histórico anterior está no [GitHub antes da consolidação](https://github.com/Erick-Douglas/App-PresenteDoce/blob/e79ff700e168527f28f9b5534e9de91e42e2ad3a/docs/PRD.md). Relatórios datados continuam acessíveis pelo índice.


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
