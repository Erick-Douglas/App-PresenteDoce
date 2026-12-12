# Changelog

Histórico consolidado do piloto até12/12/2026. Mudanças de uma data substituem decisões anteriores da mesma matéria; [PRD](docs/PRD.md), [SRS](docs/SRS.md), [arquitetura](docs/ARCHITECTURE.md) e [Design System](docs/DESIGN_SYSTEM.md) descrevem o estado vigente. Execução/publicação e aceite visual/operacional são registros distintos no Daily Log da empresa.

## 2026-12-12 · Detalhes do produto

- Área da foto ocupa o topo e as laterais, preserva a imagem completa sem recorte/distorção e arredonda os cantos inferiores; cabeçalho compartilhado sobreposto sem título central, botões com vidro suave, área segura e controles de44px. Borda inferior e início do conteúdo mantidos na posição anterior; edição contextual abaixo da navegação.
- Descrição com altura automática, padding preservado, quebras de linha e palavras longas completas; removida a rolagem interna.
- Teste de layout em320/393/430/768/1440 e tela baixa, textos longos/curtos, botões e Live Mode. TypeScript limitado às fontes ativas para não incluir arquivos privados locais no check.
- Versão, evidências e publicação no Daily Log do negócio.

## 2026-12-03 · Limpeza e estrutura do piloto

