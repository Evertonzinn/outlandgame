# OUTLAND — STRONGHOLD S08: ECOLOGIA E PEDREIRAS

## Mecânicas

- Árvores (pine/tree): voltam após 1.200 segundos de gameplay ativo.
- Fibras (fiber): 240 segundos; frutas (berry): 360 segundos de gameplay ativo.
- Pedra superficial: finita. Posto de mineração vinculado a trabalhador, abrigo e baú funciona como pedreira profunda em terreno válido após o esgotamento das rochas próximas (10 m). Produz 1 pedra a cada 120 segundos de gameplay ativo, em vez de 3 pedras a cada 45 segundos na extração superficial.
- Regeneração fica pendente se jogador, moradores, montarias ou estruturas ocupam o ponto original. IDs e posições originais são preservados. Sem avanço enquanto pausado ou offline.
- A capacidade do baú é respeitada (120 unidades); a produção aguarda espaço. Nenhuma dependência ou serviço externo novo.
- Save v1 preservado com campos opcionais `ecologyClock` e `regrowth`. Saves anteriores são aceitos e os recursos renováveis já coletados iniciam um ciclo completo de retorno ao carregar. Não há estágio visual de muda nesta fase.

## Validação

```bash
python3 tools/build.py --check
sha256sum -c SHA256SUMS
node tests/stronghold-s08.cjs
for f in tests/g01-*.cjs tests/stronghold*.cjs; do node "$f" || exit 1; done
```

## Homologação

Exportar save da S07 primeiro. Coletar fibra/frutas/árvores e verificar intervalos de regeneração. Bloquear o local com uma construção e depois desobstruí-lo. Esgotar pedras perto de um posto de mineração ocupado; verificar pedreira profunda, limitação do baú e persistência ao exportar/importar o save. Confirmar pausa real dos cronômetros em menus e fora do navegador. Repetir com GPU real no PC e Android. Não houve homologação visual nesta branch.

## Rollback

Retornar ao SHA S07 `1c0372711bde23535291086b038efd37a083045d` com o save exportado antes da S08.
