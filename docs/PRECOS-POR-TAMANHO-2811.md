# Preço por tamanho e acréscimos · 28/11/2026

Decisão de Erick: **Tamanho define o preço completo do bolo**. Mini (800g) = 19,90 €; Pequeno (1,5kg) = 45,00 €. Massa/recheios e demais grupos acrescentam seus valores sobre o tamanho escolhido. Exemplo: 45 + 2 + 3 = 50 €; duas unidades = 100 €.

## Regra e administração
Um grupo pode ter pricing=base; os demais usam pricing=extra ou ausência dessa propriedade (compatibilidade aditiva). Apenas um grupo base é permitido, com uma escolha obrigatória. Seus valores representam preços absolutos por unidade. A primeira opção base é pré-selecionada e define o preço inicial da vitrine; clicar novamente nessa opção não a desmarca. Trocar tamanho substitui o preço, sem acumular tamanhos. O campo numérico extraCents é preservado no formato persistido por compatibilidade, mas seu significado é determinado pelo grupo.

O editor mostra Define o preço do produto ou Acrescenta ao preço. Valores do primeiro modo são identificados como Preço, sem +. O preço da vitrine fica derivado da primeira opção e não depende de um segundo preço manual. Tamanhos legados convertidos pelo editor mantêm valores absolutos e os limites de sabores existentes.

## Cálculo e dados
Cliente e PostgreSQL usam a mesma separação: preço do tamanho escolhido + soma de extras, multiplicados pela quantidade. O servidor revalida IDs/limites, obtém valores do catálogo e rejeita expected_unit_cents divergente. Não aceita preço enviado pelo comprador como autoridade.

A migração 20261128213136 atualiza funções existentes de validação, resolução, sincronização e criação de pedido sem ampliar grants, alterar RLS ou expor novos endpoints. Preço da vitrine e variants são sincronizados com a primeira opção/grupo base, também na herança de categoria. Valores monetários derivados são arredondados a duas casas exigidas pelo catálogo.

Correção de dados limitada a bt-1 da loja piloto: marca o grupo de tamanho já identificado como base, mantendo IDs/opções, e deriva 19,90/45/65/85 dos valores existentes. A correção tem precondições de identificação/preço, para não sobrescrever alterações concorrentes inesperadas. Não recalcula pedidos históricos ou suas fotografias de preço. Outros grupos existentes continuam aditivos até configuração explícita. Sacolas antigas com valores desatualizados são rejeitadas pelo servidor e devem ser revistas pelo botão Editar.

## Critérios e testes
- Mini mantém 19,90 ao clicar; Pequeno muda para 45.
- Massa +2 e recheio +3 geram 50; duas unidades geram 100.
- Editor salva Pequeno=48 na fixture sem somar novamente 19,90 e sem alterar o pedido histórico.
- Preço adulterado, mais de um tamanho, múltiplos grupos base e grupo base opcional são recusados.
- Mudança de categoria atualiza preço da vitrine/variants; snapshots de pedidos permanecem.
- Migração ensaiada com os dados específicos conhecidos e preservação dos IDs.

73 testes Node/SQL, tipos cliente/servidor, build e quatro jornadas isoladas dão suporte à entrega. Auth/Storage simulados e WhatsApp interceptado; sem pedidos/uploads/mensagens reais para QA. A conferência pública é somente leitura, incluindo troca de opções no navegador sem finalizar pedido. Publicação e aceite da liderança são estados separados.

Reversão exige compatibilizar cliente/backend e dados com a regra base; não basta voltar a um frontend que soma todos os campos. Preservar migração/histórico e pedidos reais. Contratos de referências/busca/compra direta continuam válidos.

Histórico de publicação: a CLI gerou inicialmente 20261128211607. Como a conexão direta da rede não suporta IPv6, a aplicação usou o conector Supabase, que registrou a versão 20261128213136 (nome no histórico: 20261128211607_option_group_base_pricing). O arquivo local foi renomeado para a versão efetiva; seu SQL permanece idêntico. Não reaplicar a correção como migração pendente.
