# SRS · Comportamento do piloto

**Vigente em03/12/2026.** Requisitos da jornada atual; substitui contratos de rodadas anteriores nas mesmas matérias. Estados futuros não são permissões ativas.

[PRD](PRD.md) · [Arquitetura](ARCHITECTURE.md) · [Design System](DESIGN_SYSTEM.md) · [Changelog](../CHANGELOG.md)

## Navegação e papéis

| ID | Ação/estado | Resultado esperado |
| --- | --- | --- |
| NAV-01 | Abrir / ou link público da loja | Vitrine; sem etapa Welcome. Favoritos não têm acesso ativo. |
| NAV-02 | Tocar avatar visitante | Login diretamente; sem página intermediária de perfil/aparência. Após autenticar, avatar fica inativo neste recorte. |
| NAV-03 | Abrir menu | Um menu por contexto, à direita; acesso a contatos e páginas permitidas. Instalação/perfil/favoritos ocultos. |
| NAV-04 | Abrir página interna | TopHeader compartilhado, com retorno e título central; menu quando o contexto fornece essa ação. Fluxo normal de scroll. |
| NAV-05 | Login de membro da loja | Ativar Live Mode e navegação de gestão conforme papel/associação; visitante continua com a vitrine pública. |
| NAV-06 | Pré-visualizar como cliente | Ocultar edição; não deslogar nem ampliar permissão. |
| NAV-07 | Rota/módulo fora do recorte | Recusar/retornar à vitrine sem expor conteúdo; backend também verifica sandbox e permissão. |

## Vitrine, produto e escolhas

| ID | Entrada | Comportamento |
| --- | --- | --- |
| CAT-01 | Abrir vitrine | Todos no início; categorias com scroll lateral sem scrollbar visível. Sem input/estado invisível de busca. |
| CAT-02 | Selecionar categoria | Mostrar produtos da categoria sem repetir seu título. Em Todos, agrupar com títulos. Ordem vem do catálogo. |
| CAT-03 | Card de produto | Foto, título, descrição curta, preço e + padronizado no topo esquerdo. Sem likes sobre foto, A partir de ou tags de pronta entrega. |
| CAT-04 | + em produto simples | Adicionar e dar feedback local no controle/sacola; sem exigir personalização inexistente. |
| CAT-05 | + ou abrir produto com opções | Abrir detalhe com descrição, quantidade no card superior e grupos. Não pedir data/morada no detalhe. Foto centralizada com cantos de 18px, até 304 × 284px, avançando 24px sobre a base do cabeçalho, com recorte proporcional e sem desfoque. Voltar/Menu acima da foto e operacionais. Descrição cresce com o texto e preserva quebras, sem corte. |
| OPT-01 | Entrar nos grupos | Mostrar título e opções em cards por etapas; Avançar respeita mínimos/máximos e obrigatoriedade. |
| OPT-02 | Grupo base | Exatamente um grupo obrigatório, uma escolha; primeira opção pré-selecionada. Selecionar tamanho substitui o preço-base e não o soma outra vez. |
| OPT-03 | Grupo extra | Somar escolhas com valor, aceitar zero, impedir seleção além do máximo e avançar somente se válido. Sem prefixo +, Incluído ou Estimado nos valores. |
| OPT-04 | Criar grupo novo na gestão | Primeiro grupo começa como base, seguintes como extras. Modo explícito pode ser ajustado com validação; grupos legados sem modo continuam extras. |
| OPT-05 | Resumo final da personalização | Mostrar escolhas, quantidade, referências e total; permitir revisar. Confirmar mostra check por900ms antes de retornar ao ponto de origem. Bloquear duplo clique. |
| OPT-06 | Nova configuração do mesmo SKU | Permitir outra linha independente, sem sobrescrever a personalização anterior. Lápis da sacola edita só a linha escolhida. |
| REF-01 | Produto com referências habilitadas | Card opcional com detalhes de tema/cores e até duas fotos; cancelar seletor mantém página e estado. |
| REF-02 | Anexar/rejeitar/remover foto | Validar tipo/tamanho, mostrar miniatura local e alinhar arquivo a enviar. Não perder formulário quando houver falha. |
| REF-03 | Resumos e pedido | Mostrar detalhes/miniaturas na jornada; arquivos originais privados. Payload envia referências validadas, não URLs públicas com credenciais. |

Preço de referência para ensaio: tamanho19,90 ou45, extras2+3 =>50 por unidade e100 para duas. Nakedcake tem tamanhos19,90/40/60, sem somar o preço inicial ao preço completo do tamanho. Dados de produção continuam sendo a autoridade; não usar estes exemplos para reescrever preços comerciais.

