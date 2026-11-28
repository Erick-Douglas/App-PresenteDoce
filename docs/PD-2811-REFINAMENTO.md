# Refinamento de interface · 28/11/2026

Autor: executor do app. Origem: correções diretas de Erick após PRs 30/31. Base: main 587a6706. React/Vite e infraestrutura existente preservados.

## Critérios aplicados

- Avatar anónimo abre Login diretamente. Autenticado: botão inativo, fotografia preservada quando disponível; sem tela de aparência.
- Login com marca, formulário e ações do PNG. Manter conectado e recuperação por código permanecem. Google e Apple desativados com informação de indisponibilidade, por decisão de Erick.
- Criar conta abre nome, WhatsApp, e-mail, nascimento opcional, morada e senha. Confirmação por e-mail preservada. Contatos são metadados de apresentação da própria conta; nunca concedem permissões. Nascimento fica no rascunho da compra e CRM privado ao gravar o pedido, fora do Auth/JWT. Persistência de nascimento como perfil independente de compra ainda pertence à etapa de conta completa.
- Em 28/11 Erick confirmou ausência de SMTP e determinou preparar sua conexão para a próxima etapa. VITE_CUSTOMER_SIGNUP permanece desligada em produção: formulário disponível para consulta, confirmação indisponível; checkout convidado continua. O ensaio de cadastro usa somente Auth simulado e banco isolado.
- Sacola única de 56 × 56 px no canto inferior direito, com contador, nome acessível e feedback. Sem botão no topo, sem barra longa duplicada. No Live Mode fica acima da navegação inferior. Respeita movimento reduzido.
- Tokens centrais em tokens.css: espaçamento de categorias 16 px e grid 8 px em ambos os eixos. Mesma estrutura de catálogo para visitante/equipe. Removido A partir de.
- Saudação 48 px em Great Vibes nas duas vistas. Edição SquarePen 28 px sem fundo, borda, sombra ou desfoque. Área de toque 44 px.
- Atalhos inferiores na ordem Vitrine, Agenda, Financeiro, Clientes; selecionado bordô. Últimos três permanecem bloqueados conforme o recorte MVP, sem liberar endpoints ou políticas de dados. Encomendas continua no menu da equipe. Atalhos de gestão somente para administrador verificado.
- PageHeader compartilhado: voltar à esquerda, título 20 px central, menu à direita. Aplicado em detalhe, sacola/checkout, módulos, catálogo, categorias, favoritos e contatos/sobre.
- Topo da ficha reduzido de 280 × 250 px para foto de até 240 × 186 px. Ajuste adicional em ecrãs baixos. Tópicos sem duplo padding, com mesma largura da descrição; regra de obrigatoriedade continua acessível e validada, sem badge visível. Observações depois dos tópicos para não deslocar a escolha inicial.
- Produtos com regras legadas usam o mesmo componente de etapas, traduzindo escolhas para os campos anteriores. Não migra preços/opções nem transforma dados reais.

## Validação

Testes: tests/ui-2811-refinements.mjs e tests/mvp-2811-journey.mjs, Chromium + Edge + PostgreSQL descartável; Auth/Storage simulados. As referências PNG privadas não entram no pacote publicado.

Medições: 320/393/768/1440 px, 16 px entre heading/card/próxima categoria, grid 8 px, sem overflow horizontal. Live Mode: saudação 48 px e ícone 28 px. A 393 × 844, topo do detalhe 352 px (42%); tópicos e descrição 329 px. Capturas privadas no cache de evidências da execução.

Cadastro fictício confirma código, mantém sessão e contato; nascimento ausente do Auth. Comprador sem navegação de equipe. Compra convidada, cadastro no checkout fictício, personalizações independentes, referências, idempotência e fila com autorização são repetidos na jornada completa. Sem pedidos, e-mails, cadastros ou WhatsApp de teste em produção.

## Ativação futura de contas

Configurar SMTP e domínio remetente no Supabase; confirmar origem/site URL e redirects, modelo de confirmação (código ou link), envio/reenvio/expiração e recuperação com destinos de teste. Validar política de senha e limite/CAPTCHA existentes. Só então habilitar VITE_CUSTOMER_SIGNUP no ambiente aprovado. Não desligar a confirmação de e-mail para contornar envio.

Completar perfil privado do comprador (incluindo nascimento independente de pedido) antes de tratar a conta como módulo completo. Google/Apple exigem os próprios aplicativos OAuth e configuração; não habilitar apenas por botão. Módulos avançados exigem liberação conjunta de frontend/API/banco em lote específico.

[Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple)

A publicação desta rodada não equivale a aceite visual/operacional. Reversão da UI: release anterior main 587a6706. Sem migração de banco nesta rodada.