- Decisão de Erick: continuar no piloto; a duplicação para o Protótipo01 fica para outro lote.
- README atualizado com produto, estados, árvore, comandos, ambientes e recuperação. Documentação técnica reduzida a quatro fontes vigentes; contratos/relatórios substituídos retirados da árvore ativa, preservados na versão anterior e em arquivo privado.
- Dois componentes órfãos removidos; imports, estados/cálculos auxiliares e propriedades desestruturadas sem uso eliminados. TypeScript passa a recusar identificadores não utilizados.
- Onze folhas CSS consolidadas em quatro por responsabilidade. Removidas seis regras da assistente retirada e186 declarações duplicadas/sobrepostas; tokens, fontes, cabeçalho e aparência preservados.
- Verificação de documentação integrada aos checks da Vercel. Arquivos nativos gerados continuam ignorados; projetos-fonte Android/iOS, testes, migrações aplicadas e módulos futuros úteis preservados.
- Nenhuma alteração de banco/Auth/Storage/Edge, contas, organização, plano ou domínio. Marketplace mantido. Regressões, comparação visual, publicação e limites registrados no Daily Log.
- Base recuperável anterior: [d2c1616](https://github.com/Erick-Douglas/App-PresenteDoce/tree/d2c16161249aa9ee6b753265c0e1c2c57d811976). [Documentos históricos](https://github.com/Erick-Douglas/App-PresenteDoce/tree/d2c16161249aa9ee6b753265c0e1c2c57d811976/docs).

## 2026-12-03 · Cabeçalho compartilhado e fechamento anterior

[PR #39](https://github.com/Erick-Douglas/App-PresenteDoce/pull/39): TopHeader comum para vitrine, internas, Login e gestão;8px laterais/topo/base, controles44px, linha48px e área segura. Sacola/checkout independentes da largura dos cards. Rolagem normal e foco inicial preservados.76 testes,60 medições isoladas e36 públicas em quatro larguras. Sessão anterior encerrada; esta limpeza abriu lote próprio.

## 2026-11-29 · Sacola seletiva e vitrine

[PR #38](https://github.com/Erick-Douglas/App-PresenteDoce/pull/38): retirada da busca e scrollbar de categorias; tópicos8/8/4/8px, valores sem+. Seleção todos/alguns/nenhum persistida, subtotal/checkout só dos escolhidos e remoção apenas das quantidades compradas. Total por quantidade, frame compartilhado e rodapé fixo. Data/hora contidos; Nakedcake corrigido para tamanho19,90/40/60, sem somar base duas vezes. Primeiro grupo novo começa base e seguintes extra; sem regravar pedidos históricos.

## 2026-11-28 · Compra, referências e preços por tamanho

- [PR #32](https://github.com/Erick-Douglas/App-PresenteDoce/pull/32): cards comuns visitante/Live Mode, espaçamento16/8, edição contextual e Login alinhado à referência. Google/Apple indisponíveis e cadastro público adiado sem SMTP.
- [PR #33](https://github.com/Erick-Douglas/App-PresenteDoce/pull/33): ficha rolável, foto/quantidade e escolhas por etapas; sacola compacta; checkout com logística/dados/pagamento. Retirado mínimo geral48h do checkout MVP, mantendo solicitação pendente, horários futuros e capacidade. Migração20261128192927.
- [PR #34](https://github.com/Erick-Douglas/App-PresenteDoce/pull/34): entrada direta na vitrine; checkout grava e abre WhatsApp sem pergunta de conta/recibo intermediário, com persistência/retomada. Menu oculta favoritos/perfil/aparência/instalação; sacola recolhe após interação. Descrição128px desta rodada foi depois reduzida a104px.
- [PR #35](https://github.com/Erick-Douglas/App-PresenteDoce/pull/35): card de referências com detalhes/fotos/miniaturas, resumos completos, check antes de voltar, descrição104px e WhatsApp por parágrafos. Campos mobile16px; busca global desta rodada foi retirada em29/11. Edge store-api v9.
- [PR #36](https://github.com/Erick-Douglas/App-PresenteDoce/pull/36) e [#37](https://github.com/Erick-Douglas/App-PresenteDoce/pull/37): grupo de tamanho com preço absoluto, extras aditivos e valor inicial sincronizado. Mini19,90; Pequeno45; extras2+3 =>50 e duas unidades100. Migração efetiva20261128213136; #37 apenas alinhou nome do arquivo. Edge v10; snapshots históricos e permissões preservados.

## 2026-11-26 a28 · Recorte MVP

[PR #30](https://github.com/Erick-Douglas/App-PresenteDoce/pull/30) e [#31](https://github.com/Erick-Douglas/App-PresenteDoce/pull/31): direção de lançamento PWA por link, vitrine/Live Mode, pedido público com identidade e referências privadas, fila mínima; módulos avançados restritos em produção. Permissões por loja e testes separados de aceite; telas/estados orientados pelo Figma/PNGs privados.

## 2026-11-21 · Jornada, grupos, perfil e passagem para design

Personalizações independentes do mesmo produto, edição por linha, snapshot/preços canónicos, morada estruturada, nascimento opcional, data/hora e disponibilidade. Grupos de categoria/produto com mínimos/máximos, opções gratuitas/pagas e proteção no banco. Perfil/avatar, menu e claro/escuro/sistema preparados; assistente flutuante retirada. Refinamento de compra/gestão e documentos/Figma/SRS para aprovação. Regras de48h, favoritos e conta destas versões foram posteriormente substituídas no recorte MVP; consultar estado vigente.

## 2026-11-20 · Fundação de plataforma e operação

Stores/membros/entitlements, isolamento e módulos de encomendas, agenda, financeiro, clientes, ingredientes e fichas de precificação. Correções de persistência de catálogo/fotos/sessão; receita guardada, composição/rendimento e confirmação de publicação do preço. Gateway Vercel para limites/origem/tempo sem service_role no browser. Nativo via Capacitor preparado, sem publicação nas lojas. Stripe Portugal/Europa escolhida, sem cobrança; WhatsAppAPI/n8n sem provedor.

## 2026-11-11 a13 · Base da confeitaria

Catálogo, categorias/produtos, edição autenticada, exclusão e textos de apresentação; migrações e catálogo inicial preservados. A base evoluiu no mesmo React/Vite/Supabase/GitHub/Vercel. Detalhes anteriores à consolidação permanecem no histórico Git e no Daily Log; não constituem instruções vigentes quando contrariados pelas decisões posteriores.

## Pendências mantidas

Aceite visual/operacional, Safari/iPhone físico e comparação da precificação com planilha real continuam separados da entrega técnica. SMTP/cadastro, OAuth, assinaturas, automações e distribuição nativa exigem suas etapas. Nenhum módulo é considerado lançado por constar neste histórico ou ter passado em teste isolado.
