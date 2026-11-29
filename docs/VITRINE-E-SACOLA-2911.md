# Vitrine, tópicos e sacola seletiva · 29/11/2026

Esta decisão de Erick substitui a busca visível da vitrine e as regras de sacola correspondentes dos contratos de 28/11. A entrada continua sendo a vitrine e o pedido segue diretamente ao WhatsApp após gravação canónica.

## PD-2911-01/02 · Vitrine e tópicos
Busca retirada da Home, incluindo seu estado de filtro invisível. O catálogo sobe com a redução do cabeçalho. As categorias continuam rolando lateralmente por toque/teclado, sem scrollbar visível.

Cards de escolha têm padding de 8 px no topo/laterais; título até lista = 8 px; opções entre si = 4 px; última opção até Avançar = 8 px. Valores não exibem prefixo +, preservando a distinção matemática entre preço base e acréscimos. A medição considera a borda de 1 px fora do padding.

## PD-2911-03 · Compra parcial
Cada configuração da sacola tem seleção própria (checkoutSelected), independente de outras configurações do mesmo produto. Ausência do campo em sacolas antigas equivale a selecionado. Selecionar todos tem estado marcado, parcial ou desmarcado. A seleção persiste no sessionStorage da sacola ao recarregar/editar; editar uma linha não altera sua seleção. Ao fundir configurações iguais, a linha fica selecionada se qualquer origem estava selecionada.

O subtotal e a ação de avançar consideram só os selecionados. Zero selecionados desativa Finalizar compra. Na finalização aparecem apenas as linhas selecionadas; payload, capacidade, cálculo de totais e assinatura da tentativa usam o mesmo subconjunto. O servidor continua validando preços e escolhas pelo catálogo, sem confiar no valor do navegador.

Antes de abrir WhatsApp, o recibo local guarda as identidades e quantidades efetivamente compradas. Ao retornar à vitrine, somente essas quantidades saem da sacola; desmarcados e quantidades adicionadas depois continuam. Recibos antigos sem snapshot mantêm o comportamento anterior de limpeza total. Tentativa incerta permanece bloqueada para alterações e pode recuperar a mesma referência; não remover itens antes da confirmação de gravação.

## PD-2911-04/05 · Frame e agenda
Valor abaixo do título é total da linha (preço unitário × quantidade), tanto na sacola quanto no checkout. O subtotal soma apenas selecionados, sem duplicar a multiplicação no payload.

Mesmo frame: padding vertical 8 px junto à divisória, imagem/título/ações no topo e controles de quantidade alinhados à base da imagem. Foto 88 × 88 px; abaixo de 360 px, 72 × 80 px. Controles ficam dentro da largura do frame. Textos e referências podem estender a linha; a imagem mantém suas dimensões.

Subtotal selecionado e Finalizar compra ficam num rodapé fixo na sacola, com safe-area e espaço reservado para o conteúdo. Não ocultar a última linha sob o rodapé. Data/hora têm min-width:0, box-sizing:border-box e largura limitada ao card; até 420 px ficam em uma coluna, acima em duas.

## PD-2911-06 · Preço por tamanho
Nakedcake tinha Tamanho sem pricing=base e valores finais de 19,90/40/60. Corrigir somente esse campo, preservando valores e IDs. A sincronização existente deriva preço/variants; não mudar pedidos históricos. Script manual idempotente: scripts/sql/repair-nakedcake-pricing.sql, com loja/nome/valores esperados como precondições. Nenhuma migração, novo endpoint ou alteração de RLS/grants.

Primeiro grupo criado no editor inicia como Define o preço do produto (escolha única obrigatória); grupos seguintes iniciam como Acréscimos. O operador pode mudar o modo explicitamente, respeitando um único grupo base. Campos e ajuda explicam a regra; não inferir semântica de preço de todos os grupos antigos pelo título.

## PD-2911-07 · Aceite verificável
76 testes Node/SQL e cinco jornadas browser isoladas. A nova jornada verifica medidas 8/8/4/8, seleção total/parcial/zero, atualização da linha por quantidade, persistência após reload/edição, checkout parcial, perda de resposta/recuperação sem duplicar, preservação de produto desmarcado após compra e modo inicial dos grupos. Quatro larguras: 320/393/768/1440; rodapé fixo, controles contidos, data/hora sem sobreposição e sem overflow.

Auth/Storage simulados e WhatsApp interceptado. Não enviar pedidos/uploads/mensagens reais para QA. Conferência pública usa apenas catálogo e estado local da sacola, bloqueando gravações. Validação física de Safari/iPhone continua separada. Logs/capturas fora do repositório público. Execução/publicação e aceite da liderança são estados diferentes.
