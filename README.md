# Presente Doce · Piloto

Web App/PWA de catálogo e encomendas para confeitaria artesanal. O visitante escolhe produtos e personalizações, seleciona os itens da sacola e envia uma solicitação estruturada para o WhatsApp. Gabriela gere a vitrine na mesma interface, por Live Mode autenticado.

**Direção de 03/12/2026:** enxugar e estruturar este piloto; só depois duplicar para o Protótipo 01. Ainda não é um SaaS comercial lançado nem um aplicativo publicado nas lojas.

[Aplicativo](https://presente-doce.vercel.app/) · [PRD: produto e etapas](docs/PRD.md) · [SRS: comportamento](docs/SRS.md) · [Arquitetura, segurança e operação](docs/ARCHITECTURE.md) · [Design System](docs/DESIGN_SYSTEM.md) · [Changelog](CHANGELOG.md)

## O que está disponível

- Vitrine, categorias, detalhes, grupos de escolha gratuitos/pagos e referências opcionais privadas.
- Sacola por configuração, seleção parcial, quantidades e checkout direto ao WhatsApp.
- Login da equipa, recuperação e Live Mode; edição de produtos, categorias, tópicos, ordenação e textos.
- Fila mínima das solicitações enviadas. Encomenda recebida continua pendente de confirmação da confeitaria.

Precificação completa, ingredientes/sub-receitas, agenda, financeiro, CRM, pronta entrega e configurações avançadas permanecem no código para evolução em sandbox. Assinaturas Stripe, onboarding comercial, cadastro público e distribuição Android/iOS não estão lançados. Estados e dependências estão no PRD; esconder um menu não substitui a autorização do servidor.

## Stack e arquivos

React 19 + TypeScript + Vite 6; PostgreSQL, Auth, Storage e Edge Functions do Supabase; GitHub e Vercel. Capacitor é a base de empacotamento futuro para Android/iOS. React/Vite foi mantido por decisão de Erick.

    src/
      components/       Componentes compartilhados da vitrine e da gestão
      design-system/    Tokens, tipografia, componentes e cabeçalho comum
      features/         Conta, aparência, catálogo, sacola, checkout, plataforma e precificação
      pages/            Telas; modules/ contém os módulos de gestão
    api/store.ts        Entrada Vercel com limites e encaminhamento
    server/             Gateway da entrada Vercel
    supabase/
      migrations/       Histórico aplicado; não apagar/reordenar
      functions/        API com autorização e regras do servidor
      config.jsonc      Configuração Auth declarativa; não se aplica sozinha
    public/             Ativos públicos, fontes e manifesto PWA
    resources/          Ícone-fonte do aplicativo nativo
    android/ e ios/     Projetos nativos; bundles gerados ficam ignorados
    scripts/            Verificações e sandbox local
    tests/              Regressões de regra, banco, API e navegador
    docs/               PRD, SRS, ARCHITECTURE e DESIGN_SYSTEM

Esta pasta é a cópia de desenvolvimento do mesmo código versionado no GitHub. node_modules, dist, credenciais locais e bundles nativos são gerados/ignorados; não são outros produtos ou repositórios para manter manualmente.

## Rodar e verificar

Requisitos: Node.js 24 e npm. Instalar dependências com npm ci. Copiar .env.example para .env.local e preencher somente URL/chave pública do projeto de desenvolvimento. Usar VITE_CATALOG_SOURCE=static para demonstração sem Supabase; os dados locais não substituem o catálogo hospedado.

    npm run dev
    npm run lint
    npm run check:server
    npm run check:docs
    npm run check:catalog
    npm test
    npm run build

lint inclui identificadores não utilizados. check:docs verifica as fontes vigentes e links locais. A Vercel executa esses checks antes da build. Para ensaios isolados de navegador: npm run sandbox:mvp; veja como executar as jornadas na [arquitetura](docs/ARCHITECTURE.md#verificacao).

## Ambientes, publicação e recuperação

Produção: repositório Erick-Douglas/App-PresenteDoce, Vercel app-presente-doce, domínio presente-doce.vercel.app e Supabase Presente Doce na região eu-west-1. O projeto Supabase atual é administrado pela integração Vercel Marketplace; isso trata provisionamento/cobrança e não define o isolamento das lojas.

Partir do main, criar branch/PR, testar com dados fictícios isolados e conferir Preview antes de integrar. Testes públicos não enviam encomendas fictícias, fotos ou mensagens à operação. Preview é um destino de publicação e pode compartilhar serviços: confirmar o ambiente antes de escrever. Publicação, teste e aceite visual/operacional são registros distintos.

[Changelog](CHANGELOG.md) identifica a base anterior à limpeza e as entregas. Reverter pelo commit/deployment aprovado; alterações de banco têm recuperação própria. Nenhum segredo vai para VITE_*, Git, logs ou documentos. Manter migrações aplicadas e testes de isolamento/preços/idempotência.

## Documentação e continuidade

Os quatro documentos em docs são a fonte vigente, sem instruções conflitantes por data. O changelog guarda a evolução; documentos substituídos continuam na [versão anterior à limpeza](https://github.com/Erick-Douglas/App-PresenteDoce/tree/d2c16161249aa9ee6b753265c0e1c2c57d811976/docs). Daily Log, regras da empresa e evidências privadas ficam fora do repositório, no diretório de gestão da Presente Doce.

Para alterar interface, conferir primeiro o frame/regra aprovada e um componente no tamanho de referência. Para duplicar o piloto no futuro: definir nome, contas, ambientes, segredos próprios e dados de demonstração; nunca copiar usuários, pedidos ou credenciais de produção por padrão. Esta limpeza não cria o Protótipo 01.
