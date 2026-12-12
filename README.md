> **Branch G02:** fontes de personagens/animação atualizadas sobre a S08. O `index.html` ainda é a distribuição anterior. Execute `python3 tools/build.py` localmente antes de abrir o jogo. Nenhum teste/build foi executado nesta entrega. Escopo, limites e homologação: [docs/G02.md](docs/G02.md).

# OUTLAND — G01 Graphics Foundation

Fundação gráfica sobre a versão 0.20.0, sem novas mecânicas. Abra `index.html` offline. Para editar, altere as fontes em `engine/` e execute `python3 tools/build.py`; não edite o HTML gerado diretamente.

Veja [escopo, arquivos, execução e limitações](docs/G01.md) e [evidências de validação](docs/G01-validation.txt). Esta branch não foi homologada em GPU Android; não declara ganhos de FPS.

---

# OUTLAND 0.20.0 — SETTLEMENTS

One World Software. Incremento sobre 0.19.0, sem novas dependências ou serviços pagos.

## Executar
Abra `index.html` no navegador ou sirva a pasta com `python3 -m http.server 8080`. O HTML independente é idêntico ao index do pacote. Exporte a partida antes da atualização. Saves antigos mantêm o formato v1; não carregue saves com itens novos nas versões anteriores.

## Edição de construções
- Diário > Editar construções próximas (B no PC). Aproxime-se a até 5 m de uma estrutura acessível, desmonte do cavalo.
- Mover/girar abre o modo de prévia anterior. O objeto original permanece até confirmar. A nova posição deve respeitar as regras de construção (alcance de 12 m, terreno, colisões, proteção regional). ID e estado preservados; sem consumir outro item. Cancelar mantém a posição original.
- Recolher devolve exatamente um item de estrutura, não os ingredientes. Baús precisam estar vazios e canteiros sem cultivo. Estruturas vinculadas a trabalhador são protegidas; dispense o trabalhador no painel antes de editar. A dispensa exige confirmação e não devolve seu custo de contratação. Estoques e plantações não são apagados.
- Portão: 5 madeira + 1 pedra. Encaixe em grade, rotação 90 graus, aberto/fechado por toque ou F perto da estrutura. A passagem central fica livre quando aberto; folhas e postes possuem colisões. Bloqueia fechamento sobre personagens/animais. Estado persistente.

## Novas profissões
- Posto de lenhador: 6 madeira + 2 pedra. Posto de mineração: 4 madeira + 5 pedra. Posicione via inventário.
- Diário > Administrar propriedade (N). Vincule um posto, abrigo e baú, com os mesmos limites de distância da agricultura. Contratação: 10 ouro e 2 pães. Limite total de 6 trabalhadores (inclui agricultores).
- Lenhador e mineiro procuram respectivamente árvores ou pedras vivas dentro de 10 m do posto, com teste de linha de interação. Cada ciclo nominal de 45 s de gameplay ativo deposita 3 unidades e remove um recurso real do mundo pelo mecanismo de coleta persistente. Se não houver recurso acessível ou espaço para 3 unidades no baú, a extração aguarda. Não há regeneração de recursos, mineração de minério ou transporte físico.
- A agricultura anterior conserva suas regras. NPCs usam posicionamento e animação simplificados. O progresso parcial de extração persiste nos saves periódicos; não há produção offline.

## Validação
- `node --check` nos quatro scripts: aprovado.
- `python tests/settlements.py`: aprovado (edição, rotação, cancelamento, proteção de baú/canteiro, recolhimento, porta persistente, bloqueio de fechamento ocupado, baú movido com estoque, contratação/extração das duas profissões, capacidade, vínculos e dispensa). Extração testada com save a 44 s, não medição de 45 s completos.
- `python tests/founders.py` e `python tests/placement.py`: aprovados antes do ajuste final de folhas do portão e dispensa.
- `python tests/dynasties.py`: aprovado após ajustes finais.
- Chromium com WebGL e armazenamento simulados. Shaders inalterados, GPU Android e regressão completa pendentes. Não houve deploy, alteração no GitHub ou modularização.
- Casas dedicadas, guardas, armazém comunitário, caravanas e invasões continuam pendentes.

## Histórico e regras anteriores (0.19)

# OUTLAND 0.19.0 — FOUNDERS

One World Software. Incremento de administração de propriedade sobre V0.18.1. Motor WebGL próprio, execução offline, sem APIs pagas ou dependências novas.

## Executar
Abra `index.html` diretamente no navegador ou sirva a pasta com `python3 -m http.server 8080`. O HTML independente e o index deste pacote são idênticos.

## FOUNDERS — administração da propriedade
- Abra Diário > Administrar propriedade, ou pressione N no teclado.
- Construa um abrigo, um canteiro e um baú. Selecione os três no painel. Recrutamento: 10 ouro e 2 pães; máximo de seis agricultores, um por canteiro e abrigo. Canteiro a até 12 m do jogador, abrigo e baú a até 18 m do canteiro.
- Guarde sementes no baú designado. A cada ciclo de 60 s de gameplay ativo, o agricultor consome 1 semente e colhe 3 trigos e 2 sementes. O baú precisa de espaço para as cinco unidades; não há perda em caso de lotação.
- Trabalho pode ser pausado e retomado. A colheita, os vínculos e as pausas persistem. Trabalhadores aparecem ao lado do canteiro quando há um ponto acessível; não existe navegação física até o baú, salário recorrente ou produção offline. O crescimento agrícola manual continua funcionando.
- A segunda aldeia, novas profissões e a reorganização de módulos continuam pendentes.
- Saves anteriores sem `settlers` são aceitos. Exporte a partida antes de atualizar; versões anteriores não preservam os moradores.

