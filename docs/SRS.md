# Especificação de Requisitos de Software — ERS/SRS

**Atualização vigente ·03/12/2026:** [fechamento e precedência das decisões de28/29nov e03dez](CABECALHO-E-FECHAMENTO-0312.md). As decisões datadas mais recentes substituem os trechos históricos correspondentes abaixo.

**Presente Doce · revisão do MVP de 26/11/2026 · Europe/Lisbon.**  
**Direção e decisão:** Erick. **Validação operacional:** Gabriela.  
**Estado:** requisitos de lançamento documentados a partir do briefing oficial. O aceite do recorte exige evidência de implementação, testes e resolução das questões abertas.

[PRD](PRD.md) · [Design System](DESIGN_SYSTEM.md) · [Mapa e IDs históricos](MAPA-DE-TELAS.md) · [Roadmap](ROADMAP.md) · [Figma UI-App-Confeit](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=17-4341)

## 1. Escopo e rastreabilidade

O lançamento acontece pelo link Web App/PWA. O visitante entra, navega e encomenda sem conta. Em produção, a autenticação serve à equipa da loja e habilita o Live Mode para gestão básica da vitrine. A numeração de lançamento segue os frames do briefing. Os identificadores TEL/INT do mapa antigo continuam úteis para localizar a base e os testes.

