# PRD · Presente Doce

**Vigente em 03/12/2026 · Europe/Lisbon.** Direção: Erick. Operação: Gabriela. Execução técnica: agente do app. Este documento descreve o produto atual e a evolução aprovada; publicação não equivale a aceite final.

[README](../README.md) · [SRS](SRS.md) · [Arquitetura](ARCHITECTURE.md) · [Design System](DESIGN_SYSTEM.md) · [Changelog](../CHANGELOG.md)

## Produto e objetivo

Catálogo digital transacional/PWA de encomendas para confeitaria artesanal, com personalização e checkout assistido pelo WhatsApp. A Presente Doce é a loja piloto de uma futura plataforma SaaS vertical B2B multi-loja. O objetivo imediato é permitir que Gabriela mantenha produtos/categorias e receba solicitações pelo celular, sem depender de alterações técnicas em cada venda.

Públicos: comprador visitante, equipa da loja e, futuramente, outros estabelecimentos assinantes. Não confundir assinatura da plataforma com pagamento das encomendas: são produtos e integrações distintos.

## Direção desta etapa

Continuar no piloto existente. Organizar código, documentação e infraestrutura conhecida; manter o que funciona e o que sustenta recursos futuros. Duplicar para o Protótipo 01 somente após novo comando de Erick. Não há migração para Next.js, novo repositório, novo banco ou lançamento comercial nesta etapa.

## Escopo e estados

| Frente | Situação vigente | Dependência de evolução |
| --- | --- | --- |
| Vitrine e compra visitante | Ativa: entrada na vitrine, categorias, detalhe, escolhas, referências, sacola e checkout | Aceite visual/operacional e teste físico contínuos |
| Gestão do catálogo | Ativa: Live Mode, produtos/categorias/grupos/ordenação/textos e fila mínima | Operação real de Gabriela com retorno por fluxo |
| Conta da equipa | Login por e-mail, sessão persistida e recuperação | Segurança continua no backend; não conceder papel pelo formulário |
| Cadastro de compradores | Preparado, desativado publicamente | SMTP, confirmação e validação de envio/privacidade |
| Google/Apple | Indisponíveis por decisão de Erick | Aplicativos OAuth e configuração dos provedores |
| Precificação, ingredientes, sub-receitas | Código/migrações preservados; sandbox | Validar planilha ao cêntimo e dados comerciais antes de importar |
| Agenda/produção, financeiro, CRM e configurações avançadas | Sandbox; não reativar em produção só por existirem | Especificação, ensaios e aceite por módulo |
| Pronta entrega/estoque do dia | Standby | Nova decisão operacional |
| Multi-loja e planos | Fundação técnica existente; sem venda de assinaturas | Isolamento completo e onboarding comercial aceitos |
| Stripe | Portugal/Europa escolhida; cobrança não ativa | Conta, preços, regras, portal e webhooks testados |
| WhatsApp Business API/n8n/IA | Sem provedor; futuro | Canal, consentimentos, custos e autorização |
| Android/iOS | Projetos Capacitor preservados; não publicados | Sessão segura, builds assinadas, aparelhos e regras das lojas |

## Regras de negócio atuais

- Operação atual por encomenda. O checkout MVP aceita data/hora futura, sem bloqueio geral de48h; prazos específicos por produto aguardam definição. Pedido é solicitação pendente, sujeito a confirmação, capacidade e disponibilidade do servidor. Não reintroduzir o bloqueio geral por causa de documentos antigos.
- Produtos simples ou personalizados. Grupos podem ser herdados da categoria ou próprios do produto; opções gratuitas/pagas e limites explícitos. Um único grupo base obrigatório de escolha única define o preço absoluto do tamanho; outros grupos acrescentam. Sem grupo base, preservar a regra aditiva legada.
- Preço unitário = tamanho ou preço-base + extras; total da linha = unitário × quantidade. O servidor é a autoridade e recusa valores/configurações divergentes; compras antigas preservam seu snapshot.
- Configurações diferentes do mesmo produto geram linhas diferentes. Editar altera somente a linha escolhida, sem perder referências ou escolhas; criar outra personalização continua possível.
- O comprador seleciona todos ou alguns itens da sacola. Subtotal, checkout e pedido incluem somente os selecionados. Após sucesso, remover apenas quantidades compradas e preservar os demais itens. Falha de resposta não deve criar encomenda duplicada.
- Entrega exige morada estruturada; recolha mostra endereço da loja. Ambas pedem data/hora. Dados do comprador: nome e WhatsApp obrigatórios, nascimento opcional. Forma de pagamento é uma preferência informada, sem cobrança integrada nesta fase.
- Referências opcionais: detalhes e até duas fotos privadas por produto habilitado. Mostrar miniaturas e resumos; acesso aos originais depende de autorização. A mensagem WhatsApp informa os detalhes/contagem, sem publicar arquivos privados.
- Finalizar valida e grava antes de abrir o WhatsApp. Não perguntar sobre criar conta nem apresentar recibo intermediário. O cliente confirma o envio no WhatsApp; abrir a mensagem não comprova pagamento ou confirmação da confeitaria.

## Experiência e gestão

A mesma vitrine atende visitante e equipa. A sessão com associação válida na loja habilita controles contextuais e os módulos autorizados; pré-visualizar como cliente oculta os controles sem trocar identidade. Avatar abre Login; menu à direita. Todas as páginas compartilham TopHeader. Home começa em Todos, com categorias/produtos; não há busca nesta fase.

Fotos e informações comerciais têm destaque; tokens e componentes comuns definem a UI. Figma UI-App-Confeit e PNGs privados aprovados são referência; Coffee orienta a composição compacta e Gestly a hierarquia de gestão. Regras detalhadas de ações/estados estão na SRS, sem depender de instruções históricas por rodada.

## Próximas etapas e critérios

1. Erick/Gabriela validam o piloto publicado; registrar divergências com tela, ação, esperado e observado.
2. Conferir precificação com planilha real e amostra privada antes de importação (PD-GAB-06/PD-REV-08). Preservar o aceite no aparelho de catálogo/fotos/sessão (PD-ADM-01).
3. Definir o lote de duplicação: nome neutro, ambiente isolado, configuração de marca e dados fictícios. A organização Supabase agrupa projetos; cada loja do SaaS será um tenant dentro do projeto do produto, não uma organização Supabase para cada assinante.
4. Implementar onboarding/assinaturas e módulos por prioridades aprovadas. Homologar duas lojas e acessos adversariais antes de liberar terceiros.
5. Só então distribuir o app nativo conforme decisões comerciais e requisitos das lojas.

Aceite de qualquer etapa exige requisito/versão, teste de regra e permissão, revisão visual e validação operacional próprias. Teste em Chromium e emulação não substituem Safari/iPhone físico. Não declarar todo o roadmap concluído porque existe código em sandbox.
