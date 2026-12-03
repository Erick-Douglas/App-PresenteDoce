# Arquitetura, segurança e operação

**Piloto Presente Doce ·03/12/2026.** [README](../README.md) · [PRD](PRD.md) · [SRS](SRS.md) · [Design System](DESIGN_SYSTEM.md) · [Changelog](../CHANGELOG.md)

## Camadas e fluxo

1. React/TypeScript/Vite renderiza a UI e os componentes comuns. Features contêm estado e regras do cliente; pages compõe telas e modules os módulos internos. Tipos e contratos ficam junto às features, sem um backend Next.js.
2. Web hospedada envia mutações para api/store.ts. server/storeGateway.ts limita corpo/origem/tempo, encaminha JWT e contexto para a Edge Function e evita revelar detalhes privados. Não cria permissões por conta própria.
3. supabase/functions/store-api valida ação, identidade, associação à loja e payload. PostgreSQL aplica regras transacionais, preços, capacidade, snapshot, idempotência e políticas. Auth e Storage completam o serviço.
4. Resultado do checkout é persistido antes de abrir o WhatsApp. Mensagem não é confirmação financeira/operacional. Estado de compra no cliente preserva o snapshot dos itens enviados e os itens não comprados.

Ambientes local/nativo preservam caminho direto para Supabase com seus próprios limites. A limitação de transporte do relay gerenciado para rejeitar corpos grandes não foi declarada corrigida; o gateway Vercel protege a entrada web. Não remover essa camada como se fosse uma conexão duplicada.

## Infraestrutura atual e Marketplace

| Recurso | Alvo vigente |
| --- | --- |
| GitHub | Erick-Douglas/App-PresenteDoce; main publica pela integração Git |
| Vercel | app-presente-doce; projeto prj_MbLaBZbETmQJ57rtXSPgX7Pix1XK |
| Equipe Vercel | team_NMPYZYVVswRNsNy62fWuuCcK |
| Domínio | https://presente-doce.vercel.app/ |
| Supabase | Presente Doce; gpwcuuqsvnsqudghkylb; eu-west-1 |
| Loja piloto | 11111111-1111-4111-a111-111111111111 |
| Organização Supabase | Projeto - Catálogo Interativo e Gestão de Pedidos; planoFree na conferência de03/12 |
| Integração | Vercel Marketplace Supabase; icfg_RJvgvTUC67Z96kZ8UgKfVlvY |

GitHub guarda código; Vercel publica/serve o app; projeto Supabase fornece banco/Auth/Storage/API. Organização Supabase agrupa projetos/equipe/cobrança e não é um repositório de código nem uma loja do aplicativo.

