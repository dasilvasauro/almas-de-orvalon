/* Almas de Orvalon — A Grande Roda dos Cinco (86 Runas com dependências estilo árvore passiva RPG) */
(function (root) {
  const G = root.G;
  const L = (pt, en) => ({ pt, en });

  // tier: 1 = Menor (1 pt), 2 = Maior (3 pts), 3 = Quintessência (6 pts)
  // pos: [x, y] em coordenadas 0..1000 no mapa da página da Roda
  // req: array de IDs pré-requisitos (basta 1 estar equipado na página; vazio = nó raiz)
  const LIST = [];
  const add = (id, branch, tier, k, req, x, y, n, d) => {
    LIST.push({
      id, branch, tier, k,
      cost: [0, 1, 3, 6][tier],
      req: req || [],
      x: Math.round(x), y: Math.round(y),
      name: L(n[0], n[1]),
      desc: L(d[0], d[1])
    });
  };

  // Helper polar a partir do centro (500, 500)
  const pt = (angDeg, r) => {
    const a = (angDeg * Math.PI) / 180;
    return [500 + Math.cos(a) * r, 500 + Math.sin(a) * r];
  };

  // ==================== ANEL CENTRAL (NEUTRO — 11 RUNAS) ====================
  // 5 nós-raiz em volta do centro (conectam aos 5 ramos) + 3 intermediários + 3 Quintessências
  add('neu_m1', 'neu', 1, 'harvest', [], ...pt(-90, 72), ['Colheita de Almas', 'Soul Harvest'], ['Ao pegar sua primeira Alma, compre 1 carta.', 'When you take your first Soul, draw 1 card.']);
  add('neu_m2', 'neu', 1, 'cleanse', [], ...pt(-18, 72), ['Reflexo', 'Reflex'], ['A primeira Condição no seu Ativo termina no Entre Turnos.', 'The first Condition on your Active ends at Between Turns.']);
  add('neu_m3', 'neu', 1, 'openingGuard', [], ...pt(54, 72), ['Postura Inicial', 'Opening Stance'], ['No seu primeiro turno, seu Ativo recebe −10 de dano.', 'On your first turn, your Active takes −10 damage.']);
  add('neu_m4', 'neu', 1, 'scout', [], ...pt(126, 72), ['Batedor', 'Scout'], ['Na primeira vez que você usar uma Ação, compre 1 carta.', 'The first time you play an Action, draw 1 card.']);
  add('neu_m5', 'neu', 1, 'relicEdge', [], ...pt(198, 72), ['Polimento Arcano', 'Arcane Polish'], ['Criaturas com Relíquia ligada causam +10 no primeiro ataque delas.', 'Creatures with a Relic attached deal +10 on their first attack.']);

  add('neu_M1', 'neu', 2, 'legendHunter', ['neu_m1', 'neu_m5'], ...pt(-126, 128), ['Caçador de Lendas', 'Legend Slayer'], ['Seus ataques contra Lendas causam +10 de dano.', 'Your attacks against Legends deal +10 damage.']);
  add('neu_M2', 'neu', 2, 'ascendFury', ['neu_m2', 'neu_m3'], ...pt(18, 128), ['Eco da Ascensão', 'Echo of Ascension'], ['Na primeira vez que você Ascende uma criatura, cure 20 dela e compre 1 carta.', 'The first time you Ascend a creature, heal 20 from it and draw 1 card.']);
  add('neu_M3', 'neu', 2, 'trapCunning', ['neu_m3', 'neu_m4'], ...pt(90, 128), ['Astúcia Oculta', 'Hidden Cunning'], ['Na primeira vez que sua Armadilha dispara, compre 1 carta e cure 10 do seu Ativo.', 'The first time your Trap triggers, draw 1 card and heal 10 from your Active.']);

  add('neu_Q', 'neu', 3, 'crown', ['neu_M1', 'neu_M2', 'neu_M3'], 500, 500, ['Coroa de Cinzas', 'Crown of Ashes'], ['Ao derrotar uma Lenda, compre 2 cartas e cure 20 do seu Ativo.', 'When you defeat a Legend, draw 2 cards and heal 20 from your Active.']);
  add('neu_Q2', 'neu', 3, 'godFavor', ['neu_M2', 'neu_M3'], ...pt(-54, 128), ['Bênção do Domínio', 'Dominion Blessing'], ['Enquanto você tiver um Deus no Domínio, seus ataques causam +10.', 'While you have a God in the Dominion, your attacks deal +10.']);
  add('neu_Q3', 'neu', 3, 'equilibrium', ['neu_M1', 'neu_M3'], ...pt(162, 128), ['Equilíbrio de Orvalon', 'Orvalon Equilibrium'], ['Enquanto você tiver menos Almas pegas que o oponente, seus ataques causam +10 e você recebe −10.', 'While you have claimed fewer Souls than the opponent, deal +10 and take −10.']);

  // ==================== 5 RAMOS DOS DEUSES (15 RUNAS CADA = 75 RUNAS) ====================
  // Layout polar em leque por ramo (base angle A):
  // Ring 1 (r=195): m1 (-14°), m2 (+14°) -> req: nó neutro correspondente
  // Ring 2 (r=268): m3 (-24°), m4 (-8°), m5 (+8°), m6 (+24°) -> req: m1 ou m2
  // Ring 3 (r=342): M1 (-25°), M2 (-15°), M3 (-5°), M4 (+5°), M5 (+15°), M6 (+25°) -> req: m3..m6
  // Ring 4 (r=425): Q1 (-20°), Q2 (0°), Q3 (+20°) -> req: M1..M6
  const ANG = { ign: -90, sac: -18, occ: 54, ene: 126, pri: 198 };
  const NEU_ROOT = { ign: 'neu_m1', sac: 'neu_m2', occ: 'neu_m3', ene: 'neu_m4', pri: 'neu_m5' };

  function buildBranch(b, defs) {
    const A = ANG[b];
    const nr = NEU_ROOT[b];
    // defs: [m1, m2, m3, m4, m5, m6, M1, M2, M3, M4, M5, M6, Q1, Q2, Q3]
    const spec = [
      // idSuffix, tier, r, dAng, reqSuffixes
      ['m1', 1, 192, -13, [nr]],
      ['m2', 1, 192, 13, [nr]],
      ['m3', 1, 265, -24, [b + '_m1']],
      ['m4', 1, 265, -8, [b + '_m1']],
      ['m5', 1, 265, 8, [b + '_m2']],
      ['m6', 1, 265, 24, [b + '_m2']],
      ['M1', 2, 342, -25, [b + '_m3']],
      ['M2', 2, 342, -15, [b + '_m3', b + '_m4']],
      ['M3', 2, 342, -5, [b + '_m4']],
      ['M4', 2, 342, 5, [b + '_m5']],
      ['M5', 2, 342, 15, [b + '_m5', b + '_m6']],
      ['M6', 2, 342, 25, [b + '_m6']],
      ['Q', 3, 428, 0, [b + '_M3', b + '_M4']],
      ['Q2', 3, 422, -20, [b + '_M1', b + '_M2']],
      ['Q3', 3, 422, 20, [b + '_M5', b + '_M6']]
    ];
    spec.forEach(([suf, tier, rad, da, req], idx) => {
      const [k, n, d] = defs[idx];
      add(b + '_' + suf, b, tier, k, req, ...pt(A + da, rad), n, d);
    });
  }

  // 1. KRAGMOR (ÍGNEA) — Queimadura, Fúria, Explosão & Vingança
  buildBranch('ign', [
    ['burnFirst', ['Brasa Latente', 'Smoldering Ember'], ['A primeira Queimadura no oponente causa +10.', 'The first Burn on the opponent deals +10.']],
    ['firstStrike', ['Fagulha de Guerra', 'Spark of War'], ['O primeiro ataque da partida causa +10.', 'The first attack of the match deals +10.']],
    ['ignTempo', ['Aço Incandescente', 'White-Hot Steel'], ['No seu segundo turno, seu ataque causa +10.', 'On your second turn, your attack deals +10.']],
    ['burnSpread', ['Fagulha Errante', 'Stray Spark'], ['Quando o oponente sofre Queimadura pela primeira vez, cause 10 ao banco dele.', 'First time opponent takes Burn, deal 10 to a Reserve creature.']],
    ['bloodlust', ['Sede de Forja', 'Forge Bloodlust'], ['Ataques contra criaturas já feridas causam +10 (1ª vez por turno).', 'First attack vs a damaged creature deals +10.']],
    ['berserkLow', ['Fúria da Bigorna', 'Anvil Fury'], ['Se seu Ativo tiver 60+ de dano, seu ataque causa +10.', 'If your Active has 60+ damage, its attacks deal +10.']],
    ['vsBurn', ['Fúria da Forja', 'Forge Fury'], ['Ataques contra criaturas Queimadas causam +10.', 'Attacks against Burned creatures deal +10.']],
    ['veng', ['Cinzas Vingativas', 'Vengeful Ashes'], ['Quando uma criatura sua cai pela primeira vez, seu próximo ataque causa +20.', 'First time one of your creatures falls, your next attack deals +20.']],
    ['ignCrit', ['Martelo de Magma', 'Magma Hammer'], ['Ataques que causam 70+ de dano base ganham +10 extras.', 'Attacks dealing 70+ base damage gain +10 extra.']],
    ['heatShield', ['Crosta Vulcânica', 'Volcanic Crust'], ['Enquanto seu Ativo for Ígneo, ele recebe −10 de ataques de 60+.', 'While your Active is Ember, take −10 from 60+ attacks.']],
    ['koBurn', ['Pira Funerária', 'Funeral Pyre'], ['Ao nocautear uma criatura, cause 10 de dano a uma criatura da Reserva inimiga.', 'On KO, deal 10 damage to an enemy Reserve creature.']],
    ['lastStand', ['Última Brasa', 'Last Ember'], ['Quando restar 1 ou 2 Almas para o oponente, seus ataques causam +10.', 'When opponent has 1–2 Souls left, your attacks deal +10.']],
    ['burnAll', ['Coração do Vulcão', 'Heart of the Volcano'], ['Toda Queimadura no oponente causa +10 de dano extra.', 'Every Burn tick on the opponent deals +10 extra damage.']],
    ['cataclysm', ['Cataclismo de Kragmor', 'Kragmor’s Cataclysm'], ['Seus ataques causam +20 contra criaturas com qualquer Condição.', 'Your attacks deal +20 against creatures with any Condition.']],
    ['phoenixAsh', ['Fênix da Forja', 'Forge Phoenix'], ['Na primeira vez que um Ativo seu cai, compre 2 cartas e seu próximo ataque causa +20.', 'First time your Active falls, draw 2 cards and next attack deals +20.']]
  ]);

  // 2. AURELIA (SAGRADA) — Cura, Escudos, Resistência & Retribuição
  buildBranch('sac', [
    ['healFirst', ['Vigília', 'Vigil'], ['A primeira cura da partida cura +10.', 'The first heal of the match heals +10.']],
    ['prayer', ['Prece da Aurora', 'Dawn Prayer'], ['No seu segundo turno, cure 10 do seu Ativo.', 'On your second turn, heal 10 from your Active.']],
    ['sanctuary', ['Santuário Menor', 'Minor Sanctum'], ['No seu terceiro turno, cure 10 de uma criatura ferida sua.', 'On your third turn, heal 10 from a damaged creature.']],
    ['halo', ['Halo Protetor', 'Protective Halo'], ['Criaturas Sagradas recém-ascendidas recebem −10 no turno seguinte.', 'Newly Ascended Sacred creatures take −10 next turn.']],
    ['mercy', ['Misericórdia', 'Mercy'], ['Na primeira vez que seu Ativo ficar com 40 PV ou menos, cure 10 dele.', 'First time your Active drops to 40 HP or less, heal 10.']],
    ['radiance', ['Clarão', 'Radiance'], ['Quando você cura uma criatura pela primeira vez, compre 1 carta.', 'First time you heal a creature, draw 1 card.']],
    ['shieldFirst', ['Escudo Juramentado', 'Sworn Shield'], ['O primeiro ataque que suas criaturas sofrem causa −10.', 'The first attack your creatures take deals −10.']],
    ['grace', ['Graça', 'Grace'], ['Na primeira vez que o oponente pega uma Alma sua, cure 20 do seu Ativo.', 'First time opponent takes a Soul, heal 20 from your Active.']],
    ['bastion', ['Bastião de Solênia', 'Solenne Bastion'], ['Enquanto seu Ativo tiver 3+ Cargas, ele recebe −10 de dano.', 'While your Active has 3+ Charges, it takes −10 damage.']],
    ['martyr', ['Mártir Luminoso', 'Radiant Martyr'], ['Quando uma criatura sua cai, cure 10 de todas da sua Reserva.', 'When your creature falls, heal 10 from your Reserve.']],
    ['smite', ['Julgamento', 'Judgment'], ['Se você curou neste turno, seu ataque causa +10.', 'If you healed this turn, your attack deals +10.']],
    ['aegisWard', ['Égide Sagrada', 'Sacred Aegis'], ['Reduz em 10 o dano de ataques contra criaturas com Relíquia.', 'Reduce attack damage by 10 against your Relic-bearing creatures.']],
    ['dawn', ['Aurora Eterna', 'Eternal Dawn'], ['No início do seu turno, cure 10 do Ativo se tiver 50+ de dano (até 2×).', 'Start of turn: heal 10 from Active if 50+ damage (up to 2×).']],
    ['seraphWall', ['Muralha Seráfica', 'Seraphic Wall'], ['Toda criatura sua sem dano recebe −20 no primeiro golpe que sofrer.', 'Undamaged creatures take −20 from the first hit they receive.']],
    ['divineChorus', ['Coro de Aurelia', 'Aurelia’s Choir'], ['Sempre que você cura 20+ de uma vez, cause 10 de dano ao Ativo inimigo.', 'Whenever you heal 20+ at once, deal 10 damage to enemy Active.']]
  ]);

  // 3. MORVATH (OCULTA) — Veneno, Dreno, Disrupção & Ceifa
  buildBranch('occ', [
    ['poisonFirst', ['Sussurro Peçonhento', 'Venomous Whisper'], ['O primeiro Veneno no oponente causa +10.', 'The first Poison on the opponent deals +10.']],
    ['veil', ['Véu', 'Veil'], ['Enquanto seu Ativo estiver sem dano, ele recebe −10.', 'While your Active is undamaged, it takes −10.']],
    ['hexTouch', ['Toque Maldito', 'Cursed Touch'], ['Na primeira vez que você aplicar uma Condição, compre 1 carta.', 'First time you inflict a Condition, draw 1 card.']],
    ['siphon', ['Sifão Leve', 'Light Siphon'], ['Na primeira vez que causar 50+ de dano, cure 10 do atacante.', 'First time you deal 50+ damage, heal 10 from attacker.']],
    ['cryptCall', ['Chamado da Cripta', 'Crypt Call'], ['Na primeira vez que jogar um Efeito, cure 10 do seu Ativo.', 'First time you play an Effect, heal 10 from your Active.']],
    ['dread', ['Pavor', 'Dread'], ['Ataques contra criaturas Envenenadas causam +10 (1ª vez na partida).', 'First attack against a Poisoned creature deals +10.']],
    ['lossDraw', ['Eco Sombrio', 'Shadow Echo'], ['Na primeira vez que o oponente pega uma Alma sua, compre 1 carta.', 'First time opponent takes a Soul, draw 1 card.']],
    ['pact', ['Pacto de Sangue', 'Blood Pact'], ['Quando seu atacante derrota uma criatura, cure 20 dele.', 'When your attacker KOs a creature, heal 20 from it.']],
    ['venomBite', ['Presa Necrótica', 'Necrotic Fang'], ['Ataques contra criaturas Envenenadas causam +10.', 'Attacks against Poisoned creatures deal +10.']],
    ['darkTax', ['Tributo Sombrio', 'Shadow Tribute'], ['Na primeira vez que uma criatura sua cai, cause 10 no atacante inimigo.', 'First time your creature falls, deal 10 back to the attacker.']],
    ['wither', ['Definhar', 'Wither'], ['Se o oponente tem 3+ cartas na mão, seu primeiro ataque do turno causa +10 (até 2×).', 'If opponent has 3+ cards in hand, deal +10 (up to 2×).']],
    ['soulLeech', ['Sanguessuga', 'Soul Leech'], ['Ao derrotar uma criatura Oculta ou Sagrada, cure 20 e compre 1 carta.', 'When KOing an Occult or Sacred creature, heal 20 and draw 1.']],
    ['reap', ['Ceifa', 'Reaping'], ['Cada criatura que você derrota com um ataque te dá 1 carta.', 'Each creature you KO with an attack draws you 1 card.']],
    ['plagueLord', ['Senhor da Peste', 'Plague Lord'], ['Todo Veneno no oponente causa +10 de dano extra.', 'Every Poison tick on the opponent deals +10 extra damage.']],
    ['abyssPact', ['Pacto do Abismo', 'Abyssal Pact'], ['Ao nocautear uma criatura, cure 20 do atacante e cause 10 à Reserva inimiga.', 'On KO, heal 20 from attacker and deal 10 to enemy Reserve.']]
  ]);

  // 4. NYXARA (ENERGÉTICA) — Compra, Cargas, Velocidade & Recuo
  buildBranch('ene', [
    ['spark', ['Faísca', 'Spark'], ['No seu primeiro turno, compre 1 carta extra.', 'On your first turn, draw 1 extra card.']],
    ['freeRetreat', ['Condutor', 'Conductor'], ['O primeiro Recuo da partida não custa Cargas.', 'Your first Retreat of the match costs no Charges.']],
    ['static', ['Estática', 'Static'], ['Na primeira vez que você recuar, compre 1 carta.', 'First time you Retreat, draw 1 card.']],
    ['arcDraw', ['Arco Voltaico', 'Voltaic Arc'], ['No seu terceiro turno, compre 1 carta extra.', 'On your third turn, draw 1 extra card.']],
    ['capacitor', ['Condensador', 'Capacitor'], ['Quando seu Ativo atingir 3 Cargas pela primeira vez, cure 10 dele.', 'First time your Active reaches 3 Charges, heal 10.']],
    ['tempoBolt', ['Raio Veloz', 'Quick Bolt'], ['Ataques que custam apenas 1 Carga causam +10 (1ª vez na partida).', 'First 1-Charge attack deals +10.']],
    ['surge', ['Sobrecarga', 'Overload'], ['No seu segundo turno, compre 1 carta extra.', 'On your second turn, draw 1 extra card.']],
    ['charged', ['Para-raios', 'Lightning Rod'], ['O primeiro ataque com 4+ Cargas no atacante causa +20.', 'First attack with 4+ Charges deals +20.']],
    ['windStep', ['Passo do Relâmpago', 'Lightning Step'], ['Se você recuou neste turno, seu ataque causa +10.', 'If you Retreated this turn, your attack deals +10.']],
    ['overclock', ['Bobina Arcana', 'Arcane Coil'], ['Ataques com custo de 1 ou 2 Cargas causam +10 se você tiver 4+ cartas na mão.', '1–2 Charge attacks deal +10 if you hold 4+ cards.']],
    ['chainShock', ['Choque em Cadeia', 'Chain Shock'], ['Quando atacar com 3+ Cargas pela primeira vez, cause 10 à Reserva inimiga.', 'First attack with 3+ Charges deals 10 to enemy Reserve.']],
    ['fluxGuard', ['Campo Magnético', 'Magnetic Field'], ['Enquanto você tiver 5+ cartas na mão, seu Ativo recebe −10.', 'While holding 5+ cards, your Active takes −10.']],
    ['storm', ['Tempestade Viva', 'Living Storm'], ['Ataques causam +10 quando o atacante tem 5 ou mais Cargas.', 'Attacks deal +10 when attacker has 5+ Charges.']],
    ['nyxFlow', ['Fluxo de Nyxara', 'Nyxara’s Flow'], ['Todos os seus Recuos custam 1 Carga a menos (mín. 0).', 'All your Retreats cost 1 less Charge (min 0).']],
    ['supernova', ['Supernova Arcana', 'Arcane Supernova'], ['Ataques com 4+ Cargas causam +10 e compram 1 carta (até 2× por partida).', '4+ Charge attacks deal +10 and draw 1 card (up to 2×).']]
  ]);

  // 5. SYLVAROK (PRIMORDIAL) — Reserva, Matilha, Regeneração & Evolução
  buildBranch('pri', [
    ['sap', ['Seiva', 'Sap'], ['No primeiro Entre Turnos em que seu Ativo tiver dano, cure 10.', 'First Between Turns your Active is damaged, heal 10.']],
    ['instinct', ['Instinto', 'Instinct'], ['Na primeira vez que colocar uma criatura na Reserva, compre 1 carta.', 'First time you bench a creature, draw 1 card.']],
    ['moss', ['Musgo Antigo', 'Ancient Moss'], ['Se você tem 2+ criaturas na Reserva, seu primeiro Recuo cura 10.', 'With 2+ Reserve, your first Retreat heals 10.']],
    ['sprout', ['Broto Selvagem', 'Wild Sprout'], ['Na primeira vez que colocar uma 3ª criatura na Reserva, cure 10 do Ativo.', 'When reaching 3 Reserve for the first time, heal 10 from Active.']],
    ['claw', ['Garra da Caçada', 'Hunt Claw'], ['Ataques de criaturas Primordiais causam +10 no seu 3º turno.', 'Primal creature attacks deal +10 on your 3rd turn.']],
    ['bark', ['Casca Dura', 'Ironbark'], ['Se sua Reserva tiver 3+ criaturas, seu Ativo recebe −10 na 1ª vez que for atacado.', 'With 3+ Reserve, Active takes −10 on first hit.']],
    ['roots', ['Raízes Profundas', 'Deep Roots'], ['Com a Reserva cheia (4), Veneno e Queimadura no seu Ativo causam −10.', 'With full Reserve (4), Poison & Burn on Active deal −10.']],
    ['pack', ['Matilha', 'Pack'], ['Ataques causam +10 se você tem mais criaturas em jogo que o oponente.', 'Attacks deal +10 if you have more creatures in play than opponent.']],
    ['canopy', ['Dossel Protetor', 'Protective Canopy'], ['Com 3+ criaturas na Reserva, seu Ativo recebe −10 de ataques.', 'With 3+ Reserve creatures, your Active takes −10 from attacks.']],
    ['wildGrowth', ['Crescimento Selvagem', 'Wild Growth'], ['Ao Ascender uma criatura com 2+ na Reserva, compre 1 carta.', 'When Ascending with 2+ Reserve, draw 1 card.']],
    ['alphaRoar', ['Rugido do Alfa', 'Alpha Roar'], ['Se sua Reserva estiver cheia (4), seus ataques causam +10.', 'With a full Reserve (4), your attacks deal +10.']],
    ['regenForest', ['Seiva Viva', 'Living Sap'], ['No Entre Turnos, se você tem 4 na Reserva, cure 10 do Ativo (até 2×).', 'Between Turns: with 4 Reserve, heal 10 from Active (up to 2×).']],
    ['packKing', ['Rei da Matilha', 'Pack King'], ['Na primeira vez que sua Reserva fica cheia (4), compre 2 cartas.', 'First time your Reserve becomes full (4), draw 2 cards.']],
    ['worldTree', ['Árvore-Mãe', 'World Tree'], ['Enquanto sua Reserva estiver cheia (4), seu Ativo recebe −10 e cura 10 ao nocautear.', 'With full Reserve (4), Active takes −10 and heals 10 on KO.']],
    ['primalWrath', ['Fúria de Sylvarok', 'Sylvarok’s Wrath'], ['Seus ataques causam +10 para cada 2 criaturas na sua Reserva.', 'Your attacks deal +10 for every 2 creatures on your Reserve.']]
  ]);

  G.RUNES = {};
  LIST.forEach((r) => { G.RUNES[r.id] = r; });
  G.RUNE_LIST = LIST;
  G.RUNE_BRANCH = {
    ign: { god: L('Kragmor', 'Kragmor') },
    sac: { god: L('Aurelia', 'Aurelia') },
    occ: { god: L('Morvath', 'Morvath') },
    ene: { god: L('Nyxara', 'Nyxara') },
    pri: { god: L('Sylvarok', 'Sylvarok') },
    neu: { god: L('Anel Central', 'Central Ring') }
  };
  // Orçamento ampliado para comportar trilhas de dependências + combinações profundas!
  G.RUNE_BUDGET = 24;
  G.RUNE_COLOR = '#c084fc'; // Cor uniforme oficial das Runas (2D, 3D e Log)

  G.runeKeys = (ids) => {
    const o = {};
    (ids || []).forEach((id) => { const r = G.RUNES[id]; if (r) o[r.k] = r.id; });
    return o;
  };

  // Páginas prontas da IA por arquétipo (respeitando dependências e orçamento!)
  G.AI_RUNES = {
    ign: ['neu_m1', 'ign_m1', 'ign_m4', 'ign_M3', 'ign_Q', 'ign_m2', 'ign_M2'],
    sac: ['neu_m2', 'sac_m1', 'sac_m4', 'sac_M3', 'sac_Q', 'sac_m2', 'sac_M1'],
    occ: ['neu_m3', 'occ_m1', 'occ_m4', 'occ_M3', 'occ_Q', 'occ_m2', 'occ_M2'],
    ene: ['neu_m4', 'ene_m1', 'ene_m4', 'ene_M3', 'ene_Q', 'ene_m2', 'ene_M1'],
    pri: ['neu_m5', 'pri_m1', 'pri_m4', 'pri_M3', 'pri_Q', 'pri_m2', 'pri_M2']
  };
})(typeof window !== 'undefined' ? window : globalThis);
