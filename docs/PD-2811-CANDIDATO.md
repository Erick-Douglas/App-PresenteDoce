# Presente Doce · PD-2811-rc.1

Candidato local de revisão do MVP de 28/11/2026. A publicação depende de aceite da liderança por ID e liberação de Erick.

## Abrir o candidato

Na pasta do app, execute:

```text
node scripts/serve-mvp-sandbox.mjs
```

Abra [Home no sandbox local](http://127.0.0.1:4181/#welcome). A entrada direta no catálogo é [Vitrine](http://127.0.0.1:4181/#home). A [fila da equipe](http://127.0.0.1:4181/#orders) fica disponível depois de entrar com a conta de teste. O servidor escuta no loopback e a base de ensaio é recriada quando o processo reinicia. O número do WhatsApp é fictício. O candidato inclui apenas produtos, dados e contas de revisão na base local. O build destinado a um ambiente hospedado deve usar as variáveis desse ambiente.

| Acesso de teste | Dados |
| --- | --- |
| Equipe | `equipa@example.test` |
| Comprador existente | `comprador@example.test` |
| Palavra-passe das duas contas | `PresenteDoceTeste2026` |
| Cadastro | Qualquer e-mail fictício novo em `example.test` e código local `412638` |
| Recuperação | Código local `731420` |

Os códigos acima são valores fixos do simulador e destinam-se só ao ambiente local. A camada de teste combina Chromium, o mesmo handler de produção e PostgreSQL descartável (PGlite). Os serviços de autenticação, armazenamento e abertura de WhatsApp usam respostas de teste. A política da máquina bloqueou a requisição de loopback dentro da sessão de execução, por isso o Chromium foi testado com o build servido por interceptação local.

## Reproduzir as verificações

```text
npm run lint
npm run check:server
npm test
node tests/mvp-2811-journey.mjs
```

A jornada Chromium usa Chrome local e Playwright do ambiente Codex. O comando do sandbox gera primeiro o build de fixture que ela consome. A receção por referência, as escolhas por etapas e o upload fictício são reproduzíveis no sandbox. Os testes da base usam migrações reais e dados fictícios.

## Revisão e promoção

- Comparar as capturas a 393 px e em desktop. Erick valida a identidade, as diferenças de composição e os estados de checkout e OTP. Gabriela valida a fila, a confirmação e a leitura de referências por item.
- Preparar um Supabase de teste separado. Aplicar a migração aditiva, configurar cadastro com confirmação por código e um destino de e-mail de teste, e observar a entrega, expiração, reenvio e recuperação. Validar URLs assinadas, regras do bucket privado e retorno dos dois modos de compra. A configuração Auth versionada nesta base ainda tem o cadastro desabilitado. Ativar cadastro somente após definir o ambiente e os modelos de e-mail.
- Para ensaiar módulos avançados num ambiente de desenvolvimento, habilitar as três configurações nesse ambiente. São `VITE_SANDBOX_MODE=true` no build, `SANDBOX_MODE=true` na função Edge e `sandbox_mode=true` em `presente_doce_private.platform_config`. O candidato de lançamento foi testado com as três desativadas.
- Antes de promover, conferir a migração num clone de teste e guardar o deploy web e a versão da função Edge em uso. Se houver regressão após autorização e promoção, reverter o deploy web e a função Edge juntos. A migração muda as regras de acesso e o retorno do RPC da fila, portanto a reversão do comportamento do banco também deve ser ensaiada no clone e restaurar as políticas e rotinas anteriores de forma aditiva. Preservar os novos pedidos, vínculos e fotos. No sandbox local, encerrar o processo descarta o banco em memória.
- Só retirar o bloqueio de publicação após o parecer da liderança e a liberação de Erick. Meus Pedidos, login social, cupom e seleção parcial pertencem a outros lotes.

[Daily Log](<../../../Daily Log - Empresas - Presente Doce.md#developer--mvp-web-da-presente-doce--28112026>) · [Design System](<../../../Design System - Empresas - Presente Doce.md#direção-do-app--28112026>) · [Comparativo](<../../Evidências PD-2811/PD-2811-comparativo.png>)
