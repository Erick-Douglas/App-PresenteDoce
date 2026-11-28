# Deploy e reversão

> **Leitura em 21/11/2026.** Referência técnica da base existente. O [PRD](PRD.md) consolida o escopo atual; o novo design e comportamento serão definidos no [Figma](BRIEFING-FIGMA.md) e na [ERS/SRS](SRS.md), com aprovação. Procedimentos históricos abaixo não são instrução para reaplicar migrações ou ativar integrações. [Índice](README.md).

## Ambientes

- **GitHub.** `Erick-Douglas/App-PresenteDoce`. Pull requests geram previews, e o merge em `main` inicia o deploy de produção no projeto vinculado.
- **Vercel.** Um projeto `app-presente-doce` hospeda a [loja](https://presente-doce.vercel.app/) e o [painel](https://presente-doce.vercel.app/admin). As URLs geradas para previews ficam disponíveis para revisão com acesso à Vercel. O endereço oficial usa somente a autenticação do aplicativo para entrar no painel.
- **Supabase.** O projeto dedicado `gpwcuuqsvnsqudghkylb` guarda o catálogo, as imagens e a conta administrativa. A build de validação de 12/11/2026 e a produção usam essa mesma base para aproveitar as edições já feitas no painel. Alterações nela afetam o catálogo publicado. Para testes de escrita futuros, use dados fictícios em um ambiente separado.
- **Exclusão.** Antes de liberar a edição integrada, confira a migração `20261112124748_presente_doce_catalog_delete.sql`. Ela restringe a exclusão pela API à conta que consta na lista privada de administradores. A interface pede confirmação e compara a versão atual do registro.
- **Categorias.** Aplique `20261112184231_presente_doce_catalog_categories.sql` antes de promover a versão com criação de categorias. A migração preserva os produtos, regista as cinco categorias originais e exige uma categoria registada para cada produto. O catálogo lê os nomes publicamente e apenas o admin pode criar uma categoria. Na reversão do frontend, preserve a migração e os dados. Uma versão anterior pode omitir novas categorias da navegação.
- **Gestão do catálogo.** Aplique `20261112210021_presente_doce_catalog_management.sql` antes da versão com **Gerir catálogo** em página própria. A migração mantém os nomes dos produtos, preços e opções e adiciona IDs de categoria, posições de exibição e tópicos. As operações administrativas verificam a conta e a revisão. Depois de renomear ou transferir produtos, use uma versão de correção compatível com `orderMode` e preserve os dados já guardados.

## Configuração do frontend

Configure `VITE_CATALOG_SOURCE=supabase`, `VITE_CATALOG_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no ambiente da Vercel. A variável antiga `VITE_SUPABASE_URL` é lida como fallback para previews já configurados. Use somente a chave publicável do projeto correto. A autorização de escrita fica no Supabase, com RLS no catálogo e no Storage.

## Recuperação de senha

1. Em **Supabase → Authentication → URL Configuration**, adicione `https://presente-doce.vercel.app/admin?recuperar=1` às URLs permitidas.
2. Confirme que o e-mail de recuperação usa o endereço de confirmação do Supabase e que o destino é o domínio oficial. Ative `VITE_DIRECT_RECOVERY=true` em produção na Vercel e gere a nova build para apresentar a instrução de abrir o botão do e-mail. Durante a configuração, a loja oferece **Usar link manualmente** após o pedido.
3. Valide com conta de teste o retorno para a loja e a mensagem de link expirado. A aplicação remove o fragmento da barra de endereço, mantém a sessão de recuperação em memória e verifica a permissão de administrador antes de alterar a senha. [Recuperação do Supabase](https://supabase.com/docs/guides/auth/passwords#resetting-a-password) · [URLs permitidas](https://supabase.com/docs/guides/auth/redirect-urls)

## Proteção do login

- Em **Authentication → Sign In / Providers** no Supabase, desative **Allow new users to sign up** enquanto o acesso for administrativo. Na revisão de 12/11/2026, a API pública indicou que o cadastro estava habilitado e os logins anônimos estavam desativados. A lista privada de administradores restringe alterações de catálogo e upload. [Configuração do Supabase](https://supabase.com/docs/guides/auth/general-configuration)
- Confira **Authentication → Rate Limits**. O limite do endpoint de token abrange senha e renovação de sessão e é aplicado por IP. A configuração preparada define 30 entradas em cinco minutos por IP e 150 renovações no mesmo intervalo. Valores efetivos precisam de leitura/diff administrativo; não deduzir pela presença do arquivo local. O aplicativo impede submissões simultâneas e usa `Retry-After` em respostas `429`. [Limites do Supabase](https://supabase.com/docs/guides/auth/rate-limits)
- Para ativar Turnstile, crie um widget no Cloudflare com o hostname oficial, coloque a chave pública em `VITE_TURNSTILE_SITE_KEY` na Vercel e valide a build em um ambiente de teste. Depois, habilite CAPTCHA no Supabase Auth com o segredo do widget e confirme login e recuperação. A chave secreta fica no Supabase. Verifique também a rejeição de um pedido sem verificação em ambiente isolado. Em caso de reversão, desative o requisito no Supabase antes de publicar uma build sem o widget. [CAPTCHA no Supabase](https://supabase.com/docs/guides/auth/auth-captcha) · [Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)
- Revise logs agregados de falhas, `429` e indisponibilidade. A mitigação automática da Vercel cobre o domínio da loja. Os pedidos de senha vão direto ao Supabase. MFA administrativo, verificação de senhas vazadas conforme o plano e recuperação com URL oficial devem entrar na validação anterior ao piloto pago. [DDoS na Vercel](https://vercel.com/docs/vercel-firewall/ddos-mitigation) · [Segurança de senhas](https://supabase.com/docs/guides/auth/password-security)

## Publicação

1. Confirme o repositório, a branch e o projeto Vercel. Identifique o deploy ativo e a versão de retorno.
2. Abra o pull request e confira a build do commit que será publicado. O comando de build executa TypeScript, testes, leitura anônima das APIs de produtos e categorias e Vite. O teste de conexão falha quando produção está sem catálogo Supabase ou quando alguma API não responde como esperado.
3. Faça merge para `main` quando o preview estiver validado. Aguarde o deploy de produção ficar `READY` e confira o domínio oficial.
4. Abra a loja em uma sessão anônima e confira um produto publicado. Use **Menu → Entrar** e confira os controles de gestão na mesma loja. Valide edição direta, criação, rascunhos, exclusão e saída com produtos fictícios em um ambiente de teste. Confira também o atalho `/admin` e o checkout com dados fictícios.
5. Registre o commit, o deploy, a verificação e qualquer pendência no Daily Log.

## Reversão

- A versão anterior à aplicação do manual da marca corresponde ao commit `eec937d`. [Deploy anterior](https://vercel.com/erick-douglas-projects-c8717cab/app-presente-doce/AFBMDLrngzJP4itZGvU9qTrF3gGY)
- Em caso de problema de frontend, faça rollback para a última versão estável no mesmo projeto Vercel. Confirme que o domínio oficial serve o deploy esperado.
- Preserve as edições do Supabase durante a reversão de frontend. Aplique migrações de dados em uma operação separada, com cópia de recuperação e aceite próprio. As versões aplicadas estão em `supabase/migrations`.

## Entrega operacional de 20/11/2026

Aplique as quatro migrações de 20/11 em ordem antes de publicar esta versão. Elas normalizam caminhos de fotografias para WebP/JPEG, mantêm as permissões administrativas no Storage e criam pricing_recipes com RLS e controle de versão. Os arquivos correspondem às versões aplicadas no projeto. A última migração normaliza a restrição de imagem de forma explícita.

Confira restauração e renovação do login, opção sem persistência, recuperação com sessão guardada e saída. Valide fotografia válida, erro e nova tentativa, gravação da ficha e confirmação do preço com dados fictícios. Os dados da planilha não fazem parte da build.

Para reverter o frontend, use o deploy anterior. Preserve a tabela e as fichas já guardadas; o frontend anterior apenas não mostra o recurso. Não reverta as permissões ou os formatos de imagem sem conferir os caminhos guardados, porque fotografias JPEG passam a ser válidas. [Fichas e migração](PRECIFICACAO.md) · [Builds nativas](NATIVE.md).

## Plataforma por loja · 20/11/2026

Use todas as migrações versionadas, incluindo fundação de lojas, operações, precisão de fichas e limite de upload. Publique store-api a partir de supabase/functions/store-api, com deno.json e autenticação própria (verify_jwt=false porque também atende checkout público). O runtime injeta SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY; nunca copie essas credenciais para o frontend. A gestão usa store_members e entitlements. O legado catalog_admins não concede novas associações.

Confirme as rotas /lojas/:slug e /criar-loja no Vercel. Mantenha VITE_ENABLE_ONBOARDING=false e bloqueio no banco (presente_doce_private.platform_config.onboarding_enabled=false) até a etapa comercial. Stripe e WhatsApp Business não estão ativos. Reverter o frontend não desfaz migração ou pedidos; preserve dados novos. [Operação e recuperação](IMPLEMENTACAO.md) · [Conexões futuras](INTEGRACOES.md).

## Revisão de 21/11/2026

A migração 20261121013240_finance_corrections_and_simple_orders.sql e store-api versão 5 antecedem o frontend desta revisão. O arquivo SQL corresponde ao conteúdo aplicado; não reaplicar sob outro timestamp. A reversão da UI preserva histórico financeiro, campos de anulação e novos pedidos.

A configuração Auth é parcial em supabase/config.jsonc e exige CLI 3.1+ autenticada. Conferir supabase config diff --remote=gpwcuuqsvnsqudghkylb antes de push; aplicar somente se o diff corresponde à política descrita em SEGURANCA.md. A presença do arquivo no Git não ativa as configurações hospedadas. Nunca fazer config pull com segredos para depois publicar o arquivo sem sanitização.

O gateway api/store.ts depende das mesmas variáveis públicas já presentes em Production e Preview: VITE_CATALOG_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. Validar POST sem sessão (401) e corpo excessivo (413) na função publicada; não registrar corpo, JWT ou dados de clientes. Não requer credencial privilegiada nova.


## Implantação de grupos e entrega agendada

Aplicar as migrações 20261121132314 e 20261121132356, publicar store-api v6 e o frontend. Só depois ativar na loja piloto preorder_only=true, min_notice_hours=48 e lead_days=2, incrementando a versão de store_settings. Não alterar preço, stock ou modalidades guardadas dos produtos. Uma reversão a checkout sem hora exige rever primeiro essa política. [Especificação](GRUPOS-E-ENCOMENDAS.md).


## Referência vigente para a retomada · 21/11/2026

Base funcional PR #27/main e79ff700e168527f28f9b5534e9de91e42e2ad3a, produção dpl_3ExJx8YJaGD3SDeFbDddUS69xgLz. Autorização atual por store_members e direito de loja; a antiga lista catalog_admins é legado. Migrações até 20261121173213_checkout_customer_birth_date e Edge store-api v7. Não repetir comandos de migração históricos sem verificar o estado remoto. A consolidação documental de encerramento altera somente Markdown; referências de produção deste parágrafo correspondem à última entrega funcional, não ao hash futuro dos documentos.


## MVP PD-2811

O Preview usa apenas as variáveis de teste próprias da branch. Quando elas estão ausentes, a Vitrine usa o catálogo de demonstração e o gateway fica indisponível. A produção conserva as variáveis e o domínio existentes.

A promoção requer a migração aditiva de identidade, armazenamento e exposição do MVP, seguida do release da função Edge e do frontend. A função mantém a ação anterior de checkout durante a troca. Conferir o Auth para cadastro confirmado e recuperação com código, com envio a compradores. O ensaio remoto da rodada é em leitura.

Se for necessário reverter, restaurar o deploy anterior da Vercel e a versão anterior de store-api. Preservar vínculos, pedidos e fotos. Para restaurar temporariamente módulos legados no banco, a configuração privada sandbox_mode volta a verdadeiro por mudança operacional explícita. Nenhuma reversão exige apagar dados.