## Sacola e finalização

| ID | Ação | Resultado esperado |
| --- | --- | --- |
| BAG-01 | Adicionar e retornar | Sacola expande brevemente; após interação fica compacta no canto direito com quantidade, sem duplicação no topo. |
| BAG-02 | Marcar todos/alguns/nenhum | Seleção por configuração e estado parcial. Persistir ao recarregar e editar. Sem selecionados, não avançar. |
| BAG-03 | Alterar quantidade | Preço sob título mostra total da linha; subtotal considera somente selecionados. Controles não extrapolam o frame. |
| BAG-04 | Editar/remover | Editar preserva escolhas, referências e seleção; remover afeta só a linha. Pedidos diferentes não devem ser fundidos por SKU. |
| BAG-05 | Finalizar compra | Abrir Finalizar pedido no topo, com foco no título e somente os selecionados. Não abrir teclado automaticamente. |
| CHK-01 | Ver itens | Mostrar foto, título, quantidade e total por linha; subtotal/resumo coerentes com a sacola. |
| CHK-02 | Escolher entrega | Pedir morada estruturada e data/hora; campos preservados ao alternar/voltar. |
| CHK-03 | Escolher recolha | Exibir endereço da loja e pedir data/hora; não exigir morada de entrega. |
| CHK-04 | Informar dados | Nome e WhatsApp obrigatórios, nascimento opcional; validar formatos e dados necessários à modalidade. |
| CHK-05 | Agenda e pagamento | Data/hora dentro do card sem sobreposição. Apenas horários futuros, capacidade validada; sem mínimo geral48h no checkout MVP. Preferência de pagamento não equivale a pagamento recebido. |
| CHK-06 | Finalizar pedido | Validar/gravar no servidor e abrir a mensagem no WhatsApp diretamente. Sem convite de conta, Copiar mensagem ou outro recibo obrigatório intermediário. |
| CHK-07 | Falha, espera ou resposta perdida | Preservar rascunho/tentativa e oferecer retomada; idempotência não permite duplicar pedido confirmado no servidor. Erros não podem aparentar sucesso. |
| CHK-08 | Compra confirmada/retorno | Remover somente quantidades do snapshot comprado; manter itens desmarcados e quantidades acrescentadas posteriormente. Recibo persistido antes de redirecionar. |

A mensagem WhatsApp separa título, itens/personalizações, dados, logística e valores em parágrafos. Fotos são referidas por detalhes/contagem, sem links que revelem conteúdo privado. Enviar mensagem é ação do comprador; nenhum teste automatizado envia WhatsApp real.

## Gestão, acesso e falhas

- Catálogo agrupa produtos por categoria e permite publicar/rascunho, renomear, ordenar, editar e excluir conforme permissão. Criar categoria/tópico requer confirmação explícita, sem descartar o formulário do produto.
- Grupos de compra e tags de navegação são conceitos distintos. Os grupos contêm título, opções, preços, modo base/extra, limites e obrigatoriedade; produto escolhe herdar da categoria ou configurar seus próprios grupos.
- Produto e categoria abrem páginas de edição com cabeçalho comum, seções separadas e ações Guardar/Cancelar/Excluir. Guardar deve validar antes de persistir, sinalizar erro e preservar os dados digitados. Exclusões mantêm confirmação contextual.
- Autenticação restaura a sessão e valida associação no servidor. E-mail/senha, manter conectado e recuperação permanecem; Google/Apple não prometem conexão enquanto indisponíveis. Nenhum comprador pode promover seu próprio papel.
- Cadastro público continua desativado até SMTP e confirmação testados. Admin não recebe acesso por conhecer um e-mail de outra loja ou por mudar store_id no navegador.
- Fila mínima mostra solicitações da loja autenticada e referências privadas autorizadas. Não confundir solicitação, confirmação de produção e pagamento.
- Erro, vazio, carregando, sem resultado e sem permissão precisam de estados distintos. Formulários/seletores mantêm foco, scroll e dados ao cancelar upload ou falhar a rede.

## Aceite e limites

Cada alteração deve indicar versão, referência visual e teste. Jornadas essenciais: visitante simples/personalizado, duas configurações, foto cancelada/rejeitada, seleção parcial, entrega/recolha, retomada, login e edição na própria loja; negar acesso cruzado, preço adulterado e papel inválido.

Conferir320/393/768/1440 sem overflow, foco/teclado e movimento reduzido. Teste físico de iPhone/Safari, comparação da planilha e aceite operacional da liderança permanecem próprios; ver PRD. Recursos em sandbox seguem testáveis separadamente, sem alterar a jornada publicada ao ativar um menu por engano.