## Testes desta versão
`python tests/founders.py`, `python tests/dynasties.py` e `python tests/placement.py`: aprovados em Chromium com WebGL e armazenamento simulados; testes de maturação usam save próximo de 60 s. Teste físico Android e regressão integral pendentes. Shaders não modificados. Não foi feito deploy ou alteração no GitHub.

## Novidades
- Canteiros: 4 madeiras e 2 fibras. Fabrique 3 sementes com 2 frutas ou compre sementes com Mira. Posicione o canteiro usando o item no inventário, aproxime-se e interaja. Cada plantio consome uma semente. Crescimento durante gameplay ativo por 60 segundos de simulação, três estágios visuais, sem crescimento offline ou enquanto pausado. Colheita de 3 trigos, 2 sementes e 12 XP. Replantio manual.
- Pão: 2 trigos perto de uma fogueira, recupera até 36 de fome. Mira compra 3 trigos por 4 ouro ou 1 pão por 3 ouro; vende 3 sementes por 3 ouro antes de descontos.
- Baú pessoal: 6 madeiras e 1 pedra, capacidade total de 120 unidades; depósitos/retiradas de 1 ou 5. Apenas recursos, consumíveis, flechas e ouro. Equipamentos não podem ser armazenados nesta versão. Transferências registradas no save.
- Parede de madeira: 4 madeiras. Cerca: 2 madeiras e 1 fibra. Grade de centros de 1,25 m para módulos de 2,5 m, com rotação de 90° e junções em L. Escolha área livre, de pouca inclinação, fora das regiões protegidas. Colisões de personagem, montaria e projéteis usam a geometria de bloqueio; não há desmontagem nem edição após posicionar.
- Diário mostra quantidade de canteiros, baús e módulos. Marcadores de construção no minimapa. Limite de 500 construções no total.

## Modo de construção (0.18.1)
- Fabrique a estrutura e selecione-a no inventário. A prévia aparece no cenário; nenhum item é consumido até confirmar.
- Toque/clique no terreno para selecionar a posição usando a câmera 3D. Arraste para controlar a câmera. Use as setas para ajustar o ponto no eixo do mundo; passo de 1,25 m para paredes/cercas, 0,25 m para outras estruturas.
- Gire paredes/cercas em 90° com o botão Girar ou T. Outras estruturas mantêm orientação original.
- Prévia verde indica local válido, vermelha indica bloqueio. Confirme pelo botão Construir (Enter/F no PC) ou cancele (Esc). A validação roda novamente ao confirmar. Limite de 12 m, sem construção montado, atrás de obstáculos, em regiões protegidas ou sobre personagens/animais.
- Se houver mais unidades do item, o modo permanece aberto para construir em outro ponto. A posição anterior fica bloqueada para impedir duplicação. Estruturas já construídas permanecem intactas; ainda não existe remoção/reposicionamento.

## Saves e rollback
Formato v1 mantido com novas estruturas e itens. Saves V0.17 e V0.18 são aceitos. Não há mudança no formato neste hotfix. Validação de capacidade, quantidades e estado agrícola no carregamento. Exporte uma cópia da partida antes de atualizar. Para rollback, retorne ao HTML V0.18.0 e importe a cópia feita antes da atualização. O progresso agrícola é salvo no autosave e nas ações persistentes; não é baseado no relógio real.

## Validação
- `node --check`: todos os scripts embutidos, aprovados.
- `tests/dynasties.py`: fabricação e posicionamento de canteiro, plantio, bloqueio de colheita imatura, transição final de crescimento (save inicial próximo da maturação), colheita, recarregamento, depósitos e retiradas, capacidade, rejeição de save inválido, colisões de parede/cerca e preparo/consumo de pão.
- `tests/construction.py`: encaixe de paredes adjacentes, colisão na junção, rejeição de sobreposição; atualizado para confirmação manual.
- `tests/placement.py`: toque real em navegador emulado (raycast de terreno), rotação, confirmação, cancelamento, junção em L, ajuste por setas, persistência e interrupção por menu.
- `tests/lawless.py`: suíte de regressão herdada da V0.18, não reexecutada neste hotfix.
- Testes funcionais executados com Chromium/Playwright, WebGL e armazenamento simulados. Sem homologação de GPU Android, sem reexecução integral das suítes anteriores. Shaders não alterados. Sem deploy ou GitHub.
- `sha256sum -c SHA256SUMS` para integridade.

## Limitações
Sem desmontagem, irrigação, solo fértil variável, crescimento offline, agricultura automatizada, administração de aldeia ou recrutamento. Não houve expansão de mapa nem modularização do código. Modelos procedurais, sem assets externos novos.

## Stronghold S01 (development)

Buildable stone walls; see [docs/stronghold-s01.md](docs/stronghold-s01.md). G01 remains the graphics baseline. Full STRONGHOLD is not complete.

## Stronghold S02 (development)

Ground-level foundations and supported floors; see [docs/stronghold-s02.md](docs/stronghold-s02.md).
