# STRONGHOLD S06 — GUARD SYSTEM

Recrute até quatro guardas pelo painel Propriedade, um por torre livre a até 12 m, por 20 ouro e 3 pães. Guardas usam NPCs existentes, patrulham o entorno imediato em resposta a ameaças, retornam ao posto, atacam lobos, javalis e bandidos próximos (14 de dano, intervalo de 1,8 s). Não atacam cervos, chefes ou inimigos da cripta. Atividade limitada à presença do jogador a 35 m da torre. Pausa e dispensa sem reembolso; mover/recolher a torre vinculada exige dispensar o guarda. Saves v1 anteriores continuam aceitos; registros são validados por ID, torre única e estado. O combate reutiliza as recompensas existentes.

Limites S06: guardas ainda não recebem dano, não usam navegação global nem atacam à distância; defesa territorial e agressão inimiga contra guardas ficam para S07. Os valores de balanceamento são provisórios.

Validação: python3 tools/build.py --check; sha256sum -c SHA256SUMS; node tests/stronghold-s06.cjs; repetir testes S01–S05 e g01-runtime. Manual: recrutar, confirmar custo, impedir duplicidade, provocar inimigo perto da torre, pausar, salvar/exportar/importar, dispensar e recolher torre. Testar GPU real e Android. Rollback: S05 com save anterior à contratação.
