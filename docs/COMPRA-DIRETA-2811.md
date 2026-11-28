# Compra direta e entrada na vitrine · 28/11/2026

Esta decisão de Erick substitui as etapas de conta/recibo e a composição superior descritas na PR #33. A implementação permanece em React/Vite, no mesmo repositório e infraestrutura.

## Jornada atual

A raiz abre diretamente a vitrine. A entrada Welcome e a vista Favoritos ficam reservadas e retornam à vitrine quando acessadas por hashes antigos. Arquivos e dados de favoritos permanecem disponíveis para reativação futura.

Fluxo: vitrine → detalhe quando houver escolhas → sacola → finalizar pedido → gravação canónica → WhatsApp. Não perguntar sobre criar conta ou convidado. A sessão administrativa existente continua autorizada; uma tentativa pendente de uma conta não é transformada silenciosamente em convidado se a sessão desaparecer.

Finalizar pedido usa a mesma aba para abrir o endereço wa.me devolvido pelo servidor. A tentativa é persistida antes da chamada; a referência e a mensagem são persistidas antes da navegação. O destino é validado como HTTPS/wa.me, número no caminho e texto do pedido. Não há janela secundária ou dependência de window.open após await.

Retirados os botões Abrir mensagem no WhatsApp, Copiar mensagem, Fazer outra encomenda e Ver mensagem do pedido. Se o utilizador voltar do WhatsApp, a mesma ação Finalizar pedido reaproveita o recibo já guardado sem gravar outro pedido. Uma referência curta pode indicar o registro; não é criada uma página adicional de recibo. Voltar à vitrine após a compra confirmada limpa os itens já registados e prepara uma compra nova, preservando dados de contato. Não limpar pedidos incertos; sua recuperação reutiliza a chave de idempotência.

Abrir o WhatsApp prepara a conversa/mensagem. O utilizador confirma o envio no próprio WhatsApp; não há API de envio automático ativa. [Clique para conversar](https://faq.whatsapp.com/5913398998672934) · [Navegação na mesma aba](https://developer.mozilla.org/en-US/docs/Web/API/Location/assign)

## Ficha e sacola

- Cabeçalho da ficha com rolagem normal. Nada fixo sobre o conteúdo desta página.
- Foto preservada em 280 × 250 px na largura 393. Reduzidos cabeçalho, espaçamentos e tipografia ao redor: painel do produto 372 px no ensaio, ante cerca de 449 px da composição anterior. Foto inicia em y=60 no cenário sem área segura adicional.
- Retirados o aviso Está a editar um item do carrinho e Adicionar outro com novas escolhas. O + da vitrine continua iniciando configuração nova; editar a linha continua atualizando o item correspondente.
- Descrição com 128 px de altura em todos os produtos; texto longo continua integralmente acessível por rolagem dentro do campo, sem expansão que altere o padrão. Texto de 14 px e foco por teclado.
- Sacola expande após uma adição/confirmação. Ao primeiro toque, clique, gesto de rolagem ou tecla fora dela, recolhe de 196 para 80 px, mantendo ícone e quantidade. Valor fica na versão expandida e no nome acessível. Tocar a própria sacola abre o carrinho.
- Removidos do menu Favoritos, Perfil e aparência e as opções de instalação. PWA/manifesto e os arquivos de funcionalidades futuras não foram apagados. Cadastro público continua desativado e não oferece Criar conta no login em produção; o login da equipe permanece.

## Verificação

tests/mvp-2811-journey.mjs exerce recuperação de senha, compra direta, perda de resposta/retomada, retorno sem duplicação, duas configurações do mesmo produto por 64,80 €, comprador verificado, fotos privadas e fila autorizada. WhatsApp é interceptado com uma página neutra; nenhuma mensagem sai da fixture.

tests/purchase-flow-2811.mjs verifica raiz/hashes, menu, sacola 196/80 em 320/393/768/1440, cabeçalho normal, painel compacto, descrição 128 px curta/longa, edição sem banner, confirmação, persistência antes do redirecionamento, repetição sem duplicar e compra nova após voltar à vitrine.

tests/ui-2811-refinements.mjs preserva 16/8 px, papéis, login e estados de funcionalidades futuras. 70 testes Node/SQL cobrem autorização, preços e transações. Não há migração nem mudança de Edge nesta rodada; a política de prazo do MVP permanece a da migração 20261128192927.

Capturas e logs ficam fora do repositório público, no diretório de evidências da empresa. Conferência pública bloqueia gravações e navegação externa de teste. Publicação e aceite visual/operacional permanecem estados separados. Para reverter esta UI, usar a versão anterior main 9512132; preservar dados reais e os recibos de sessão.
