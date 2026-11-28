# Ficha, sacola e finalização · decisão de Erick em 28/11/2026

Este documento substitui as decisões de composição e prazo geral descritas no refinamento anterior (PR #32). Fonte: pedido de Erick nesta rodada e PNGs privados Tela 04, Card topicos e Tela 05, com as mudanças expressas de sacola e finalização. Estado: implementação e testes; publicação e aceite são registrados no Daily Log.

## Interface da ficha

- Foto 280 × 250 px a 393 px de largura, posição x=56,5/y=80 no ensaio. Em telas menores a foto reduz proporcionalmente. A página inteira rola; o cabeçalho próprio permanece disponível.
- Nome, categoria, valor e quantidade pertencem ao componente do produto. Quantidade junto ao preço, sem controle fixo no rodapé.
- Sem coração/favorito sobre a fotografia. O Live Mode mantém somente as ações contextuais e a publicação efetiva.
- Sem Observações ou texto livre na ficha, inclusive na etapa de referências. Detalhes adicionais podem ser combinados no WhatsApp. Dados já existentes em itens antigos não são apagados.
- Sem Incluído, Estimado ou A partir de. Opções gratuitas não exibem rótulo de custo; acréscimos reais permanecem visíveis e entram no cálculo.
- Descrição e tópicos com a mesma largura. Títulos e opções dos tópicos com 15 px. Seletores circulares com ponto interno, sem glifo de check; seleção múltipla continua permitindo marcar/desmarcar dentro de mínimo/máximo.
- Confirmação segue a tira de referência: título, contador/setas, quantidade e nome do produto, escolhas centralizadas e Confirmar. O contador inclui a confirmação: grupos + referências quando configuradas + confirmação. Voltar preserva escolhas.
- Referências opcionais com dois slots de foto lado a lado, sem textarea. Tipo/tamanho, autorização, remoção e vínculo por item continuam validados. Produto sem etapas exibe descrição e a ação de adicionar no componente superior.

## Sacola

- Acesso por pílula compacta de 196 × 56 px inferior direita, com ícone alinhado, Ver carrinho, valor e quantidade. Substitui o ícone quadrado de 56 px.
- Lista compacta: foto, título, preço unitário logo abaixo do título, escolhas; editar/remover e quantidade à direita. Combinações diferentes do mesmo produto continuam em linhas distintas.
- Sem card Resumo da encomenda nem taxa antecipada. Total dos produtos e Finalizar compra simples após a lista.

## Finalização

Ordem: produtos com foto/preço/quantidade/escolhas; Entrega ou recolha; endereço de recolha ou campos de entrega; data/hora; nome/WhatsApp; forma de pagamento; resumo e ação final. Ao entrar, focar o título sem scroll automático para os inputs e restaurar o topo após a renderização.

Recolha mostra store_settings.address, sem inventar endereço. Entrega solicita via, número, código postal, localidade e referência opcional. MB WAY, Wise e Dinheiro são preferências; não há captura de pagamento. Retirados os textos genéricos de 48 horas e de pagamento combinado. O rodapé mais completo de total/subtotal e Finalizar pedido fica nesta fase.

Persistem os mesmos dados, configuração dos itens, gravação antes do WhatsApp e recuperação da referência por idempotência. Sem integração de pagamentos ou ativação de cadastro/OAuth nesta rodada.

## Prazo do pedido

Erick retirou o bloqueio geral de 48 horas do checkout atual. O cliente pode solicitar data/horário futuros, sujeitos à confirmação da confeitaria. Prazos específicos por produto aguardam definição de quais produtos e regras; não se atribui 48 horas a nenhum produto por suposição.

Migração 20261128192927_customer_request_schedule altera somente a função privada de pedidos: checkout_version=mvp-2811 deixa de usar os pisos globais de horas e dias. Datas/horários passados e datas inválidas continuam rejeitados; capacidade, dias bloqueados, preços canónicos, escolhas, identidade e idempotência continuam. Rotas legadas/manuais preservam suas regras e a guarda 410 anterior não foi removida. O estado de entrada continua pending.

## Experiência instalada e limites do navegador

O manifesto mantém standalone com fallback fullscreen onde suportado, ícones e escopo da mesma aplicação. A detecção distingue a instalação e o CSS reduz overscroll onde o navegador permite, preservando zoom e rolagem horizontal das categorias.

No iPhone, é necessário Safari → Partilhar → Adicionar ao ecrã principal → Abrir como app quando disponível. Depois abrir pelo ícone instalado. Um link aberto numa aba comum continua sujeito às barras e gestos do Safari; o site não os controla integralmente. Gestos de sair/fechar do sistema permanecem sob controle do utilizador. Não foram adicionados loops de histórico, bloqueio global de toque ou instalação silenciosa.

[Apple: transformar site em app](https://support.apple.com/pt-pt/guide/iphone/iphea86e5236/ios) · [WebKit: Home Screen web apps](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) · [Overscroll](https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior)

## Evidência e verificação

- 70 testes Node/SQL, preservando isolamento, segurança e totais.
- tests/purchase-flow-2811.mjs: ficha, círculo e fonte, quantidade superior, confirmação, sacola sem resumo, preço sob título, finalização no topo, endereço configurado, entrega, pagamento e pedido fictício para amanhã; quatro larguras.
- tests/mvp-2811-journey.mjs: compra convidada/conta fictícia, 64,80 €, grupos e fotos, perda de resposta/retomada sem duplicar, fila e autorização.
- tests/ui-2811-refinements.mjs: 16/8 px, visitante/equipe/comprador, login preparado, papéis e telas responsivas.
- Chromium com Edge/PostgreSQL descartáveis; Auth/Storage simulados. Não equivale a ensaio de Safari instalado num iPhone físico. Essa verificação depende do aparelho real.
- Conferência pública bloqueia gravações, e-mails e WhatsApp. Contagens reais são observações temporais: durante esta rodada apareceram 11 pedidos/11 clientes, ante 10/10 no registro anterior; não atribuir essa variação à migração ou apagar registros concorrentes. Testes do executor usam o banco isolado.

Reversão: frontend anterior efc26b1; para reverter a política de prazo, criar uma migração que restaure a função anterior. Não apagar dados ou histórico de migração. Aceite visual é de Erick e operacional de Gabriela, separado da execução.
