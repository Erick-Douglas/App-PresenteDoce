# Referências do produto, confirmação e busca · 28/11/2026

Complemento do contrato [Compra direta](COMPRA-DIRETA-2811.md), por decisão de Erick. Preserva checkout direto para WhatsApp, vitrine como entrada e cadastro público desativado.

## PD-REF-01 · Referências
A opção administrativa referenceStep continua habilitando o card por produto. Na ficha, após os grupos de escolhas aparece **Deseja adicionar referência?**, com até duas fotos opcionais e **Detalhes da referência** para tema, cores e observações (até 300 caracteres, limite já validado no servidor). Não é reintroduzido um campo genérico de observações em todos os produtos.

Cada seletor mostra a miniatura da foto anexada; substituir/remover continuam disponíveis. Resumo de confirmação, sacola e finalização mostram o texto e a quantidade de fotos juntos, com miniaturas. O texto e as referências dos originais acompanham a configuração até a fila autorizada.

Originais continuam no bucket privado order-references; nenhuma URL pública ou prova de upload é inserida na mensagem do WhatsApp. As miniaturas são JPEG de até 256 px, geradas no navegador e guardadas separadamente no sessionStorage da aba (cache limitado a 24 entradas, prazo de 24 h na leitura persistida, fallback em memória). Não são incluídas no payload, preço, assinatura de idempotência ou banco. A falha do cache/miniatura não invalida um upload concluído. Fora da aba/cache, mostra Foto anexada; a equipa continua acessando o original com autorização e URL assinada curta.

## PD-REF-02 · Confirmação
Confirmar grava uma única inclusão/atualização no carrinho, mostra um check e **Adicionado ao seu carrinho** ou **Atualizado no seu carrinho** por 900 ms e só depois volta à origem, preservando a lógica de foco/rolagem existente. Guarda síncrona impede duplo clique; timer é cancelado ao desmontar. A sacola continua expandindo ao adicionar e minimizando após interação externa.

## PD-REF-03 · Texto e altura
Descrição uniforme passa de 128 para **104 px**; o conteúdo completo permanece acessível por rolagem. WhatsApp usa blocos separados por linha vazia: identificação do pedido, produtos (cada produto separado), entrega/recolha, cliente e valores. Escolhas aparecem em linhas próprias. Cada item inclui detalhes da referência e contagem de fotos anexadas. O link prepara texto; não anexa as fotos binárias à conversa e o cliente confirma Enviar no WhatsApp. Os originais já ficam vinculados ao pedido privado.

## PD-SEARCH-01 · Busca e campos
Busca da vitrine cobre todo o catálogo, mesmo após selecionar categoria. Reaproveita normalização sem acentos e distinção de caixa, exibe quantidade/estado vazio; Enter fecha o teclado sem recarregar a página. Selecionar categoria limpa o termo e volta ao filtro categórico. Em telas até 767 px, busca e campos do login usam **16 px** para evitar redução de fonte que provoca zoom de foco no iOS. Zoom manual permanece permitido; não se altera maximum-scale/user-scalable.

## Verificação e limites
70 testes Node/SQL; tipos cliente/servidor; jornadas isoladas Chromium/Edge/PostgreSQL. Cobertura: arquivos inválidos, anexar/substituir/remover, miniatura, texto+foto simultâneos no resumo, recarregar/editar, duplo clique, feedback antes do retorno, valor canónico, recuperação sem duplicar e fila autorizada. Busca por BOLO e tematico após outra categoria, estado vazio, Enter, tamanho dos campos e quatro larguras (320/393/768/1440). Publicação exige conferir preview e produção no projeto existente. Auth/Storage/WhatsApp são simulados/interceptados na fixture; não se criam pedidos, fotos ou mensagens reais para QA. Validação física do foco no Safari/iPhone continua pendente.

Não há migração de banco, ativação de cadastro, OAuth, SMTP ou novo endpoint de leitura anónima. A alteração de backend limita-se à composição da mensagem canónica em store-api; permissões e validações permanecem.
