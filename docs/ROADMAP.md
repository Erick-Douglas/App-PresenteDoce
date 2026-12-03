# Roadmap e pendências — Presente Doce

**Revisão de 26/11/2026 · Lançamento pelo link Web App/PWA, com escopo essencial.**  
[PRD](PRD.md) · [Design System](DESIGN_SYSTEM.md) · [Mapa](MAPA-DE-TELAS.md) · [SRS](SRS.md)

## 1. Próxima sequência

| ID            | Entrega                                                | Responsável                                  | Estado / critério                                                                    |
| ------------- | ------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------ |
| PD-DES-01     | Mapear frames e estados do lançamento                  | Design, com Erick                            | Telas 01–05 mapeadas. Vincular o frame do formulário rápido e conciliar as variantes da sacola. |
| PD-DES-02     | Revisar o recorte de interface                         | Erick e Gabriela                             | Figma indicado como fonte oficial. Validar a variante de produção e os controles fora do escopo. |
| PD-SPEC-01    | Especificar o recorte e os critérios de aceite         | Agente de specs, com Erick                   | Requisitos ativos e futuros documentados. Resolver decisões abertas da SRS. |
| PD-DEV-RET-01 | Implementar e testar o MVP em sandbox                  | Agente executor                              | Aplicar flags no frontend/backend e validar caminhos diretos. Implementar localStorage e atualização do CRM por contacto da loja. |
| PD-DEV-RET-02 | Validar candidato e decidir publicação                | Executor, Erick e Gabriela                   | Conferir checkout PWA, WhatsApp, repetição sem duplicação, isolamento por loja, Live Mode e módulos bloqueados. Registrar evidência, aceite e reversão. |

Os IDs anteriores preservam o histórico. O recorte documentado precisa de implementação e validação próprias para substituir a base publicada.

## 2. Validações operacionais mantidas

| Referência                        | O que permanece aberto                                                                   | Próxima ação / responsável                                                                                         |
| --------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| PD-GAB-06 / PD-REV-08             | Comparação da precificação real ao cêntimo, qualidade dos dados e importação da planilha | Gabriela e Erick definem amostra privada; executor documenta diferenças, prévia/importação repetível após conferir |
| PD-ADM-01 / PD-GAB-02 a 05        | Aceite no aparelho e retorno operacional de cadastro/fotos/sessão/catálogo               | Gabriela usa os fluxos reais; registrar divergências com tela, ação, resultado esperado e observado                |
| PD-REV-02 / 03 / PD-OPT / PD-CART | Design e jornada ainda sem aceite final global                                           | Incorporar na revisão Figma/SRS, preservar testes e IDs anteriores                                                 |
| PD-REV-01                         | Auth nativo/CAPTCHA/configuração remota; dependências de acesso/plano                    | Erick disponibiliza o acesso necessário quando retomado; executor verifica diff e aplica somente escopo aprovado   |

Implementações e ensaios anteriores continuam registrados; uma caixa de execução concluída não equivale a aceite operacional. A nova UI não elimina a necessidade de conferir fórmulas, dados e permissões.

## 3. Base existente, sem nova ativação

Na base e79ff700: vitrine/edição contextual, grupos grátis/pagos, carrinho por configuração, checkout/WhatsApp, encomendas, agenda/produção, financeiro, CRM, fichas/ingredientes, configurações, perfil/temas e fundação por loja. Pronta entrega está preservada em standby. Há 68 testes da base e jornadas documentadas, com limites em [TESTES](TESTES.md).

A cobertura de arquitetura e código não autoriza declarar todos os módulos aceitos, ativar cadastro de terceiros ou vender assinaturas.

## 4. Etapas posteriores

| Referência              | Frente                                               | Dependência                                                                    |
| ----------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| PD-SAS-10               | Liberação multi-loja                                 | Isolamento/relações/API/Storage revisados, recuperação e operação de terceiros |
| PD-SAS-11               | Stripe Portugal/Europa e assinaturas                 | Conta, preços/regras, checkout/portal/webhooks e testes; nada cobrado agora    |
| PD-SAS-12               | WhatsApp Business/IA/n8n                             | Provedor/canal, identidade, regras, tratamento de dados, custos e autorização  |
| Meus Pedidos            | Acesso sem senha e histórico próprio em sandbox      | Método de verificação, vínculo por cliente/loja e tratamento de contactos legados |
| Pronta entrega          | Estoque e venda imediata                             | Nova definição operacional antes de sair do standby                            |
| Distribuição nativa     | Android/iOS                                          | Build assinada, aparelho, permissões e publicação nas lojas                    |
| Pagamento de encomendas | Gateway para o consumidor                            | Escopo separado da assinatura; decisão e validação próprias                    |

[Integrações](INTEGRACOES.md) · [Segurança](SEGURANCA.md) · [Nativo](NATIVE.md)

Precificação completa, ingredientes/sub-receitas, agenda e produção avançadas, gestão de encomendas e clientes, financeiro detalhado, IA e SaaS ficam em sandbox. A evolução desses módulos usa os mesmos componentes e tokens da jornada ativa. [Limites da SRS](SRS.md#6-limites-do-sandbox-e-feature-flags)

## 5. Regra de retomada

Ler Contexto Geral vigente e o fechamento da empresa. Abrir nova entrada no Daily Log, manter IDs retomados e conferir a versão remota/local antes de editar. Usar somente frames e requisitos aprovados no lote; registrar perguntas abertas, sem preencher o parecer da liderança. A versão anterior deste roadmap permanece no histórico do GitHub.


## Retomada após o fechamento ·03/12/2026

Cabeçalho comum é o último ajuste deste lote. [Estado vigente e pendências](CABECALHO-E-FECHAMENTO-0312.md). Erick testa e envia novo comando antes de iniciar limpeza/reorganização do repositório. Integrações e validações comerciais/físicas anteriores mantêm seus estados; este fechamento não ativa módulos avançados nem declara os aceites pendentes concluídos.