No Marketplace, os serviços Supabase continuam os mesmos; provisionamento, permissões e cobrança têm gestão pela Vercel e variáveis dos recursos conectados podem ser sincronizadas. Criação de projetos e outras operações têm limitações próprias da integração. Contratação direta usa a organização/cobrança Supabase e conexão das variáveis pela equipe. Nenhuma modalidade implementa automaticamente o isolamento multi-loja. Para este piloto, manter a integração existente; eventual transferência exige lote próprio com destino, custos, acessos e recuperação. Não desconectar para fazer limpeza de arquivos. [Documentação oficial](https://supabase.com/docs/guides/integrations/vercel-marketplace).

## Multi-loja e autorização

- stores identifica a loja e slug; store_members relaciona utilizador, loja e papel; entitlements/regras do servidor limitam acesso às funções. catalog_admins é legado de migração, não o caminho para conceder novos acessos.
- Tabelas operacionais mantêm store_id e relações consistentes. A identidade da loja enviada em URL/cabeçalho/payload é contexto não confiável: servidor/RLS verificam associação e escopo; o frontend não é barreira de segurança.
- Manter RLS nas tabelas expostas e grants mínimos. Visitante recebe apenas campos públicos do catálogo/configuração/disponibilidade. Pedidos, clientes, financeiro e referências não são leitura pública.
- Funções privilegiadas precisam validar identidade/escopo e restringir EXECUTE. Projeções públicas de configuração/disponibilidade expõem somente campos necessários; avisos existentes de SECURITY DEFINER não autorizam ampliar grants nem afirmar ausência de risco. Views/RPCs e service role exigem revisão específica.
- Storage distingue imagens públicas de catálogo e referências/avatares conforme política; prefixos e autorização por loja, tipo e tamanho. A referência privada usa prova/associação validada; miniatura local não é autorização nem URL pública do original.
- JWT autenticado sozinho não comprova papel. Não confiar em user_metadata editável; sessão e filiação são verificadas. Clientes de lojas diferentes não podem ler/editar dados, associar IDs cruzados ou alterar propriedade por payload.
- Módulos avançados são limitados no frontend e no backend/banco por sandbox. Código preservado não indica disponibilidade comercial. Testar duas lojas e acessos negados antes de liberar terceiros.

## Preços, pedidos e integrações

options.ts normaliza grupos e escolhas; um grupo pricing=base obrigatório/único define valor absoluto, demais extra somam. Banco/Edge recalculam com catálogo canónico e preservam snapshot histórico. Não alterar preço por trocar a quantidade, apenas total da linha; no resumo, exibir unitário×quantidade. Payload só inclui linhas selecionadas e referências válidas.

Falha de resposta usa a mesma chave/tentativa para recuperar o pedido, sem duplicação. Cliente remove somente IDs/quantidades comprados. Estado incerto não autoriza repetir com uma chave nova indiscriminadamente. O checkout MVP aceita horários futuros sem prazo geral48h; fluxo antigo/manual e regras de capacidade mantêm suas proteções próprias.

Webhook de assinatura Stripe, portal, onboarding e WhatsApp Business/n8n permanecem futuros. Pagamento do consumidor é outro escopo. Nenhuma chave/conta real foi criada por esta limpeza. A precificação preservada usa fichas, insumos/sub-receitas, rendimento, conflitos de versão e confirmação para aplicar preço; dados reais/importação aguardam comparação ao cêntimo com Gabriela.

## Configuração e segredos

| Variável | Uso/local |
| --- | --- |
| VITE_CATALOG_SOURCE | static para demonstração; supabase para catálogo hospedado |
| VITE_CATALOG_SUPABASE_URL | URL pública do projeto; VITE_SUPABASE_URL é compatibilidade legada |
| VITE_SUPABASE_PUBLISHABLE_KEY | Chave pública do cliente/gateway; nunca chave secreta |
| VITE_SANDBOX_MODE | false em produção; true só em ensaio com backend/banco isolados compatíveis |
| VITE_ENABLE_ONBOARDING | false enquanto fluxo comercial não for aceito |
| VITE_CUSTOMER_SIGNUP | false até SMTP/confirmacão e cadastro validados |
| VITE_DIRECT_RECOVERY | false; compatibilidade do fluxo de recuperação |
| VITE_TURNSTILE_SITE_KEY | Chave pública do widget, se CAPTCHA for configurado |
| VITE_LOCAL_MVP_FIXTURE | Apenas builders/testes isolados; nunca ativar na publicação real |

Tudo com VITE_* pode chegar ao bundle. .env.local é ignorado, .env.example tem só nomes/exemplos públicos. Segredos Stripe/WhatsApp/service role pertencem apenas ao runtime de servidor que deles precisar; Vercel/gateway atuais não devem receber service_role para corrigir autorização. Edge usa as variáveis próprias do projeto Supabase. Não imprimir chaves, tokens, cookies, links de recuperação, dados pessoais ou fotos privadas.

Supabase/config.jsonc descreve Auth e não aplica mudanças remotas sozinho. Manter mínimo de senha12, renovação/rotação e limites compatíveis; verificação nativa de senhas vazadas ficou adiada por decisão de manter Free. CAPTCHA/SMTP/OAuth têm configuração e testes próprios, não presumir ativos por existir código. Nenhuma alteração dessas configurações remotas faz parte da limpeza.

## Verificacao

Requisitos base: Node24, npm ci, Chrome/Playwright para jornadas. A build Vercel executa lint, check:server, check:docs, npm test, check:catalog e build. São checks com resultados distintos; registrar a versão e o log.

- npm test: testes Node e PostgreSQL isolado/PGlite, aplicando migrações em ordem; regras, preços, variantes, identidade, loja, financeiro e autorização.
- npm run lint: tipos e identificadores sem uso; check:server verifica estritamente API/handler.
- npm run check:catalog: valida URL/chave pública e contratos de produtos/categorias/apresentação no modo Supabase; modo estático omite essa consulta e é recusado em produção. check:docs verifica os quatro documentos vigentes/links locais.
- npm run sandbox:mvp: constrói e serve fixture local em127.0.0.1:4181, sem usar o banco real para pedidos. Jornadas essenciais: node tests/headers-0312.mjs, node tests/basket-2911.mjs, node tests/mvp-2811-journey.mjs, node tests/purchase-flow-2811.mjs e node tests/pricing-2811.mjs.
- Essas jornadas interceptam recursos da fixture diretamente e usam banco/Edge locais, Auth/Storage simulados e WhatsApp interceptado. Dependem da build fixture gerada pelo comando acima; não exigem enviar mensagens/pedidos reais. Outras jornadas preservadas cobrem módulos futuros; conferir seus builders/flags antes de executar.
- UI em320/393/768/1440, teclado/foco, movimento reduzido e estados de rede. Capturas/revisão física complementam testes automáticos; confirmar aparência depois de consolidação CSS.
- Em produção: smoke somente leitura ou mudanças locais de sacola; bloquear gravações, não autenticar compradores reais, enviar e-mails, encomendas, fotos ou WhatsApp de teste. Publicação/aceite e limitações ficam no Daily Log fora do Git.

## Publicação, recuperação e manutenção

Partir do main e conferir hashes/alterações locais; branch e PR no repo oficial. Preview do mesmo projeto pode apontar para serviços reais: inspecionar ambiente, não fazer migração/escrita só por estar em Preview. Revisar checks, conferir commit/artefatos e integrar somente o candidato testado. Produção deve apontar o domínio existente; smoke público após READY.

Guia de reversão: identificar commit e deployment anterior no changelog/Daily Log; reverter a PR ou promover a produção aprovada usando a conta da equipe. Conferir ambiente/artefatos e repetir smoke. Se houver banco no lote, avaliar compatibilidade/recuperação antes; frontend antigo pode não ser compatível com migração nova. Esta limpeza não exige SQL nem deploy de Edge.

Nunca apagar, reordenar ou consolidar migrações já aplicadas para diminuir a árvore. Elas são a história do banco e o baseline dos testes. Um schema inicial limpo para outra instância será trabalho próprio, derivado de estado revisado e validado, sem dados da operação.

## Nativo e futura duplicação

Capacitor reaproveita o bundle React/Vite; android/ios contêm os projetos nativos e recursos. npm run native:sync gera a build e sincroniza assets/config/plugins. Bundles públicos, dependências e saídas nativas geradas ficam ignorados pelo Git. Não copiá-los manualmente nem manter versões web diferentes nos diretórios nativos.

App atual: pt.presentedoce.app, nome Presente Doce. Não reutilizar essa identidade na futura plataforma sem decisão explícita. Distribuição exige sessão segura, deep links, ícones/splash, permissões, testes físicos, certificados e aprovação das lojas; não é automática por existirem pastas Android/iOS. Capacitor iOS tem etapa de build com Xcode/macOS.

Antes de duplicar: definir produto e identificadores neutros, contas/região/custos e ambientes; retirar defaults da marca do núcleo por configuração; criar dados fictícios e revisar grants/RLS/Storage com duas lojas. Reusar lógica e testes validados, sem copiar credenciais, Auth, clientes/pedidos ou arquivos privados. Marketplace/direto é decisão de gestão/provisionamento nessa etapa, não um requisito para multi-tenancy.
