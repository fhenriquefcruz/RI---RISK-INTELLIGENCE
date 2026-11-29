# RI — Risk Intelligence

Protótipo funcional para gestão de riscos corporativos, em português. HTML, CSS e JavaScript nativos, sem dependências de execução ou etapa de build.

## Executar

Requer Node.js 20+. Não precisa instalar dependências.

```sh
npm run dev
```

Acesse http://localhost:3000. Sirva a pasta `dist` por HTTP; abrir o HTML diretamente pelo sistema de arquivos não é suportado devido aos módulos JavaScript. Em hospedagens públicas, use HTTPS.

```sh
npm run check
npm test
```

## Fluxos disponíveis

- Painel com riscos ativos, críticos, monitorados e ações vencidas.
- Matriz 5 × 5 clicável e lista de riscos com busca e filtros.
- Cadastro, edição e exclusão de riscos, com área, categoria, responsável e status.
- Ações vinculadas aos riscos, com responsável, prazo e conclusão/reabertura.
- Persistência no `localStorage` e exportação JSON. A exportação é uma cópia externa; a interface ainda não importa arquivos.
- Dados fictícios carregados somente na primeira visita. Excluir todos os riscos mantém a base vazia após recarregar.

## Metodologia inicial

Exposição = probabilidade × impacto, ambas de 1 a 5. Baixo: 1–4; moderado: 5–9; alto: 10–16; crítico: 17–25. As faixas são orientativas e precisam ser calibradas à metodologia e ao apetite a risco da organização. A avaliação é inicial; ainda não há distinção entre risco inerente e residual.

Riscos encerrados saem dos indicadores de exposição e da matriz. Suas ações pendentes continuam na lista e no contador de vencidas. Uma ação vence no dia seguinte ao prazo, usando a data local do navegador.

## Limites do protótipo

Os registros são locais ao navegador e à origem utilizada; não há banco de dados, autenticação, sincronização entre pessoas, controle de acesso ou trilha de auditoria. Não usar como registro oficial de riscos. Não inserir dados corporativos confidenciais nesta demonstração. A troca de origem ou limpeza do navegador não transporta os registros; exporte uma cópia quando necessário. Fontes do Google são opcionais e possuem alternativas locais.

O armazenamento inválido ou indisponível bloqueia gravações para preservar dados existentes. Alterações em outra aba bloqueiam novas gravações até recarregar a página.

## Próximas evoluções sugeridas

Persistência compartilhada e acesso por perfis; avaliação de controles, risco inerente e residual; histórico de alterações; metodologia configurável; importação de dados e relatórios.
