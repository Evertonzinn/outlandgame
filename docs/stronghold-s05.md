# STRONGHOLD S05 — WATCHTOWERS

Torre de vigia construída com 24 pedras, 16 madeiras e 4 fibras. Grade de 1,25 m; orientação de 90 graus; área de 2,5 x 5 m. Escadaria de oito degraus, plataforma a 2,4 m, parapeitos e colisão lateral. Acesso caminhando pela extremidade baixa; não há interior utilizável. Montarias não entram. Mover/recolher é bloqueado enquanto jogador, montaria ou NPC estiver na área. Usa o sistema existente de crafting, preview, salvamento v1, edição e minimapa.

A elevação é um heightfield local: NPCs a pé também podem subir; não há IA de guarda, navegação 3D independente, dano estrutural ou proteção contra invasões. A geometria de projéteis considera degraus e parapeitos. Teste visual em GPU e integração de movimento real são necessários.

Validação local:
```sh
python3 tools/build.py --check
sha256sum -c SHA256SUMS
node tests/stronghold.cjs
node tests/stronghold-s02.cjs
node tests/stronghold-s03.cjs
node tests/stronghold-s04.cjs
node tests/stronghold-s05.cjs
node tests/g01-runtime.cjs
```
Manual: exportar save, fabricar torre, testar rotação e terreno inválido, construir, subir/descer, tentar atravessar laterais, montar cavalo na entrada, atirar do topo, salvar/recarregar, tentar recolher com ocupantes, sair e recolher. Rollback: voltar à S04 e importar save anterior.