| Superfície | Referência no mapa anterior | Figma observado em 26/11 |
| --- | --- | --- |
| Tela 01 · Entrada | TEL-01 | [Home de entrada](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=17-4643) |
| Tela 02 · Login da equipa | INT-02 e recuperação INT-03 | [Login](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2032-1826) |
| Tela 03 · Vitrine e Live Mode | TEL-02, TEL-03 e TEL-07. Edição direta associada a TEL-10, TEL-11 e TEL-12 quando necessária ao Live Mode | [Visitante](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2032-8199) · [Live Mode](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2068-1461) |
| Tela 04 · Detalhe e personalização | TEL-04 e INT-06 | [Detalhe público](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2082-1541) · [Detalhe Live Mode](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2085-2006) |
| Tela 05 · Sacola e formulário rápido | TEL-05, INT-07 e CTX-04 | [Sacola A](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2032-9663) · [Sacola B](https://www.figma.com/design/kwaIAoWW1V3sIdVNXqGlLl/UI-App-Confeit?node-id=2105-722). O formulário após Finalizar compra ainda precisa de vínculo específico. |

## 2. Entrada, autenticação e vitrine

| ID | Requisito funcional | Critério de aceite |
| --- | --- | --- |
| RF-MVP-01 | O link oficial abre o Web App e dá acesso à vitrine sem instalação. O ponto de entrada da equipa abre o login. A distribuição nativa fica para outra etapa. | No navegador móvel, abrir o link e chegar à vitrine sem conta ou instalação. Abrir separadamente a entrada da equipa. |
| RF-MVP-02 | Autenticar apenas a equipa da loja. Validar sessão, associação e papel na própria loja antes de conceder acesso de gestão. Exibir erro tratável para credencial inválida, limite de tentativas, sessão expirada e falta de autorização. Recuperação, quando disponível, atende à equipa. | Utilizador autorizado entra. Conta sem associação e visitante continuam sem acesso ao Live Mode mesmo com URL direta ou token de outra loja. O erro não revela se um endereço de e-mail está cadastrado. |
| RF-MVP-03 | Vitrine pública mostra produtos publicados. Busca e categorias filtram produtos com estados de carregamento, vazio, sem resultado e erro recuperável. | Buscar em uma categoria, limpar filtro, voltar ao agrupamento e abrir produto publicado. Produto em rascunho não aparece ao visitante. |
| RF-MVP-04 | Live Mode mantém contexto da vitrine e permite edição direta dos dados de apresentação e venda de produto/categoria por membro autorizado, incluindo foto, preço e grupos. Aplicar permissões e controle de versão no servidor. Prévia como cliente oculta edição e preserva a sessão. | Editar um produto, regressar ao mesmo contexto e conferir a prévia. Simular conflito de versão sem sobrescrever dados. Repetir a ação por acesso direto com conta sem permissão e confirmar o bloqueio. |

Cadastro público, login social de cliente e área do cliente ficam fora do lançamento. Conferir o bloqueio de cadastro público também no provedor de autenticação utilizado em produção. A autenticação da equipa continua separada do eventual login sem senha de compradores.

## 3. Produto e sacola

| ID | Requisito funcional | Critério de aceite |
| --- | --- | --- |
| RF-MVP-05 | A ficha mostra preço, grupos obrigatórios/opcionais, escolhas grátis/pagas, quantidade e observações. O servidor valida IDs, limites e preços da loja. O visitante pode encomendar produtos simples e configuráveis. | Tentar adicionar sem grupo obrigatório, corrigir, alterar quantidade e verificar o total recalculado com adicional. |
| RF-MVP-06 | Configurações diferentes do mesmo produto ficam em linhas distintas. O + inicia uma nova escolha. O lápis edita a linha indicada. Configurações idênticas podem somar quantidades. | Adicionar o mesmo bolo duas vezes com opções diferentes. Editar e remover uma linha sem afetar a outra. |
| RF-MVP-07 | A sacola exibe itens, quantidades, subtotal e condição de entrega. Finalizar compra abre o formulário único. A volta à sacola ou à ficha mantém os dados preenchidos durante a jornada. | Finalizar com itens válidos, voltar para editar um e regressar ao formulário. Para sacola vazia, mostrar retorno à vitrine e impedir avanço. |

## 4. Formulário e persistência no navegador

### 4.1 Campos

| Campo | Obrigatoriedade e validação | Comportamento na próxima visita |
| --- | --- | --- |
| Nome completo | Obrigatório. Validar preenchimento e comprimento no servidor. | Preencher do último registo bem-sucedido para revisão e edição. |
| WhatsApp | Obrigatório. Validar formato utilizável e normalizar para identificar o contacto dentro da loja. | Preencher do último registo bem-sucedido para revisão e edição. |
| Modalidade | Obrigatória. Mostrar entrega e recolha conforme disponibilidade configurada. | Reavaliar as modalidades da loja para o novo pedido. |
| Morada estruturada | Obrigatória para entrega. Manter campos separados para via, número, código postal e localidade conforme a configuração. Complemento pode ficar vazio. Recolha dispensa morada. | Preencher a última morada guardada da loja quando a entrega for selecionada. Um pedido de recolha não apaga a morada guardada. |
| Data e hora pretendidas | Obrigatórias. Validar data, horário, mínimo real de 48 h no fuso da loja e regras de bloqueio e capacidade. | Consultar disponibilidade e pedir nova escolha. |
| E-mail e data de nascimento | Opcionais. Validar formato e nascimento não futuro se fornecidos. Uso no CRM privado. | Inclusão destes campos no armazenamento local está em Q-002. |

### 4.2 Requisitos de armazenamento

| ID | Requisito funcional | Critério de aceite |
| --- | --- | --- |
| RF-MVP-08 | O cliente confirma a solicitação no formulário único. A interface mantém campos e escolhas em memória durante a jornada, inclusive quando a validação falha. Campos opcionais vazios permitem continuar. | Testar formulário incompleto, recolha sem morada, entrega com morada incompleta, data abaixo de 48 h e data/horário lotado. Corrigir mantendo os demais campos. |
| RF-MVP-09 | Gravar identificação e morada em localStorage somente após o backend confirmar o registo. Isolar dados pelo identificador estável da loja na mesma origem. Na próxima visita, pré-preencher apenas campos editáveis. O preenchimento não cria sessão, não autentica e não autoriza histórico. | Concluir uma solicitação, fechar/reabrir o navegador pelo mesmo link e verificar preenchimento. Outra loja e outro perfil de navegador iniciam vazios. Alterar os dados e confirmar que a próxima visita usa o valor mais recente. |
| RF-MVP-10 | O armazenamento local é auxiliar. Se estiver bloqueado, indisponível ou corrompido, a compra continua, com fallback para preenchimento manual. Não guardar token de Auth, identificador de pedido, sacola, modalidade, data ou hora no registo de preenchimento. | Simular erro de leitura/escrita de localStorage. A confirmação válida e o acesso à mensagem continuam. O pedido seguinte exige nova escolha de data e hora. |

## 5. CRM, registo do pedido e WhatsApp

| ID | Requisito funcional | Critério de aceite |
| --- | --- | --- |
| RF-MVP-11 | O backend resolve a loja a partir de contexto validado e recalcula itens, opções, capacidade e valores. Em uma transação, cria ou atualiza o cliente em customers e grava a solicitação em orders vinculada por store_id e customer_id, com os dados do pedido preservados em snapshot. Usar o contacto normalizado como correspondência dentro da mesma loja. Preservar notas internas, histórico associado e valores opcionais anteriores quando o cliente omitir esses campos. Casos de duplicidade antiga exigem tratamento explícito antes de aplicar unicidade. | O mesmo contacto faz dois pedidos distintos na mesma loja e ambos ficam vinculados ao mesmo cliente. Outra loja com o mesmo contacto mantém registo separado. Falha na validação ou na gravação não deixa um cliente ou pedido parcialmente gravado. Testar duas confirmações concorrentes e conservar o histórico associado. |
| RF-MVP-12 | Cada tentativa de envio tem chave de idempotência associada ao conteúdo. Clique duplo, timeout após gravação ou nova tentativa do mesmo envio recuperam a referência existente. Uma alteração de conteúdo segue nova tentativa conforme a regra. O servidor mantém a reserva aplicável na base e distingue solicitação registada de encomenda confirmada pela loja. | Enviar a mesma tentativa duas vezes e contar um pedido. Após simular resposta perdida, repetir e obter a referência original. A mensagem aberta não altera o estado para confirmado ou pago. |
| RF-MVP-13 | Após confirmação do backend, apresentar a referência e encaminhar para o WhatsApp da loja com a mensagem estruturada pelo servidor. Em caso de janela bloqueada ou falha externa, disponibilizar a mesma mensagem e o caminho para reabrir. A interface informa que o cliente deve enviar a mensagem e aguardar a loja. | Falha de API mantém formulário e não encaminha mensagem de pedido registado. Falha externa após o registo permite reabrir a mensagem sem gravar novamente. Verificar itens, quantidades, extras, data/hora, modalidade, morada quando aplicável, total ou taxa a combinar e referência do pedido. |
| RF-MVP-14 | O checkout alimenta o CRM reservado à loja. Nascimento e e-mail usados para enriquecimento não integram a mensagem de WhatsApp. O visitante recebe apenas a referência e os dados da sua solicitação. | Verificar isolamento por loja, dados opcionais omitidos da mensagem e inexistência de acesso público a lista de clientes ou histórico. |

## 6. Limites do sandbox e feature flags

| ID | Requisito funcional | Critério de aceite |
| --- | --- | --- |
| RF-MVP-15 | Os módulos avançados ficam desativados por padrão em produção. A configuração do frontend esconde menu, atalhos, telas e botões e protege rotas diretas. O backend aplica o mesmo recorte para ações, dados e operações. A UI não concede autorização. Configuração ausente ou inválida mantém módulos avançados bloqueados. | Verificar menu e navegação em produção candidata. Tentar URL/hash direto e chamadas REST/RPC e API com sessão válida, inválida e de outra loja. O bloqueio ocorre antes de expor dados ou gravar. |
| RF-MVP-16 | Preservar em sandbox o código de precificação, ingredientes/sub-receitas, encomendas/orçamentos, agenda/produção avançada, financeiro, gestão de clientes, área do cliente, automações de IA, assinaturas SaaS e demais módulos fora do recorte. Dependências internas de disponibilidade e CRM ficam acessíveis apenas pelas ações autorizadas do checkout. | Em produção candidata, a capacidade é validada e o checkout grava os próprios dados. As interfaces e ações administrativas dos módulos estão bloqueadas. Em sandbox, o módulo autorizado abre com dados isolados do ambiente de teste. |
| RF-MVP-17 | Manter os mesmos tokens, Lato, Great Vibes, ícones, componentes de formulário, bottom sheets e espaçamentos do Figma aprovado nas telas ativas e nas futuras em sandbox. Componentes compartilhados respeitam foco, teclado, área segura, mensagens de falha e estados de gravação. | Revisar os frames correspondentes em mobile e verificar o reflow nas larguras suportadas. Testar acesso por teclado, bottom sheet e retornos sem perda de campos. |

## 7. Fase 2 · Meus Pedidos em sandbox

| ID | Requisito futuro | Critério de aceite futuro |
| --- | --- | --- |
| RF-FUT-01 | Preparar pontos de entrada no checkout e no menu para acesso sem senha por Magic Link ou OTP via e-mail ou WhatsApp. Manter entradas e emissão de códigos desligadas em produção no lançamento. | O MVP não apresenta acesso de comprador, cadastro ou envio de código. Em sandbox, o método escolhido exige verificação de posse do contacto antes de criar sessão. |
| RF-FUT-02 | Após verificação, vincular a identidade ao cliente da própria loja e autorizar leitura do histórico das encomendas anteriores ligadas ao contacto. Tratar contactos antigos, repetidos, alterados ou partilhados conforme regra aprovada antes do lançamento da fase 2. | Com a identidade verificada, mostrar as encomendas anteriores elegíveis. Testar acesso negado a dados de outro cliente ou loja. |

## 8. Questões abertas para revisão

| ID | Questão | Efeito na implementação |
| --- | --- | --- |
| Q-001 | Qual variante da Tela 05 consolida a sacola? Qual frame fixa o formulário único e seus estados? | Associar os frames finais de sacola, formulário, erro e conclusão antes do aceite visual. |
| Q-002 | E-mail e nascimento devem também ser pré-preenchidos neste dispositivo? Qual a política de prazo e opção de limpar os dados? | Nome, WhatsApp e morada já têm persistência definida. Delimitar os campos opcionais e a retenção antes de incluí-los no armazenamento local. |
| Q-003 | A Tela 05 desenha seleção por item e código de desconto. A compra parcial e o cupom fazem parte de um lote posterior? | A exigência atual cobre os itens válidos da sacola. Requer decisão antes de habilitar seleção parcial ou cupom. Corrigir o valor de exemplo divergente no frame com base no cálculo canónico. |
| Q-004 | Confirmar rótulo de entrada da equipa na Tela 01 e composição final da Tela 02. | O briefing limita login à equipa. A referência desenha criação de conta e botões Google/Apple. Retirar essas ações da variante de produção. |
| Q-005 | Definir método inicial de acesso sem senha, verificação de contactos legados e política de vinculação/recuperação. | Afeta apenas Meus Pedidos e a liberação da fase 2. |
| Q-006 | Confirmar se a preferência de pagamento da base aparece no novo formulário rápido. | O briefing define os campos obrigatórios e opcionais acima. Nenhuma cobrança de encomenda por gateway integra o MVP. |

## 9. Base conferida e condições de publicação

- Na base local, o checkout guarda o rascunho em estado React. O fluxo já valida e chama o servidor antes de encaminhar para o WhatsApp, com chave de idempotência e fallback de mensagem. O novo preenchimento por localStorage é requisito de implementação. [CartScreen](../src/pages/CartScreen.tsx) · [App](../src/App.tsx)
- O procedimento de checkout já grava cliente e pedido na mesma transação. A migração conferida insere um cliente para cada nova tentativa válida. O reaproveitamento concorrente do contacto dentro de cada loja é uma lacuna de implementação. [Migração 20261121173213](../supabase/migrations/20261121173213_checkout_customer_birth_date.sql)
- Rotas e módulos avançados constam no app local. A política de bloqueio integral por flag precisa ser implementada e testada em frontend, backend e caminhos diretos de dados. [App](../src/App.tsx) · [Edge Function](../supabase/functions/store-api/handler.ts)

Para liberar o MVP, ligar cada requisito ativo a uma evidência em ambiente isolado, confirmar as decisões que afetam a tela e obter o aceite de Erick/Gabriela. Reaproveitar o modelo por tela no anexo para casos adicionais e para módulos futuros.

## Anexo A · Modelo para detalhar uma tela

### TEL-XX — Nome da tela

**Objetivo do usuário:** a preencher.  
**Quem acessa:** visitante, operadora ou outro papel explicitamente definido.  
**Como chega:** tela anterior, menu, link direto ou evento externo.  
**Frame aprovado:** URL com node-id e versão; temas/larguras.  
**Pré-condições:** sessão, recurso existente, permissões, dados necessários.  
**Dados exibidos e origem:** nomes, preços, totais, indicadores, foto e estados.

#### 4.1 Elementos e ações

| ID           | Elemento/posição | Gatilho            | Disponível quando | Resultado e destino | Dado alterado/gravado | Cancelar/voltar | Erro/feedback | Critério de teste |
| ------------ | ---------------- | ------------------ | ----------------- | ------------------- | --------------------- | --------------- | ------------- | ----------------- |
| RF-TEL-XX-01 | Botão ou card    | Clique/toque/tecla | A definir         | A definir           | A definir             | A definir       | A definir     | A definir         |

Detalhar separadamente clicar na foto, no título, no +, no lápis e na lixeira. Definir se o card inteiro é clicável e como evitar ações acidentais entre elementos próximos.

#### 4.2 Campos e validações

| Campo       | Tipo/formato          | Obrigatório/condição | Valor inicial | Limites e validação | Momento da validação   | Mensagem de erro | Persistência |
| ----------- | --------------------- | -------------------- | ------------- | ------------------- | ---------------------- | ---------------- | ------------ |
| A preencher | Texto/data/moeda/etc. | A definir            | A definir     | A definir           | Digitar/sair/confirmar | A definir        | A definir    |

Moeda: indicar locale, símbolo, casas decimais e arredondamento. Data/hora: indicar fuso e antecedência. Imagem: indicar seleção, cancelamento, prévia, validação, envio e falha. Não armazenar senhas no documento.

#### 4.3 Estados e transições

| Estado atual | Evento      | Condição    | Próximo estado | Interface/ação visível | Dados preservados |
| ------------ | ----------- | ----------- | -------------- | ---------------------- | ----------------- |
| Inicial      | A preencher | A preencher | A preencher    | A preencher            | A preencher       |

Conferir: inicial, carregando, vazio, sem resultado, preenchido, inválido, gravando, concluído, erro, offline quando aplicável, sem permissão, sessão expirada e alteração concorrente. Indicar estado do botão e possibilidade de repetir.

#### 4.4 Navegação e persistência

- Destino de voltar e de cancelar; posição de rolagem/foco ao retornar.
- Fechar menu/diálogo por botão, toque fora e Esc; comportamento durante gravação.
- Dados preservados ao editar outro item, sair do módulo, voltar pelo navegador, recarregar, fechar a aba e reabrir.
- Prazo/local do rascunho e quando limpar; tratamento de dados pessoais.
- Link direto válido/inválido e comportamento de recurso excluído/oculto.

#### 4.5 Permissão e efeitos

Quem pode ler, criar, alterar ou apagar. Recurso de qual loja/conta. Confirmação necessária e possibilidade de desfazer. Efeito em estoque, capacidade, financeiro e histórico, se houver. A regra deve ser protegida no backend, além da apresentação.

#### 4.6 Aceite observável

**Dado** um contexto e dados fictícios definidos,  
**Quando** o usuário executa a ação,  
**Então** a tela e os dados devem apresentar o resultado especificado,  
**E** devem permanecer preservados os itens não envolvidos.

Incluir pelo menos: caso normal, validação inválida, cancelamento, erro/repetição e permissão. Citar ID do teste quando implementado.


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
