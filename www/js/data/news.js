/* Almas de Orvalon — central de Novidades / Notas de Atualização
   Para adicionar uma nova atualização no futuro, basta incluir um novo objeto no início de G.NEWS. */
(function (root) {
  const G = root.G;
  const L = (pt, en) => ({ pt, en });

  G.NEWS = [
    {
      id: 'v1_9_0',
      version: 'v1.9.0',
      date: L('17 Dez 2026', 'Dec 17, 2026'),
      tag: L('Novos Personagens & Combate', 'New Characters & Combat'),
      title: L('Chegam os Sem-Bandeira: Kyle & Cora!', 'The Bannerless Arrive: Kyle & Cora!'),
      bannerArt: 'h5_01',
      summary: L(
        'As primeiras criaturas de classe Neutra entram no Coliseu de Valcoroa — aceitam qualquer Carga, não possuem fraqueza elemental e encaixam em qualquer deck! Esta atualização também reformula animações de ataque, efeitos de Carga nas bordas, splatter de sangue, barra de vida glossy e correções importantes.',
        'The first Neutral-class creatures enter the Coliseum of Valcrown — they accept any Charge, have no elemental weakness and fit into any deck! This update also overhauls attack animations, border Charge effects, particulate blood splatter, glossy HP bars and key bugfixes.'
      ),
      spotlights: [
        {
          cardId: 'h5_01',
          badge: L('Neutra · Rara · Sem Evolução', 'Neutral · Rare · No Evolution'),
          title: L('Kyle — O Pistoleiro do Olho Rubro', 'Kyle — The Red-Eye Gunslinger'),
          desc: L(
            'Um mercenário impiedoso de Valcoroa que empunha dois revólveres rúnicos e carrega um implante cibernético rubro no olho direito. Criado para pressionar tanto o Ativo quanto a Reserva adversária.',
            'A ruthless Valcrown mercenary wielding twin runic revolvers and a glowing crimson cybernetic right eye. Built to pressure both the opposing Active and Reserve.'
          ),
          points: [
            L('Dom — Mira Cibernética: ignora Resistência, reduções de dano e proteções da Reserva inimiga.', 'Gift — Cybernetic Sight: ignores Resistance, damage reductions and enemy Reserve protection.'),
            L('Tiro Duplo (NN): causa 30 ao Ativo e dispara o segundo revólver em 1 criatura da Reserva (ou concentra 60 de dano se o inimigo não tiver Reserva!).', 'Twin Shot (NN): deals 30 to the Active and fires the second revolver at 1 Reserve creature (or focuses 60 damage if they have no Reserve!).'),
            L('Roleta do Pistoleiro (NNN): lança 3 moedas (+30 por Sol). Com 3 Sóis, descarta 1 Carga e Atordoa o alvo; com 0 Sóis, recarrega comprando 2 cartas!', 'Gunslinger’s Roulette (NNN): flip 3 coins (+30 per Sun). On 3 Suns, discard 1 Charge and Stun the target; on 0 Suns, reload by drawing 2 cards!')
          ],
          buttons: [
            { id: 'h5_01', label: L('Ver Kyle', 'View Kyle') },
            { id: 'h5_01v', label: L('Ver Variante (Espectral)', 'View Variant (Spectral)') }
          ]
        },
        {
          cardId: 'h5_02',
          badge: L('Neutra · Evolução & Variantes', 'Neutral · Evolution & Variants'),
          title: L('Cora & seu Gato Endemoniado', 'Cora & Her Demon Cat'),
          desc: L(
            'Uma garotinha de aparência frágil escoltada em tempo integral por um gato abissal de chifres e olhos incandescentes. Começa mais fraca que Kyle na forma Desperta, mas evolui para uma guardiã aterrorizante.',
            'A fragile-looking young girl guarded at all times by a horned abyssal cat with glowing eyes. Starts weaker than Kyle in her Awakened form, but evolves into a terrifying guardian.'
          ),
          points: [
            L('Cora Desperta (90 PV): o Dom Gato Guardião devolve 10 de dano em quem a ataca, enquanto Rosnado Maldito enfraquece o próximo golpe inimigo em 20.', 'Awakened Cora (90 HP): Guardian Cat reflects 10 damage back at attackers while Cursed Hiss weakens the enemy’s next hit by 20.'),
            L('Cora, Dama do Gato Abissal (Ascendida · 160 PV): Pacto Felino reduz 10 de dano recebido e contra-ataca com 20 de dano!', 'Cora, Lady of the Abyssal Cat (Ascended · 160 HP): Feline Pact reduces incoming damage by 10 and retaliates for 20!'),
            L('Garras do Protetor (NN): causa 50 — e dispara para 90 de dano se Cora já estiver ferida! Fúria do Gato Abissal (NNN) causa 80, Enlouquece e ergue guarda de −20.', 'Protector’s Claws (NN): deals 50 — surging to 90 damage if Cora is already damaged! Abyssal Cat Fury (NNN) deals 80, Maddens and raises a −20 guard.')
          ],
          buttons: [
            { id: 'h5_02', label: L('Ver Cora', 'View Cora') },
            { id: 'h5_03', label: L('Ver Ascendida', 'View Ascended') },
            { id: 'h5_02v', label: L('Var. Lua Sangrenta', 'Blood Moon Var.') },
            { id: 'h5_03v', label: L('Var. Eclipse', 'Eclipse Var.') }
          ]
        }
      ],
      whereToFind: L(
        'Onde encontrar: Novo pacote "Selos dos Sem-Bandeira" no Santuário (2 criaturas Neutras garantidas!), além de Selos de Orvalon, Selos de Valcoroa, Hoste de Almas, Galeria de Reflexos, Baú do Coliseu e Selo Áureo.',
        'Where to pull: New "Bannerless Seals" booster in the Sanctum (2 guaranteed Neutral creatures!), plus Seals of Orvalon, Seals of Valcrown, Host of Souls, Gallery of Reflections, Coliseum Chest and Golden Seal.'
      ),
      shopPack: 'aff_neu',
      highlights: [
        L('<b>Novas animações de ataque:</b> Tempestade de Crânios agora cai do céu sobre o inimigo, além de raios celestes, chuva de flechas, meteoros, feixes laser, tiros duplos do Kyle e garras demoníacas da Cora.', '<b>New attack animations:</b> Skull Storm now rains down from above, alongside sky lightning, arrow rain, meteors, energy beams, Kyle’s twin gunshots and Cora’s demonic claws.'),
        L('<b>Energização nas bordas + áudio impactante:</b> sem símbolos sobre a carta — cada Carga agora percorre a borda (raios na Energética, fogo na Ígnea, luz dourada na Sagrada, sombras na Oculta) com sons encorpados.', '<b>Card-border Charge VFX + punchy audio:</b> no center symbols — each Charge now energizes the card border (lightning for Storm, fire for Ember, golden light for Sacred, dark wisps for Occult) with impactful SFX.'),
        L('<b>Visual & combate:</b> splatter de sangue mais particuloso, barras de vida glossy e correção de camada para cartas jogadas sempre ficarem acima do Ativo.', '<b>Visuals & combat:</b> more particulate blood splatter, glossy HP bars and layer fix so played/dragged cards always stay on top of the Active.'),
        L('<b>Atualização in-app (Android):</b> assinatura fixa configurada diretamente no Gradle para corrigir o erro de compatibilidade de pacote nas próximas atualizações.', '<b>Android in-app updates:</b> fixed keystore explicitly wired into Gradle to eliminate package compatibility errors on future updates.')
      ]
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
