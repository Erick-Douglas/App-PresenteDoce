# Cabeçalho comum e fechamento · 03/12/2026

## Escopo deste lote

Decisão de Erick: refinar o top header, especialmente Sacola/Finalizar pedido, e encerrar a sessão de trabalho dos últimos dias. A limpeza de código/repositório e novas features aguardam outro comando. O produto permanece um Web App/PWA React + Vite, com catálogo e checkout por WhatsApp, Supabase e publicação no mesmo GitHub/Vercel. A evolução para Micro-SaaS é futura; este fechamento não declara concluída toda a PRD.

## Componente e contrato visual

- Base única: 'src/components/TopHeader.tsx'; geometria em 'src/design-system/top-header.css', importada por último no design system. 'PageHeader', 'Header' da vitrine e a navegação de Login usam essa base. 'AdminPage' herda 'PageHeader' para gestão.
- 8 px nas laterais, 8 px no topo e no fundo; linha de 48 px, áreas de toque de 44 × 44 px. Altura de 64 px sem área segura. Safe-area superior aplicada uma vez e laterais respeitam recortes do aparelho.
- O limite é a superfície disponível: viewport no visitante; conteúdo ao lado da navegação administrativa no desktop; superfície do diálogo de login quando centralizado. A largura máxima dos cards não limita o cabeçalho.
- Voltar/avatar à esquerda, título ou marca ao centro, menu à direita. Mantidos ícones, fontes, cores e ações existentes. Texto longo tem reticências sem perder o nome acessível. Variante de marca preserva fundo/contraste da vitrine e login.
- Fluxo normal de rolagem, sem sticky. Sacola e Finalizar pedido compartilham a geometria; foco inicial do checkout continua no título, sem acionar teclado. Diálogos auxiliares não são novas páginas e mantêm sua estrutura de ferramenta.
- Mudanças futuras de geometria devem ocorrer no componente/arquivo comuns, sem regras locais de altura/largura por tela. Home e módulos usam slots para o conteúdo, sem duplicar o grid.

## Histórico consolidado e precedência

| Entrega | Estado/contrato |
| --- | --- |
| [PR #30](https://github.com/Erick-Douglas/App-PresenteDoce/pull/30) e [#31](https://github.com/Erick-Douglas/App-PresenteDoce/pull/31) | Base MVP e controles de acesso/imagens; ver histórico no changelog/Daily Log. |
| [#32](https://github.com/Erick-Douglas/App-PresenteDoce/pull/32) | [Refinamento](PD-2811-REFINAMENTO.md): cartões compartilhados, papéis, Login e espaçamentos. |
| [#33](https://github.com/Erick-Douglas/App-PresenteDoce/pull/33) | [Compra](COMPRA-2811.md): ficha rolável, sacola compacta, agendamento futuro sem mínimo geral de 48h no checkout MVP. Solicitações permanecem pendentes de confirmação. |
| [#34](https://github.com/Erick-Douglas/App-PresenteDoce/pull/34) | [Compra direta](COMPRA-DIRETA-2811.md): vitrine na entrada, checkout sem convite de conta/recibo intermediário, WhatsApp direto, menu reduzido. |
| [#35](https://github.com/Erick-Douglas/App-PresenteDoce/pull/35) | [Referências e busca](REFERENCIAS-E-BUSCA-2811.md): miniaturas/detalhes, check antes de voltar, descrição de104px, mensagem agrupada e campos mobile16px. Busca depois retirada pela decisão de29/11. |
| [#36](https://github.com/Erick-Douglas/App-PresenteDoce/pull/36) e [#37](https://github.com/Erick-Douglas/App-PresenteDoce/pull/37) | [Preço por tamanho](PRECOS-POR-TAMANHO-2811.md): um grupo define preço absoluto e outros acrescentam. Migração efetiva20261128213136; #37 apenas alinhou nome do arquivo. Edge store-api v10. Valores históricos preservados. |
| [#38](https://github.com/Erick-Douglas/App-PresenteDoce/pull/38) | [Vitrine e sacola](VITRINE-E-SACOLA-2911.md): sem busca/barra de categorias; tópicos8/8/4/8; seleção parcial persistida; totais por quantidade; frames e rodapé fixo; agenda contida; Nakedcake corrigido por configuração. |
| 03/12 | Este contrato: cabeçalho único substitui as antigas exceções de topo/altura/largura, mantendo a jornada anterior. |

A informação histórica continua preservada. Em conflito, usar a decisão mais recente datada acima para o mesmo comportamento. Descrição atual104px substitui128px; busca removida substitui busca global; preços por tamanho não são soma do preço inicial com o preço completo da opção. Home abre na vitrine. Favoritos/perfil/aparência/instalação continuam ocultos por decisão anterior. Checkout utiliza apenas linhas selecionadas e remove somente quantidades efetivamente compradas.

## Verificação desta entrega

- TypeScript e build de produção; 76 testes Node/SQL aprovados.
- 'tests/headers-0312.mjs': 60 medições (15 superfícies × quatro larguras320/393/768/1440), incluindo visitante, Login, detalhe, Sacola, checkout, Home Live e cinco telas de gestão. Laterais8, altura64, topo/base8, sem overflow e rolagem normal.
- 'tests/basket-2911.mjs': compra parcial, persistência/edição, totais, frames/agenda/rodapé e recuperação sem duplicação.
- 'tests/mvp-2811-journey.mjs': convidado direto, duas configurações, referências privadas, fila autorizada e retomada.
- Jornadas em Chromium com PostgreSQL/Edge locais, Auth/Storage simulados e WhatsApp interceptado. Não gravam pedidos, imagens ou mensagens de QA no serviço real.
- Preview e produção devem corresponder ao commit desta PR e aos hashes do build. Evidências, commit, deployment e conferência pública ficam no Daily Log compartilhado. O smoke público é somente leitura e alteração local da sacola, sem enviar pedido.
- Capturas/logs privados em '../Evidências PD-0312/Cabeçalho e Fechamento', fora da distribuição. Os oito PNGs de referência não integram a build.

## Fechamento e retomada

Executado/testado/publicado e aceite visual/operacional são estados distintos. Erick/Gabriela e a liderança ainda conferem o resultado. Safari/iPhone físico não foi testado nesta rodada; não substituir essa validação por emulação Chromium.

Mantidos para fases posteriores: SMTP e cadastro público; Google/Apple OAuth indisponíveis; Stripe Portugal/Europa sem conta/preços; WhatsApp Business API/n8n ainda sem provedor; módulos avançados de gestão/precificação/SaaS restritos pelo MVP. O link WhatsApp abre o texto para o cliente enviar; fotos originais continuam privadas no pedido. A validação comercial da precificação com planilha e o aceite físico dos fluxos anteriores não são encerrados por este lote.

Próxima ação de Erick: testar a publicação e enviar o comando de organização/limpeza. O executor deve abrir nova entrada no Daily Log, partir do main publicado e consultar este contrato/PRD/SRS antes de alterar código. Nenhuma exclusão, reorganização ampla, nova migração ou ativação de módulos foi feita para antecipar esse próximo lote. O encerramento formal com data/hora de Lisboa está no Daily Log.
