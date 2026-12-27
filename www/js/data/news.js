/* Almas de Orvalon — central de Novidades / Notas de Atualização
   Para adicionar uma nova atualização no futuro, basta incluir um novo objeto no início de G.NEWS. */
(function (root) {
  const G = root.G;
  const L = (pt, en) => ({ pt, en });

  G.NEWS = [
    {
      id: 'v1_21_0_unique_heroes',
      version: 'v1.21.0',
      date: L('27 Dez 2026', 'Dec 27, 2026'),
      tag: L('Habilidades Únicas · Novos Heróis & D6 3D', 'Unique Abilities · New Heroes & 3D D6'),
      title: L('Habilidades Únicas (Dado 3D), Merilel, Nova, Demônios Circenses & Troca de Postos!', 'Unique Abilities (3D D6), Merilel, Nova, Circus Demons & Changing of the Guard!'),
      bannerArt: 'u_02',
      summary: L(
        'As lendárias Habilidades Únicas chegaram com um Dado 3D temático (rolável ao chacoalhar o celular!) e já foram recalibradas matematicamente com Input RNG para premiar decisões táticas. Também estreiam 3 novos personagens Incomuns — Merilel, Nova e Os Demônios Circenses — e o novo efeito Troca de Postos!',
        'Legendary Unique Abilities have arrived with a thematic 3D D6 (shake your phone to roll!) and are mathematically tuned with Input RNG to reward tactical choices. Joining them: 3 new Uncommon characters — Merilel, Nova and The Circus Demons — plus the new Changing of the Guard effect!'
      ),
      spotlights: [
        {
          cardId: 'u_02',
          badge: L('Lendárias · Máx. 1 por Deck · Dado 3D', 'Legendary · Max 1 per Deck · 3D D6'),
          title: L('Habilidades Únicas: Cura, Julgamento Celeste & Banimento', 'Unique Abilities: Heal, Celestial Judgment & Banishment'),
          desc: L(
            'Um novo tipo de carta especial cujo poder depende de um D6 rúnico em 3D! Cada deck pode levar no máximo 1 Habilidade Única, transformando o dado em um momento decisivo sem poluir a consistência do duelo.',
            'A new special card type powered by a runic 3D D6! Each deck may run at most 1 Unique Ability, turning the die roll into a dramatic climax without undermining deck consistency.'
          ),
          points: [
            L('Cura (Lendária): role 1 D6 primeiro; depois escolha 1 criatura aliada para curar 20 + (10 × dado) (30 a 80 PV) e purificar todas as Condições.', 'Heal (Legendary): roll 1 D6 first; then choose 1 ally creature to heal 20 + (10 × die) (30–80 HP) and cleanse all Conditions.'),
            L('Julgamento Celeste (Lendária): role 1 D6; um raio celeste causa ao Ativo inimigo o maior dano base do seu Ativo + (10 × dado, até +60). Encerra seu turno.', 'Celestial Judgment (Legendary): roll 1 D6; a sky bolt deals your Active’s highest base damage + (10 × die, up to +60) to the enemy Active. Ends your turn.'),
            L('Banimento (Lendária): role 1 D6 primeiro (1–2: 1t · 3–4: 2t · 5–6: 3t do oponente); depois bana 1 criatura inimiga (Ativo ou Reserva) preservando Cargas e Relíquia até retornar.', 'Banishment (Legendary): roll 1 D6 first (1–2: 1t · 3–4: 2t · 5–6: 3t opponent turns); then banish 1 enemy creature (Active or Reserve), keeping Charges & Relic until it returns.')
          ],
          buttons: [
            { id: 'u_01', label: L('Ver Cura', 'View Heal') },
            { id: 'u_02', label: L('Ver Julgamento', 'View Judgment') },
            { id: 'u_03', label: L('Ver Banimento', 'View Banishment') }
          ]
        },
        {
          cardId: 'h5_10',
          badge: L('Novos Personagens · Incomuns', 'New Characters · Uncommon'),
          title: L('Merilel, Nova & Os Demônios Circenses', 'Merilel, Nova & The Circus Demons'),
          desc: L(
            'Três novas criaturas com artes inéditas chegam para fortalecer estratégias Primais, Sagradas e Ocultas!',
            'Three brand-new creatures with bespoke artwork arrive to bolster Primal, Sacred and Occult decks!'
          ),
          points: [
            L('Merilel (Primal · 90 PV · Fraqueza Ígnea): Triplo Ataque (NN · 20 + moeda para 10 em até 2 da Reserva) e Ataque Fatal (NNN · 40 + 2 moedas para 20 em até 2 da Reserva).', 'Merilel (Primal · 90 HP · Ember Weakness): Triple Shot (NN · 20 + coin for 10 to up to 2 Reserve) and Fatal Strike (NNN · 40 + 2 coins for 20 to up to 2 Reserve).'),
            L('Nova (Sagrada · 90 PV): Dom Invólucro Sagrado (−20 de dano recebido) e Choque Equalizador (SN · 30 + moeda para Atordoar).', 'Nova (Sacred · 90 HP): Sacred Shroud Gift (−20 damage taken) and Equalizing Shock (SN · 30 + coin to Stun).'),
            L('Os Demônios Circenses (Oculta · 100 PV): Hananon (O · 10 + moeda Veneno), Anon (ON · 20) e Atraxas (OON · 3 moedas × 10; 3 Sóis deixam em Transe).', 'The Circus Demons (Occult · 100 HP): Hananon (O · 10 + coin Poison), Anon (ON · 20) and Atraxas (OON · 3 coins × 10; 3 Suns inflict Trance).')
          ],
          buttons: [
            { id: 'h5_10', label: L('Ver Merilel', 'View Merilel') },
            { id: 'h5_11', label: L('Ver Nova', 'View Nova') },
            { id: 'h5_12', label: L('Ver Demônios', 'View Demons') }
          ]
        },
        {
          cardId: 'e2_29',
          badge: L('Efeito · Incomum', 'Effect · Uncommon'),
          title: L('Troca de Postos', 'Changing of the Guard'),
          desc: L(
            'Um momento cotidiano no pátio de treinamento: troque as Relíquias entre duas criaturas companheiras em jogo, respeitando afinidades!',
            'An everyday scene in the training yard: swap Relics between two allied creatures in play, respecting affinity restrictions!'
          ),
          points: [
            L('Permite passar rapidamente uma Relíquia ofensiva para o novo Ativo ou proteger um aliado ferido sem descartar nada.', 'Lets you swiftly hand an offensive Relic to your new Active or move a defensive one without discarding anything.')
          ],
          buttons: [
            { id: 'e2_29', label: L('Ver Troca de Postos', 'View Changing of the Guard') }
          ]
        }
      ],
      gallery: ['u_01', 'u_02', 'u_03', 'h5_10', 'h5_11', 'h5_12', 'e2_29'],
      whereToFind: L(
        'Onde encontrar: Habilidades Únicas em "Decretos dos Deuses", "Selo Áureo", "Relicário Lendário" e "Selos de Orvalon". Merilel, Nova e Os Demônios Circenses em "Hoste de Almas" e boosters de suas regiões. Troca de Postos em "Grimório Proibido"!',
        'Where to pull: Find Unique Abilities in "Decrees of the Gods", "Golden Seal", "Legendary Reliquary" and "Seals of Orvalon". Find Merilel, Nova and The Circus Demons in "Host of Souls" and their region boosters. Find Changing of the Guard in "Forbidden Grimoire"!'
      ),
      shopPack: 'decretos',
      shopTab: 'kind',
      highlights: [
        L('<b>Zoom de Texto Acessível:</b> ao inspecionar qualquer carta (inclusive durante o duelo), alterne para Texto Ampliado (100% a 180%) para ler Doms, ataques, fraquezas e lore com alto contraste.', '<b>Accessible Card Text Zoom:</b> when inspecting any card (including mid-duel), toggle to Text Zoom (100%–180%) to read Gifts, attacks, weaknesses and lore in high contrast.'),
        L('<b>Promoções Sazonais na Loja:</b> selos selecionados agora entram em oferta especial ao longo do ano, com desconto cumulativo no pacote de 5×!', '<b>Seasonal Shop Sales:</b> selected seals now rotate through special limited-time discounts year-round, stacking with the 5× bundle discount!'),
        L('<b>Inglês 100% revisado & HUD 3D:</b> detalhes de runas no log de batalha e botões de câmera/zoom traduzidos corretamente; etiquetas flutuantes de efeitos (Weak/Expose/Condições) super legíveis em 3D e feixe suave com névoa mística na Ascensão!', '<b>Complete English Fixes & 3D HUD:</b> battle log rune details and camera/zoom controls properly localized; crisp floating 3D status badges (Weak/Expose/Conditions) visible from afar plus a soft volumetric beam and mystical fog on Ascension!'),
        L('<b>Correção do Atualizador Android:</b> o app agora lê diretamente a versão nativa instalada no APK, eliminando o loop de atualização.', '<b>Android Updater Fix:</b> the app now reads the native installed APK version directly, eliminating the update loop.')
      ]
    },
    {
      id: 'v1_19_0_vespera_poison_mkt',
      version: 'v1.19.0',
      date: L('25 Dez 2026', 'Dec 25, 2026'),
      tag: L('Nova Lendária · Anti-Veneno & Mercado', 'New Legend · Anti-Poison & Market'),
      title: L('Vespera, a Ceifadora Errante, Contra-Veneno & Vitrine Visual no Mercado!', 'Vespera the Wandering Reaper, Poison Counters & Visual Market Picker!'),
      bannerArt: 'h5_09',
      summary: L(
        'Uma nova criatura Lendária Neutra surge em Orvalon — Vespera, a Ceifadora Errante, acompanhada de duas variantes exclusivas (Espectral e Lua Sangrenta), todas com artes próprias em ângulos diferenciados! Chegam também duas novas respostas táticas contra decks de Veneno (Sangria de Sanguessugas e a Armadilha Espelho Peçonhento), a nova vitrine visual estilo Coleção para escolher cartas no Mercado e identidades 100% originais para os formatos do Coliseu.',
        'A new Neutral Legendary creature enters Orvalon — Vespera, the Wandering Reaper, accompanied by two exclusive variants (Spectral and Blood Moon), each with distinct custom art and angles! Also arriving: two new tactical answers against Poison decks (Leech Bloodletting and the Venomous Mirror Trap), a Collection-style visual card picker in the Market, and fully original Coliseum competitive format names.'
      ),
      spotlights: [
        {
          cardId: 'h5_09',
          badge: L('Neutra · Lendária · 2 Variantes Exclusivas', 'Neutral · Legendary · 2 Exclusive Variants'),
          title: L('Vespera, a Ceifadora Errante (+ Espectral & Lua Sangrenta)', 'Vespera, the Wandering Reaper (+ Spectral & Blood Moon)'),
          desc: L(
            'A primeira Lendária Neutra de Orvalon encaixa em qualquer deck! Equipada com sua foice colossal e o Dom Caça Implacável (ignora Resistência, reduções de dano e proteções da Reserva), Vespera chega com três artes exclusivas em ângulos cinematográficos distintos: Base, Espectral e Lua Sangrenta.',
            'Orvalon’s first Neutral Legend fits into any deck! Wielding her colossal scythe and the Relentless Hunt Gift (ignores Resistance, damage reductions and Reserve protection), Vespera debuts with three distinct custom artworks and angles: Base, Spectral and Blood Moon.'
          ),
          points: [
            L('Vespera Base (Lendária · 260 PV): Ceifa Crescente (NN · 50 + 20 na Reserva) e Foice do Ocaso (NNNN · 130 + 40 em feridos + cura 20).', 'Vespera Base (Legendary · 260 HP): Crescent Reap (NN · 50 + 20 Reserve) and Scythe of Dusk (NNNN · 130 + 40 vs damaged + heal 20).'),
            L('Variante Espectral: ataque de precisão (snipe) em qualquer alvo, recuo reduzido e reposicionamento ágil após o golpe.', 'Spectral Variant: snipe strike on any enemy creature, reduced retreat cost and agile post-attack switching.'),
            L('Variante Lua Sangrenta: agressividade máxima com +10 de dano nos golpes e dreno de vida no golpe principal.', 'Blood Moon Variant: maximum aggression with +10 attack damage and life drain on her signature strike.')
          ],
          buttons: [
            { id: 'h5_09', label: L('Ver Vespera', 'View Vespera') },
            { id: 'h5_09vs', label: L('Ver Espectral', 'View Spectral') },
            { id: 'h5_09vb', label: L('Ver Lua Sangrenta', 'View Blood Moon') }
          ]
        },
        {
          cardId: 't1_16',
          badge: L('Armadilha & Efeito · Contra-Veneno', 'Trap & Effect · Anti-Poison'),
          title: L('Espelho Peçonhento & Sangria de Sanguessugas', 'Venomous Mirror & Leech Bloodletting'),
          desc: L(
            'Decks de Veneno agora enfrentam duas novas respostas poderosas com artes inéditas: a Armadilha Espelho Peçonhento anula o envenenamento inimigo e o devolve direto ao Ativo adversário, enquanto o Efeito Sangria de Sanguessugas remove Veneno e recupera até 50 de vida!',
            'Poison decks now face two powerful new answers with brand-new art: the Venomous Mirror Trap cancels enemy Poison and reflects it straight back onto the opponent’s Active, while the Leech Bloodletting Effect cleanses Poison and heals up to 50 damage!'
          ),
          points: [
            L('Espelho Peçonhento (Armadilha · Rara): quando o oponente tentar Envenenar seu Ativo (por ataque, Dom, Efeito ou Relíquia), anula o Veneno e Envenena o Ativo dele em seu lugar.', 'Venomous Mirror (Trap · Rare): whenever the opponent tries to Poison your Active (via attack, Gift, Effect or Relic), prevents it and Poisons their Active instead.'),
            L('Sangria de Sanguessugas (Efeito · Comum): remove Veneno do seu Ativo e cura 30 de dano (ou 50 de dano se ele estava Envenenado!).', 'Leech Bloodletting (Effect · Common): removes Poison from your Active and heals 30 damage (or 50 if it was Poisoned!).')
          ],
          buttons: [
            { id: 't1_16', label: L('Ver Espelho Peçonhento', 'View Venomous Mirror') },
            { id: 'e2_26', label: L('Ver Sangria de Sanguessugas', 'View Leech Bloodletting') }
          ]
        },
        {
          cardId: 'e2_27',
          badge: L('Efeitos · Troca de Relíquias', 'Effects · Relic Swapping'),
          title: L('Permuta do Relicário & Forja do Relicário', 'Reliquary Swap & Reliquary Reforge'),
          desc: L(
            'Duas novas cartas táticas para adaptar seus equipamentos no meio do duelo: Permuta do Relicário troca a Relíquia ligada a uma criatura por outra da sua mão (devolvendo a antiga para a mão), enquanto Forja do Relicário busca uma nova Relíquia direto do deck e embaralha a antiga de volta!',
            'Two new tactical cards to adapt your gear mid-duel: Reliquary Swap exchanges a creature’s attached Relic with one from your hand (returning the old Relic to hand), while Reliquary Reforge fetches a compatible Relic straight from your deck and shuffles the old one back!'
          ),
          points: [
            L('Permuta do Relicário (Incomum): troque a Relíquia de uma criatura em jogo com uma Relíquia compatível da sua mão.', 'Reliquary Swap (Uncommon): swap an in-play creature’s Relic with a compatible Relic from your hand.'),
            L('Forja do Relicário (Rara): troque a Relíquia de uma criatura em jogo por uma Relíquia compatível direto do seu deck.', 'Reliquary Reforge (Rare): swap an in-play creature’s Relic for a compatible Relic straight from your deck.')
          ],
          buttons: [
            { id: 'e2_27', label: L('Ver Permuta do Relicário', 'View Reliquary Swap') },
            { id: 'e2_28', label: L('Ver Forja do Relicário', 'View Reliquary Reforge') }
          ]
        }
      ],
      gallery: ['h5_09', 'h5_09vs', 'h5_09vb', 'e2_26', 't1_16', 'e2_27', 'e2_28'],
      whereToFind: L(
        'Onde encontrar: Vespera e suas variantes em "Selos dos Sem-Bandeira", "Reflexos: Espectral", "Reflexos: Lua Sangrenta", "Relicário Lendário" e "Selos de Orvalon". Sangria de Sanguessugas, Permuta do Relicário e Forja do Relicário em "Grimório Proibido" e Espelho Peçonhento em "Câmara das Armadilhas"!',
        'Where to pull: Find Vespera & her variants in "Bannerless Seals", "Reflections: Spectral", "Reflections: Blood Moon", "Legendary Reliquary" and "Seals of Orvalon". Find Leech Bloodletting, Reliquary Swap & Reliquary Reforge in "Forbidden Grimoire" and Venomous Mirror in "Chamber of Traps"!'
      ),
      shopPack: 'aff_neu',
      shopTab: 'theme',
      ctaNav: ['market', 'dash'],
      ctaLabel: L('Ver Novo Seletor no Mercado', 'Try New Market Picker'),
      highlights: [
        L('<b>Novo Layout Unificado de Cartas (2D e 3D):</b> a cor de cada Afinidade agora marca toda a moldura e detalhes da carta, cartas Lendárias expandem a arte sobre as bordas com um brilho cortante percorrendo o perímetro periodicamente, e o modo 3D foi totalmente uniformizado com o design clássico.', '<b>Unified Card Design (2D & 3D):</b> Affinity colors now define the full card frame and accents, Legendary cards feature expanded borderless art with a sweeping edge glint, and 3D cards now match the classic layout uniformly.'),
        L('<b>Animações Aprimoradas (Cargas & Condições):</b> inserção de Cargas em 3D detalhado no estilo do mobile e efeitos de Condições mais intensos — com Veneno muito mais verde e nocivo!', '<b>Upgraded Animations (Charges & Conditions):</b> detailed 3D Charge attachment animations matching the mobile style plus richer Condition VFX — with a much greener, deadlier Poison effect!'),
        L('<b>Seletor Visual no Mercado (estilo Coleção):</b> ao escolher cartas para vender, trocar, leiloar ou penhorar, agora abre uma tela completa com suas cartas, busca por nome, filtros por tipo/afinidade/raridade e classificação por valor de mercado, raridade ou cópias.', '<b>Collection-Style Market Card Picker:</b> when picking cards to sell, trade, auction or pledge, a full visual grid now opens with name search, type/affinity/rarity filters and sorting by market value, rarity or copies.'),
        L('<b>Identidade própria nos Formatos do Coliseu:</b> os 4 formatos ranqueados agora carregam nomes originais de Orvalon — Ordem de Valcoroa, Era Livre, Voto de Sangue e Provação das Luas.', '<b>Original Coliseum Format Identities:</b> the 4 ranked formats now carry original Orvalon names — Valcrown Order, Unbound Era, Blood Oath and Lunar Trial.')
      ]
    },
    {
      id: 'v1_18_0_bigwheel',
      version: 'v1.18.0',
      date: L('19 Dez 2026', 'Dec 19, 2026'),
      tag: L('86 Runas · Grimório 3D & Economia', '86 Runes · 3D Grimoire & Economy'),
      title: L('A Grande Roda dos Cinco (86 Runas), Grimório com Flip 3D & Tributos!', 'The Great Wheel of the Five (86 Runes), 3D Flip Grimoire & Taxes!'),
      bannerArt: 'h2_14',
      summary: L(
        'A Roda dos Cinco foi massivamente expandida para 86 runas interconectadas com árvore de dependências ao estilo Path of Exile, orçamento ampliado para 24 pontos (até 2 Quintessências!), Grimório com animação de flip 3D ao trocar de página, compra de novas páginas e indicador visual violeta uniforme em 2D, 3D e Log de Batalha!',
        'The Wheel of the Five has been massively expanded to 86 interconnected runes with Path-of-Exile-style dependencies, 24-point budget (up to 2 Quintessences!), 3D page-flip Grimoire, purchasable extra pages, and a uniform violet runic indicator across 2D, 3D and Battle Log!'
      ),
      spotlights: [
        {
          cardId: 'h2_14',
          badge: L('86 Runas · 18 Quintessências', '86 Runes · 18 Quintessences'),
          title: L('Árvore Passiva Gigante & Indicador Rúnico Uniforme', 'Massive Passive Tree & Unified Runic Indicator'),
          desc: L(
            'Cada um dos Cinco Deuses agora possui 15 runas ramificadas em 4 anéis de dependências, somadas a 11 runas do Anel Central — multiplicando exponencialmente as combinações de builds para seus decks! Sempre que uma runa dispara no duelo, ela brilha em violeta rúnico (#c084fc) tanto no 2D quanto no 3D e fica registrada no Log.',
            'Each of the Five Gods now features 15 branching runes across 4 dependency rings, plus 11 Central Ring runes — multiplying deck build diversity! Whenever a rune triggers in battle, it flashes in runic violet (#c084fc) uniformly in 2D and 3D and logs clearly.'
          ),
          points: [
            L('Grimório 3D: navegue pelas suas páginas com animação flip 3D e compre até 12 páginas usando Essência.', '3D Grimoire: flip through pages in 3D and buy up to 12 pages using Essence.'),
            L('Slots de Deck: limite inicial de 8 decks, com compra de slots permanentes extras usando Essência.', 'Deck Slots: 8 base deck slots, with purchasable permanent extra slots using Essence.'),
            L('Economia equilibrada: taxa de inscrição de 400 Essência nos Campeonatos, taxa de 150 Essência para abrir Leilões, impostos Territorial (4%) + Federal (3%) em todas as transações e detalhamento completo de juros + tributos (50%) no câmbio Essência → Coroas.', 'Balanced economy: 400 Essence Championship entry fee, 150 Essence auction opening fee, Territorial (4%) + Federal (3%) taxes on all market transactions, and full interest + tax breakdown (50%) on Essence → Crowns exchange.')
          ],
          buttons: [
            { nav: ['runes'], label: L('Abrir Roda dos Cinco', 'Open Wheel of the Five') },
            { nav: ['decks'], label: L('Ver Meus Decks', 'View My Decks') }
          ]
        }
      ],
      whereToFind: L(
        'Onde acessar: Abra "Roda dos Cinco" no Menu Principal para explorar as 86 runas e virar as páginas do Grimório em 3D!',
        'Where to access: Open "Wheel of the Five" from the Hub to explore all 86 runes and flip Grimoire pages in 3D!'
      ),
      ctaNav: ['runes'],
      ctaLabel: L('Explorar as 86 Runas', 'Explore 86 Runes')
    },
    {
      id: 'v1_17_0_bank_p2p',
      version: 'v1.17.0',
      date: L('19 Dez 2026', 'Dec 19, 2026'),
      tag: L('Online P2P · Banco & Boletim Econômico', 'Online P2P · Bank & Economic Bulletin'),
      title: L('Negociação Online ao Vivo (P2P), Banco de Valcoroa & Boletim Econômico!', 'Live Online Trading (P2P), Bank of Valcrown & Economic Bulletin!'),
      bannerUi: 'merchant',
      bannerArt: 'h5_08',
      summary: L(
        'O Mercado de Orvalon ganhou três grandes pilares: conecte-se com outro Invocador real por código na nova Bancada Online ao Vivo (para trocar, doar, vender e ver a coleção completa do outro jogador com cotação atual), gerencie empréstimos de Coroas com garantia e parcelas em Essência no Banco de Valcoroa, e acompanhe o Boletim Econômico do Mundo dos Invocadores que movimenta os preços em tempo real!',
        'Orvalon’s Market gains three major pillars: connect with another real Summoner by code at the new Live Online Trading Bench (trade, gift, sell and inspect each other’s full collection with live market quotes), manage collateralized Crown loans repaid in Essence installments at the Bank of Valcrown, and track the Summoners’ World Economic Bulletin that drives real-time prices!'
      ),
      spotlights: [
        {
          uiArt: 'merchant',
          badge: L('Online P2P · Código de Sala', 'Online P2P · Room Code'),
          title: L('Bancada de Negociação Online ao Vivo', 'Live Online Trading Bench'),
          desc: L(
            'Gere um código de 6 caracteres ou entre na sala de um amigo! Ambos acessam a mesma bancada em tempo real (Web, Desktop e Android) com visualização da coleção do outro jogador, cotação atual do Mercado, chat ao vivo e confirmação dupla anti-golpe.',
            'Generate a 6-character room code or join a friend’s bench! Both players see each other’s collections live, real-time Market quotes, live chat, and two-step anti-scam confirmation.'
          ),
          points: [
            L('Troque, doe ou venda cartas livremente com Coroas na mesma bancada.', 'Freely trade, gift or sell cards with Crowns on the same bench.'),
            L('Inspecione toda a coleção livre do outro jogador com busca e cotação atual.', 'Inspect the other player’s entire tradable collection with search and live quotes.'),
            L('Qualquer alteração destrava automaticamente a confirmação dos dois lados.', 'Any change automatically unlocks both confirmations for safety.')
          ],
          buttons: [
            { nav: ['market', 'online'], label: L('Abrir Bancada Online', 'Open Online Bench') },
            { nav: ['market', 'bank'], label: L('Ir para o Banco', 'Go to Bank') }
          ]
        }
      ],
      whereToFind: L(
        'Onde acessar: No Mercado de Orvalon, confira o Boletim Econômico no Painel e as novas abas "Online P2P" e "Banco"!',
        'Where to access: Inside Orvalon Market, check the Economic Bulletin on Dashboard and the new "Online P2P" and "Bank" tabs!'
      ),
      ctaNav: ['market', 'dash'],
      ctaLabel: L('Abrir Mercado de Orvalon', 'Open Orvalon Market'),
      highlights: [
        L('<b>Boletim Econômico & Pulse Setorial:</b> notícias diárias no mundo dos Invocadores valorizam ou derrubam afinidades, tipos, variantes e o Índice Orvalon.', '<b>Economic Bulletin & Sector Pulse:</b> daily world news shifts affinities, card types, variants and the Orvalon Index.'),
        L('<b>Banco de Valcoroa:</b> empréstimos de Coroas com cartas em garantia (até 70% da cotação), parcelamento em Essência, Score de Crédito, avisos de vencimento, restrições por atraso e liquidação automática em caso de inadimplência.', '<b>Bank of Valcrown:</b> collateralized Crown loans (up to 70% LTV), Essence installments, Credit Score, due notices, late restrictions and automatic collateral seizure on default.'),
        L('<b>Câmbio emergencial com ágio (40%):</b> opção disponível no Banco para comprar Coroas com Essência sem aposentar os boosters do Santuário.', '<b>Emergency high-spread exchange (40%):</b> available at the Bank without ever making Sanctum boosters obsolete.')
      ]
    },
    {
      id: 'v1_16_1_market',
      version: 'v1.16.1',
      date: L('19 Dez 2026', 'Dec 19, 2026'),
      tag: L('Economia Viva · Coroas & Leilões ao Vivo', 'Live Economy · Crowns & Live Auctions'),
      title: L('O Grande Mercado de Orvalon, Coroas, Leilões ao Vivo & Mestre Aldous!', 'The Grand Market of Orvalon, Crowns, Live Auctions & Master Aldous!'),
      bannerUi: 'merchant',
      bannerArt: 'h5_08',
      summary: L(
        'O Mercado de Valcoroa chegou com sua própria moeda exclusiva — as Coroas! Boosters continuam 100% em Essência, enquanto vendas, trocas e os novos Leilões Orgânicos ao Vivo giram em Coroas, com preços ancorados no custo real de booster, negociantes linha-dura em tempo real (30 min a horas) e os conselhos de Mestre Aldous!',
        'Valcrown’s Market arrives with its own dedicated currency — Crowns! Boosters stay 100% in Essence, while sales, trades and the new Organic Live Auctions run on Crowns, priced from real booster pull costs, with realistic hardball haggling (30m to hours) and advice from Master Aldous!'
      ),
      spotlights: [
        {
          uiArt: 'merchant',
          badge: L('Novo Personagem · Conselheiro', 'New Character · Advisor'),
          title: L('Mestre Aldous — O Avaliador de Valcoroa', 'Master Aldous — The Appraiser of Valcrown'),
          desc: L(
            'Um mercador veterano que analisa a sua coleção real em tempo real para ajudar você a movimentar seu inventário com inteligência — indicando fragmentos parados, cartas livres muito valorizadas para vender, pechinchas no mercado e rotas mais eficientes para cartas raras.',
            'A seasoned merchant who analyzes your real collection live to help optimize your inventory — spotting idle fragments, high-value spare cards to list, market bargains, and smarter routes for scarce cards.'
          ),
          points: [
            L('Painel Econômico ao vivo: acompanhe as Cartas Mais Procuradas, Mais Caras & Difíceis e Em Maior Quantidade, com histórico de 7 dias.', 'Live Market Dashboard: track Most Wanted, Most Expensive & Scarce, and Highest Supply cards with 7-day price trends.'),
            L('Chances reais de boosters mapeadas: toque em qualquer carta para ver a probabilidade exata em cada pacote e o valor justo sugerido de revenda.', 'Exact booster drop odds mapped: tap any card to see its real drop percentage in every pack and suggested resale range.'),
            L('Integrado para Desktop (painel lateral fixo) e Mobile (banner compacto + gaveta de conselhos).', 'Tailored for both Desktop (sticky sidebar) and Mobile (compact banner + advice drawer).')
          ],
          buttons: [
            { nav: ['market', 'dash'], label: L('Abrir Painel do Mercado', 'Open Market Dashboard') },
            { nav: ['market', 'clean'], label: L('Limpar Fragmentos', 'Clean Fragments') }
          ]
        },
        {
          cardId: 'h5_08',
          badge: L('Vendas · Trocas · Negociação Realista', 'Sales · Trades · Realistic Haggling'),
          title: L('Vendas, Trocas com Volta & Negociação Assíncrona', 'Sales, Essence-Boot Trades & Async Haggling'),
          desc: L(
            'Cartas difíceis de tirar em booster (como Timmy!) agora têm precificação justa que reflete sua escassez real. Compre direto, envie ofertas e receba contrapropostas que nem sempre são instantâneas — ou anuncie suas próprias cartas e negocie com compradores interessados!',
            'Hard-to-pull booster cards (like Timmy!) now have fair pricing reflecting their real scarcity. Buy outright, send offers and receive non-instant counter-offers — or list your own cards and haggle with interested buyers!'
          ),
          points: [
            L('Trocas personalizadas ao vivo: busque quem oferece a carta que você quer ou quem procura a carta que você tem, e negocie na Mesa de Troca com volta em Essência.', 'Live custom trades: search who offers the card you want or who seeks yours, and negotiate at the Live Trade Table with Essence differences.'),
            L('Conversão de Fragmentos Excedentes: transforme fragmentos de cartas com estoque cheio (ou sobras acima do limite) em Essência pura no Mercado ou direto na Forja.', 'Excess Fragment Conversion: turn fragments from maxed cards (or surplus above copy cap) into pure Essence in the Market or right in the Forge.'),
            L('Central de Notificações (sino no topo): receba alertas de vendas, ofertas, contrapropostas, lembretes de Campeonato (para não perder por W.O.), Novidades e Ciclo das Luas.', 'Notifications Center (top bell): get alerts for sales, offers, counter-offers, Championship reminders, News and Cycle of Moons.')
          ],
          buttons: [
            { nav: ['market', 'auctions'], label: L('Ir para Leilões ao Vivo', 'Go to Live Auctions') },
            { nav: ['market', 'sales'], label: L('Explorar Vendas', 'Browse Sales') },
            { nav: ['market', 'trades'], label: L('Ir para Trocas', 'Go to Trades') }
          ]
        }
      ],
      whereToFind: L(
        'Onde acessar: Novo botão "Mercado" na barra de navegação inferior/lateral e no Menu Principal, além do botão de sino de Notificações na barra superior!',
        'Where to access: New "Market" tab in the navigation bar and Hub menu, plus the Notifications bell in the top bar!'
      ),
      ctaNav: ['market', 'dash'],
      ctaLabel: L('Entrar no Mercado de Orvalon', 'Enter Orvalon Market'),
      highlights: [
        L('<b>Economia justa e realista:</b> preços calculados a partir da probabilidade matemática real de cada carta nos boosters do Santuário, com flutuação diária orgânica.', '<b>Fair & realistic economy:</b> prices derived from each card’s exact mathematical drop odds across Sanctum boosters, with organic daily fluctuation.'),
        L('<b>Negociação viva (não instantânea):</b> vendedores e compradores fictícios têm perfis próprios, ficam online ou em duelo e respondem com contrapropostas mesmo enquanto você navega por outras telas.', '<b>Living (non-instant) negotiation:</b> community buyers and sellers have distinct moods, reply faster when online or slower while in a match, and send counter-offers even while you browse other screens.'),
        L('<b>Limpeza rápida na Forja e no Mercado:</b> converta todos os fragmentos excedentes com 1 clique e acompanhe tudo pelo sino de Notificações.', '<b>One-click cleanup in Forge & Market:</b> convert all surplus fragments at once and track every update via the Notifications bell.')
      ]
    },
    {
      id: 'v_xmas_timmy',
      version: 'v1.15.3',
      date: L('18 Dez 2026', 'Dec 18, 2026'),
      tag: L('Especial de Natal · 10 Cartas', 'Christmas Special · 10 Cards'),
      title: L('Solstício Sombrio: Booster de Natal & Timmy, o Robô de Lava!', 'Dark Solstice: Christmas Booster & Timmy the Lava Robot!'),
      bannerArt: 'h5_04',
      summary: L(
        'O inverno caiu sobre Valcoroa trazendo 5 novas criaturas competitivas (10 cartas com suas variantes exclusivas)! Chega o Booster "Selos de Natal" com Pai Natal, Fantasma do Natal Presente, Fantasma do Natal Futuro e Krampus — além de Timmy, o primeiro autômato 100% robótico movido a lava com a nova mecânica de Superaquecimento e 3 habilidades!',
        'Winter has fallen upon Valcrown, bringing 5 new competitive creatures (10 cards including their exclusive variants)! Introducing the "Christmas Seals" booster featuring Father Christmas, Ghost of Christmas Present, Ghost of Christmas Yet to Come and Krampus — plus Timmy, a 100% robotic lava-core automaton with the all-new Overheat mechanic and 3 abilities!'
      ),
      spotlights: [
        {
          cardId: 'h5_04',
          badge: L('Sagrada · Épica · Booster de Natal', 'Sacred · Epic · Christmas Pack'),
          title: L('Pai Natal & Os Espíritos do Solstício', 'Father Christmas & The Solstice Spirits'),
          desc: L(
            'Três reforços Sagrados que não precisam evoluir e chegam prontos para brilhar em qualquer deck competitivo: Pai Natal (160 PV, cura todo o time no Entre Turnos), Fantasma do Natal Presente (150 PV, compra 1 carta por turno e cresce com sua Reserva) e Fantasma do Natal Futuro (130 PV, ceifador letal que amaldiçoa quem o derruba com 30 de dano)!',
            'Three Sacred powerhouses that need no evolution and enter ready to compete: Father Christmas (160 HP, heals your whole team Between Turns), Ghost of Christmas Present (150 HP, draws 1 card per turn and scales with your Reserve), and Ghost of Christmas Yet to Come (130 HP, grim reaper that curses its killer for 30 damage)!'
          ),
          points: [
            L('Pai Natal (Épica · 160 PV): Dom Dádiva do Solstício cura 10 de todo o time no Entre Turnos + Martelo da Noite Feliz (80+ de dano).', 'Father Christmas (Epic · 160 HP): Solstice Gift heals 10 from all your creatures Between Turns + Silent Night Hammer (80+ dmg).'),
            L('Fantasma do Natal Futuro (Rara · 130 PV): Dom Visão da Lápide devolve 30 de dano ao atacante ao cair + Dedo do Destino expõe (+20) para Foice do Amanhã (70+30).', 'Ghost of Christmas Yet to Come (Rare · 130 HP): Gravestone Vision curses its killer for 30 + Finger of Fate exposes (+20) for Scythe of Tomorrow (70+30).'),
            L('Fantasma do Natal Presente (Rara · 150 PV): Dom Banquete da Abundância compra 1 carta/turno + Tocha da Fartura cura o time e Chama do Agora bate até 100.', 'Ghost of Christmas Present (Rare · 150 HP): Feast of Plenty draws 1/turn + Torch of Plenty heals the team and Flame of the Present hits up to 100.')
          ],
          buttons: [
            { id: 'h5_04', label: L('Ver Pai Natal', 'View Father Christmas') },
            { id: 'h5_06', label: L('Ver Natal Presente', 'View Ghost Present') },
            { id: 'h5_05', label: L('Ver Natal Futuro', 'View Ghost Future') }
          ]
        },
        {
          cardId: 'h5_07',
          badge: L('Oculta · Épica · Booster de Natal', 'Occult · Epic · Christmas Pack'),
          title: L('Krampus — O Carrasco do Inverno', 'Krampus — Scourge of Winter'),
          desc: L(
            'O rival sombrio do Pai Natal chega na afinidade Oculta com 160 PV: suas Correntes do Castigo devolvem 20 de dano em qualquer atacante, Açoite de Bétula impede o recuo inimigo e Saco de Almas golpeia pesado (80) podendo arrancar cartas da mão adversária!',
            'Father Christmas’s dark rival storms into the Occult affinity with 160 HP: Chains of Punishment reflects 20 damage to attackers, Birch Scourge seals retreat, and Sack of Souls hits for 80 with a chance to rip a card from the opponent’s hand!'
          ),
          points: [
            L('Krampus (Épica · 160 PV): Dom Correntes do Castigo (20 de contra-dano ao ser atacado).', 'Krampus (Epic · 160 HP): Chains of Punishment (20 thorns damage when attacked).'),
            L('Açoite de Bétula (ON · 40): impede o Ativo adversário de recuar no próximo turno.', 'Birch Scourge (ON · 40): prevents the opponent’s Active from retreating next turn.'),
            L('Saco de Almas (OON · 80): na moeda Sol, o oponente descarta 1 carta aleatória da mão.', 'Sack of Souls (OON · 80): on Sun flip, opponent discards 1 random card from hand.')
          ],
          buttons: [
            { id: 'h5_07', label: L('Ver Krampus', 'View Krampus') },
            { id: 'h5_07v', label: L('Ver Krampus (Eclipse)', 'View Krampus (Eclipse)') }
          ]
        },
        {
          cardId: 'h5_08',
          badge: L('Ígnea · Épica · Nova Mecânica', 'Ember · Epic · New Mechanic'),
          title: L('Timmy — Robô de Lava & Superaquecimento', 'Timmy — Lava Robot & Overheat Mechanic'),
          desc: L(
            '100% mecânico, movido a lava pressurizada (com sangue de óleo preto!) e equipado com 3 habilidades: Timmy aquece +1 ponto no Entre Turnos após cada jogada sua enquanto Ativo (máx. 4). Seus ataques ficam devastadores conforme o núcleo ferve — mas se atingir 4/4 sem usar Esfriar (custo de 3 Cargas), Timmy EXPLODE causando dano total a si mesmo e 30 de dano a cada criatura da sua Reserva!',
            '100% mechanical, powered by pressurized lava (with black oil blood!) and sporting 3 abilities: Timmy heats up +1 during Between Turns after each of your turns while Active (max 4). His attacks scale massively as his core boils — but if he hits 4/4 without using Cool Down (3 Charges), Timmy EXPLODES for lethal self-damage plus 30 damage to every creature on your Reserve!'
          ),
          points: [
            L('Punho de Magma (I · 30+): +20 de dano por ponto de Calor (até 90 de dano por 1 Carga no Calor 3!).', 'Magma Piston (I · 30+): +20 damage per Heat counter (up to 90 damage for 1 Charge at Heat 3!).'),
            L('Canhão Vulcânico (IIN · 60+): +30 de dano por ponto de Calor (até 150 de dano no Calor 3!).', 'Volcanic Cannon (IIN · 60+): +30 damage per Heat counter (up to 150 damage at Heat 3!).'),
            L('Esfriar (INN · 3 Cargas): libera vapor, zera o Calor para 0/4 e evita aquecer naquele Entre Turnos.', 'Cool Down (INN · 3 Charges): vents steam, resets Heat to 0/4 and prevents overheating that turn.')
          ],
          buttons: [
            { id: 'h5_08', label: L('Ver Timmy', 'View Timmy') },
            { id: 'h5_08v', label: L('Ver Timmy (Ancestral)', 'View Timmy (Ancestral)') }
          ]
        }
      ],
      gallery: ['h5_04', 'h5_04v', 'h5_05', 'h5_05v', 'h5_06', 'h5_06v', 'h5_07', 'h5_07v', 'h5_08', 'h5_08v'],
      whereToFind: L(
        'Onde encontrar: Novo pacote "Selos de Natal" no Santuário (aba Temáticos — 2 cartas natalinas garantidas!) para Pai Natal, os Fantasmas do Natal e Krampus. Timmy pode ser encontrado em "Selos de Brasaforja", "Selos de Orvalon", "Hoste de Almas", "Baú do Coliseu" e "Selo Áureo"!',
        'Where to pull: New "Christmas Seals" booster in the Sanctum (Themed tab — 2 guaranteed Christmas cards!) for Father Christmas, the Christmas Ghosts and Krampus. Find Timmy in "Seals of Emberforge", "Seals of Orvalon", "Host of Souls", "Coliseum Chest" and "Golden Seal"!'
      ),
      shopPack: 'natal',
      shopTab: 'theme',
      highlights: [
        L('<b>Booster "Selos de Natal":</b> 2 cartas natalinas garantidas (base + variante/base) + 85% de chance de fragmentos natalinos para a Forja.', '<b>"Christmas Seals" Booster:</b> 2 guaranteed Christmas cards + 85% chance of Christmas Forge fragments.'),
        L('<b>Relógio de Calor ao vivo no tabuleiro:</b> acompanhe os 4 quartos vermelhos no canto superior direito da carta do Timmy enquanto está Ativo, com efeitos de vapor ao Esfriar e explosão vulcânica em 4/4.', '<b>Live Heat Clock on the board:</b> track the 4 red clock quarters on the top-right corner of Timmy’s card while Active, with steam-vent VFX on Cool Down and volcanic explosion at 4/4.'),
        L('<b>IA treinada para Superaquecimento:</b> oponentes controlados pela IA sabem quando usar Esfriar para salvar a Reserva ou arriscar tudo para vencer na hora!', '<b>Overheat-aware AI:</b> AI opponents know when to Cool Down to protect their Reserve or go nuclear for a winning KO!')
      ]
    },
    {
      id: 'v_ranked_comp',
      version: 'v1.14.0',
      date: L('18 Dez 2026', 'Dec 18, 2026'),
      tag: L('Ranqueadas · Md3 · Banlists', 'Ranked · Bo3 · Banlists'),
      title: L('Nova Era do Coliseu: Formatos Competitivos, Melhor de 3 & Banlists!', 'New Coliseum Era: Competitive Formats, Best of 3 & Banlists!'),
      bannerArt: 'e1_25',
      summary: L(
        'As partidas ranqueadas do Coliseu das Almas foram completamente reinventadas! Agora você pode disputar 4 formatos equilibrados (Ordem de Valcoroa, Era Livre, Voto de Sangue e Provação das Luas rotativa), escolher entre Partida Única (Md1) ou Melhor de 3 (Md3), consultar a Lista de Banimentos oficial de cada formato e até sortear uma Arena Aleatória antes de duelar.',
        'Ranked play in the Coliseum of Souls has been completely reinvented! You can now compete across 4 balanced formats (Valcrown Order, Unbound Era, Blood Oath and rotating Lunar Trial), choose Best of 1 (Bo1) or Best of 3 (Bo3), inspect each format’s Official Banlist, and roll a Random Arena before battle.'
      ),
      spotlights: [
        {
          cardId: 'r2_22',
          badge: L('Lista de Banimentos · Equilíbrio', 'Official Banlist · Balance'),
          title: L('Banlists Equilibradas por Formato', 'Balanced Per-Format Banlists'),
          desc: L(
            'Cada formato competitivo do Coliseu possui sua própria Lista de Banimentos para eliminar travas infinitas de recuo e disrupção excessiva de mão — preservando a criatividade sem punir decks justos. Toque em "Regras & Banlist" no Setup da Ranqueada ou valide seu deck em tempo real no Editor!',
            'Each competitive Coliseum format enforces its own curated Banlist to eliminate infinite retreat locks and oppressive hand disruption — keeping deckbuilding creative and fair. Open "Rules & Banlist" in Ranked Setup or validate live in the Deck Editor!'
          ),
          points: [
            L('Ordem de Valcoroa: limite Supremo de 1 Deus e 2 Lendas por deck + banlist enxuta (Sino Acorrentado e A Coroa Partida).', 'Valcrown Order: Supreme cap of 1 God & 2 Legends per deck + lean banlist (Chained Bell & The Shattered Crown).'),
            L('Era Livre: combos sem limite extra de Lendas/Deuses, com banlist oficial de 4 cartas anti-trava (+5% Elo e Estilhaços).', 'Unbound Era: unrestricted Legend/God combos balanced by a 4-card anti-lock banlist (+5% Elo & Shards).'),
            L('Voto de Sangue: Mono-Afinidade, Cópia Única (máx. 1 cópia por carta, exceto Cargas), sem Lendas e sem Deuses — com banlist própria (+15% Elo!).', 'Blood Oath: Mono-Affinity, Single Copy (max 1 copy per card except Charges), no Legends or Gods — with its own banlist (+15% Elo!).'),
            L('Provação das Luas: regras especiais que rotacionam toda semana — Forja Plebeia (Pauper C/U), Selo Único, Aço Puro e Vanguarda (+15% Elo!).', 'Lunar Trial: special rules rotating every week — Commoner’s Forge (Pauper C/U), Single Seal, Pure Steel and Vanguard (+15% Elo!).')
          ],
          buttons: [
            { id: 'r2_22', label: L('Ver Sino Acorrentado', 'View Chained Bell') },
            { id: 'e1_25', label: L('Ver A Coroa Partida', 'View Shattered Crown') },
            { id: 'r1_04', label: L('Ver Cetro das Contas', 'View Beaded Scepter') }
          ]
        },
        {
          cardId: 'e2_12',
          badge: L('Torneio · Melhor de 3 (Md3)', 'Tournament · Best of 3 (Bo3)'),
          title: L('Séries Melhor de 3 (Padrão Torneio)', 'Best of 3 Series (Tournament Standard)'),
          desc: L(
            'Prefere duelos rápidos ou séries táticas de campeonato? Agora você escolhe no Setup da Ranqueada entre Partida Única (Md1) e Melhor de 3 (Md3), com placar ao vivo no topo da tela e a regra oficial de escolha de ordem de turno entre os jogos!',
            'Prefer fast games or championship-style tactical series? Now you can pick Best of 1 (Bo1) or Best of 3 (Bo3) right in Ranked Setup, complete with a live series scoreboard and the official tournament turn-order rule between games!'
          ),
          points: [
            L('Quem vencer 2 jogos primeiro conquista a série (2×0 ou 2×1) contra o mesmo oponente.', 'First to 2 wins takes the series (2–0 or 2–1) against the same opponent.'),
            L('Regra oficial de Torneio: nos Jogos 2 e 3, quem perdeu o jogo anterior decide se quer começar (1º) ou jogar em segundo (2º)!', 'Official Tournament rule: in Games 2 and 3, the loser of the previous game chooses whether to go 1st or 2nd!'),
            L('Recompensas justas: Elo calculado uma única vez no fim da série com +35% de bônus na vitória, +50% XP/Estilhaços, 2 Fragmentos garantidos e maior chance de Essência Primordial.', 'Balanced rewards: Elo settles once at series end with +35% win bonus, +50% XP/Shards, 2 guaranteed Fragments and boosted Primordial Essence drop rate.')
          ],
          buttons: [
            { id: 'e2_12', label: L('Ver Olho do Céu', 'View Eye of the Sky') },
            { id: 'r2_06', label: L('Ver Baú Mímico', 'View Mimic Chest') },
            { id: 't1_10', label: L('Ver Anulação Arcana', 'View Arcane Negation') }
          ]
        }
      ],
      gallery: ['r2_22', 'e1_25', 'r2_06', 'e2_12', 'r1_04', 't1_10', 't1_05'],
      highlights: [
        L('<b>Arena Aleatória:</b> nova opção "🎲 Arena Aleatória" disponível na preparação de batalha (todos os modos e Multiplayer), sorteando entre todas as arenas já desbloqueadas — inclusive trocando a arena entre jogos na Md3!', '<b>Random Arena:</b> new "🎲 Random Arena" option available in Battle Setup (all modes & Multiplayer), rolling among all your unlocked arenas — even refreshing between Bo3 games!'),
        L('<b>Gerador Automático de Deck por Formato:</b> ainda não tem um deck pronto para Voto de Sangue ou Provação das Luas? Use o botão "Gerar Deck" direto no Setup Ranqueado para montar automaticamente um baralho 100% legal com a sua coleção.', '<b>One-Click Format Deck Builder:</b> don’t have a Blood Oath or Lunar Trial deck yet? Tap "Auto-Build Deck" right in Ranked Setup to generate a 100% legal deck from your collection.'),
        L('<b>Validador no Editor de Decks:</b> escolha o formato no topo do Construtor para visualizar selos de BANIDA/RESTRITA em tempo real e usar o Auto-completar respeitando as regras do formato.', '<b>Live Format Validator in Deck Editor:</b> select any format at the top of the Deck Editor to see BANNED/RESTRICTED badges live and keep Auto-Fill 100% format-legal.'),
        L('<b>IA 100% justa:</b> seus adversários nas Ranqueadas também respeitam integralmente as regras e a Lista de Banimentos do formato escolhido.', '<b>100% fair AI opponents:</b> ranked opponents strictly follow the exact same rules and Banlist of your chosen format.')
      ]
    },
    {
      id: 'v1_10_0',
      version: 'v1.10.0',
      date: L('17 Dez 2026', 'Dec 17, 2026'),
      tag: L('Nova Mecânica · 15 Cartas', 'New Mechanic · 15 Cards'),
      title: L('Selos Ocultos: Chegam as Cartas de Armadilha!', 'Hidden Seals: Trap Cards Arrive!'),
      bannerArt: 't1_05',
      summary: L(
        'A maior mudança tática de Orvalon chegou: você agora pode preparar 1 Carta de Armadilha virada para baixo no seu campo! O adversário sabe que existe um Selo Oculto à espreita, mas só descobre qual é quando cair na condição de ativação — interrompendo ataques, anulando feitiços, roubando Cargas ou virando o duelo no próprio turno inimigo.',
        'Orvalon’s biggest tactical shift has arrived: you can now set 1 Trap Card face-down on your side of the board! Your opponent sees a Hidden Seal waiting, yet only discovers which one when they trigger its condition — negating attacks, canceling spells, stealing Charges or flipping the duel on the enemy’s own turn.'
      ),
      spotlights: [
        {
          cardId: 't1_05',
          badge: L('Armadilha · Épica · Contra Ataque', 'Trap · Epic · On Attack'),
          title: L('Força do Espelho Sombrio', 'Dark Mirror Force'),
          desc: L(
            'Inspirada nos grandes clássicos de cartas armadilha: quando o adversário declara um ataque contra o seu Ativo, o espelho desperta, reduz o golpe em 30 e devolve 30 de dano no atacante e 30 em cada criatura da Reserva inimiga!',
            'Inspired by classic trap cards: when the opponent declares an attack against your Active, the mirror awakens, cuts the blow by 30 and reflects 30 damage to the attacker plus 30 to every enemy Reserve creature!'
          ),
          points: [
            L('Gatilho: quando o oponente declarar um ataque.', 'Trigger: when the opponent declares an attack.'),
            L('Reduz 30 de dano do ataque, devolve 30 ao atacante e 30 a toda a Reserva inimiga.', 'Reduces the attack’s damage by 30, deals 30 back to the attacker and 30 to all enemy Reserve creatures.'),
            L('Punição devastadora contra decks agressivos de campo cheio.', 'Devastating punishment against full-board aggro decks.')
          ],
          buttons: [
            { id: 't1_05', label: L('Ver Força do Espelho', 'View Mirror Force') },
            { id: 't1_04', label: L('Ver Muro de Ossos', 'View Wall of Bones') },
            { id: 't1_02', label: L('Ver Espelho da Ruptura', 'View Rupture Mirror') }
          ]
        },
        {
          cardId: 't1_10',
          badge: L('Armadilha · Épica · Contra Feitiço', 'Trap · Epic · On Spell'),
          title: L('Anulação Arcana & Contra-Jogadas', 'Arcane Negation & Counter-Plays'),
          desc: L(
            'As Armadilhas cobrem 7 gatilhos diferentes: Ataque, Carga ligada, Ascensão, Feitiço/Ação, Nocaute, Reserva e Relíquia/Deus. Com Anulação Arcana você cancela completamente o próximo Efeito ou Ação inimigo antes que ele resolva!',
            'Traps span 7 distinct triggers: Attack, Charge attached, Ascension, Spell/Action, KO, Reserve entry and Relic/God. With Arcane Negation you completely cancel the enemy’s next Effect or Action before it resolves!'
          ),
          points: [
            L('Anulação Arcana (Épica): cancela o próximo Efeito ou Ação do oponente e ainda faz você comprar 1 carta.', 'Arcane Negation (Epic): cancels the opponent’s next Effect or Action and lets you draw 1 card.'),
            L('Sifão Oculto (Rara): quando o oponente liga uma Carga, rouba aquela Carga direto para o seu Ativo!', 'Hidden Siphon (Rare): when the opponent attaches a Charge, steals it straight onto your Active!'),
            L('Pacto Póstumo (Rara): se o seu Ativo for nocauteado, causa 40 no atacante e compra 2 cartas para o contra-ataque.', 'Posthumous Pact (Rare): if your Active is KO’d, deals 40 to the attacker and draws 2 cards for the counter-strike.')
          ],
          buttons: [
            { id: 't1_10', label: L('Ver Anulação Arcana', 'View Arcane Negation') },
            { id: 't1_07', label: L('Ver Sifão Oculto', 'View Hidden Siphon') },
            { id: 't1_12', label: L('Ver Pacto Póstumo', 'View Posthumous Pact') }
          ]
        }
      ],
      gallery: [
        't1_01', 't1_02', 't1_03', 't1_04', 't1_05',
        't1_06', 't1_07', 't1_08', 't1_09', 't1_10',
        't1_11', 't1_12', 't1_13', 't1_14', 't1_15'
      ],
      whereToFind: L(
        'Onde encontrar: Novo pacote "Câmara das Armadilhas" no Santuário (aba Por Tipo — 5 Cartas de Armadilha garantidas, com 1 Rara+!), além de Selos de Orvalon, Decretos de Orvalon, Galeria de Reflexos e Baú do Coliseu.',
        'Where to pull: New "Chamber of Traps" booster in the Sanctum (By Type tab — 5 guaranteed Trap Cards with 1 Rare+!), plus Seals of Orvalon, Orvalon Decrees, Gallery of Reflections and Coliseum Chest.'
      ),
      shopPack: 'traps',
      shopTab: 'kind',
      highlights: [
        L('<b>Slot exclusivo de Selo Oculto:</b> até 1 Armadilha preparada por jogador (máx. 1 preparada por turno). Toque na sua própria Armadilha para espiar qual carta preparou; o inimigo vê apenas o selo fechado.', '<b>Dedicated Hidden Seal slot:</b> up to 1 Trap set per player (max 1 set per turn). Tap your own Trap to peek at it; your opponent only sees the sealed card back.'),
        L('<b>7 gatilhos reativos automáticos:</b> disparam no turno adversário ao declarar ataque, ligar Carga, Ascender, usar Efeito/Ação, nocautear, baixar criatura na Reserva ou equipar Relíquia/Deus.', '<b>7 automatic reactive triggers:</b> fire during the enemy turn on attack declaration, Charge attach, Ascension, Effect/Action cast, KO, Reserve summon or Relic/God equip.'),
        L('<b>IA e Deckbuilder completos:</b> a IA agora monta decks com Armadilhas e sabe prepará-las no momento certo; filtro "Armadilha" adicionado na Coleção e no Editor de Deck.', '<b>Full AI & Deckbuilder support:</b> the AI now runs Traps and sets them strategically; new "Trap" filter added to Collection and Deck Editor.')
      ]
    },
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
