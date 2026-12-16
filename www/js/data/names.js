/* Almas de Orvalon — base de nomes únicos de jogadores (IA)
   Inspirada em corpora públicos de nicks/gamertags (TCG, MOBA, MMO, FPS, Xadrez e comunidade BR/global).
   Garante 100% de unicidade case-insensitive entre todos os 1.680 jogadores do ranking e campeonatos. */
(function (root) {
  const G = root.G = root.G || {};

  // Nicks curados únicos inspirados em rankings públicos de jogos competitivos e comunidades BR/globais
  const CURATED = [
    // Comunidade BR & LatAm
    'KaduSombra', 'LuanVortice', 'BiaEclipse', 'ThiagoArcano', 'RafaFenix', 'CaioKaos', 'GabiLuar', 'VitorRuna',
    'MatheusNox', 'PedroAether', 'LucasKira', 'BrunaCorvo', 'DiegoBlaze', 'FelipeVex', 'JuValkiria', 'GuiSoberano',
    'TatiMistica', 'HenriqueGG', 'NandoBrasa', 'DudaCeleste', 'RenanCripta', 'LeticiaSol', 'JoaoLamina', 'MarinaVento',
    'IgorTempest', 'CamilaHex', 'BrunoOraculo', 'LauraCinzas', 'DaniloFuria', 'SofiaAlvor', 'GustavoOnyx', 'CarolNuvem',
    'RodrigoZed', 'AlineEstrela', 'FaelSombrio', 'ThaisEter', 'BrenoCoroa', 'ViniAco', 'LiviaRaiz', 'TecoLendario',
    'ZecaMago', 'DuduCavaleiro', 'ManuArqueira', 'LeoSepulcro', 'AnaVitral', 'NetoForja', 'KakaPaladino', 'RafaelaNyx',
    'MuriloGelo', 'IsabelaFogo', 'OtavioLuz', 'ClaraAbismo', 'KauaiLobo', 'MaluEspectro', 'YuriTrovoada', 'PietroFoice',
    'SandroDraco', 'HelenaRamo', 'ArturEscudo', 'LariFeitico', 'ErickGolem', 'NatiVampira', 'HeitorBardo', 'MirellaCaos',
    'CesarColosso', 'VickAurora', 'AndreRuptura', 'FabiDestino', 'BetoGrimorio', 'GiseleGarra', 'TadeuAlquim', 'LaisReliquia',
    'MateoSombra', 'SantiFuego', 'ValenNoche', 'NicoTormenta', 'CamiEstrella', 'TomiEspada', 'FacuGuerrero', 'LuchoRayo',
    'AgusLobo', 'MicaLuna', 'RamiFenix', 'JuliCeniza', 'FranCorvo', 'PauMistica', 'NachoVacio', 'SofiAurora',
    'GaelOcaso', 'IkerLlama', 'AlbaNiebla', 'HugoCuervo', 'NoaEscarcha', 'LeoTierra', 'MartoSello', 'FedeBruma',
    // Clássicos competitivos TCG / MOBA / Chess / MMO
    'Kestrel', 'Solvane', 'Mirek', 'Zephryx', 'Noxen', 'Lycoris', 'Dravenor', 'Pyrrhus', 'Calyx', 'Thornwick',
    'Vespera', 'Corvidae', 'Onyxion', 'Rivenfall', 'Solstice', 'Brimstone', 'Halcyon', 'Kitsune', 'Shinobi', 'Maverick',
    'Cipher', 'Vortex', 'ApexZero', 'Ghostline', 'Frostbyte', 'Ironclad', 'Duskborn', 'Grimwald', 'AshenOne', 'Nightowl',
    'Starforge', 'Runebreaker', 'Voidwalker', 'Soulweaver', 'Wraithkin', 'Stormcaller', 'Bloodmoon', 'Dreadlord', 'Sunblade', 'Moonveil',
    'AegisPrime', 'Cinderfall', 'Grimspire', 'HollowKing', 'JadeSerpent', 'ObsidianAce', 'PaleRider', 'Quicksilver', 'Ravenclawed', 'ScarletHex',
    'Tempestus', 'UmbraFang', 'ValiantSoul', 'Whisperwind', 'ZenithArc', 'Alderich', 'Balthazar', 'Cassian', 'DorianGray', 'Evander',
    'Fenrisulfr', 'GideonVane', 'Hesperos', 'Ignatius', 'Jormungand', 'Kaelith', 'Leander', 'Mordecai', 'Nereus', 'Orpheus',
    'Persephone', 'Quillon', 'Rowena', 'Seraphina', 'Tiberius', 'Ulrich', 'Valerian', 'Wulfric', 'Xander', 'Ysolde',
    'Zephyrus', 'Alaric', 'Bellatrix', 'CorvusMax', 'Demetrius', 'Elowen', 'FreyaStorm', 'Gawain', 'Helios', 'IsoldeV',
    'Kallisto', 'Lancelot', 'Morgana', 'Nimue', 'Oberon', 'Pandora', 'Quintus', 'Rhiannon', 'Sigurd', 'Tristan',
    // Estilo JP / KR / Ásia (romanizado)
    'KuroiNeko', 'AkiraBlade', 'RenjiZero', 'HarutoSan', 'KaitoWind', 'SoraNoir', 'YukiFrost', 'HanaPetal', 'TakedaX', 'KenjiRonin',
    'RyujiFlame', 'ShinjiArc', 'AoiMoon', 'MisakiStar', 'DaikiThunder', 'KazumaSoul', 'HinataSun', 'NatsukiMist', 'TakumiForge', 'YumiShadow',
    'MinhoGG', 'JisooStar', 'HyunWoo', 'SeojunAce', 'TaeYang', 'JiwonBlade', 'SangHoon', 'EunBi', 'DongHyun', 'HaNeul',
    'ChulSoo', 'YeonWoo', 'JaeMin', 'SooBin', 'KyungMin', 'BoRaMoon', 'HaneulSky', 'DoyunPro', 'SoraKaze', 'RaidenShi',
    'ShiroWolf', 'Kageyama', 'Hoshino', 'Tsukiko', 'FubukiIce', 'MikotoArc', 'YatoGod', 'GintokiS', 'ZeroTwoX', 'AlucardJP',
    // Estilo FPS / Esports / Streamers fictícios
    'NikoFlick', 'SashaCarry', 'MaxiClutch', 'ViktorOP', 'LukaDiff', 'OskarGG', 'MarekTop', 'TobyMid', 'LiamJungle', 'NoahADC',
    'TheoSupp', 'FinnBlitz', 'OwenSniper', 'EvanRush', 'CalebTank', 'MasonCrit', 'EthanMana', 'LoganDeck', 'AidenDraw', 'LucasCombo',
    'ChloeValk', 'EmmaFrost', 'MayaSpark', 'ZoePhantom', 'NoraSage', 'IrisFlame', 'LunaDrift', 'AriaPulse', 'ElenaWard', 'KlaraNova',
    'SvenViking', 'LarsHammer', 'BjornAxe', 'FrejNord', 'AstridIce', 'MikkelRun', 'KasperFox', 'EmilWolf', 'JonasPeak', 'NilsStorm',
    'PiotrKrak', 'KubaHex', 'TomekIron', 'AniaRose', 'ZosiaMist', 'MiloszArc', 'PawelGrim', 'DarekVoid', 'KamilEdge', 'BartekSun',
    'EnzoLobo', 'MarcoFero', 'LucaOmbra', 'GiuliaSole', 'ChiaraNotte', 'MatteoRe', 'AleDrago', 'FedeLampo', 'SimoVento', 'ValeStella',
    'TheoLame', 'HugoOmbre', 'ChloeLune', 'ManonFeu', 'LouisRoi', 'JulesVent', 'CamilleOr', 'BenoitCor', 'RomainFer', 'ClaireEau',
    'FelixGlut', 'LeonStahl', 'PaulNacht', 'HannahEis', 'LenaBlitz', 'JanFalke', 'MoritzErz', 'TimKlinge', 'KlaraMond', 'MaxSturm',
    // Estilo TCG / Xadrez / Estratégia
    'GambitKing', 'CheckmateX', 'TopDeckPro', 'ManaCurve', 'ControlFreak', 'AggroRush', 'TempoLord', 'ComboKing', 'MillMaster', 'Mulligan0',
    'LethalTurn4', 'BoardWipe', 'CardShark', 'DeckDoctor', 'DrawStep', 'GraveDigger', 'HandLock', 'FaceHunter', 'ValueTown', 'WinStreak',
    'EndgameGM', 'SicilianDef', 'QueenSac', 'KnightFork', 'BishopPair', 'RookLift', 'CastleLong', 'PawnStorm', 'BlunderFree', 'EloClimber',
    'DraftKing', 'SealedAce', 'BoosterLuck', 'FoilHunter', 'MythicRank', 'GrandMaster', 'Challenger1', 'DiamondHand', 'GoldTierGG', 'BronzeHero',
    'TurnOneKill', 'ZeroMana', 'FullBoard', 'LethalMath', 'TopDeckGod', 'ShuffleRng', 'CoinFlipWin', 'SoulHoarder', 'CrownSeeker', 'SealBreaker',
    // Criativos & engraçados de lobby online
    'PaoDeQueijo', 'CafeSemAcucar', 'PastelDeFlango', 'CoxinhaOP', 'CapivaraZen', 'CarameloRei', 'TatuBola', 'OnçaPintada', 'AraraAzul', 'TucanoBravo',
    'MandiocaFrita', 'TapiocaGG', 'AcaiComPaçoca', 'Churrasco99', 'FeijoadaMax', 'BrigadeiroX', 'BoloDeFuba', 'GatoDeBotas', 'LoboGuara', 'BotoCorDeRosa',
    'SaciPerere', 'CurupiraBR', 'BoitataFogo', 'CucaSombria', 'IaraLagoa', 'MulaSemCabeca', 'BichoPapao', 'ViraLataPro', 'GaloCego', 'CorujaNoturna',
    'PixelKnight', 'GlitchMage', 'LagSwitch', 'Ping999ms', 'AFK_Champ', 'NoScopeHex', 'CtrlAltDefeat', 'AltF4_Win', 'GG_EZ_No', 'TryHarder',
    'CoffeePowered', 'SleepyWizard', 'HungryDragon', 'LazyPaladin', 'TinyGolem', 'AngryBard', 'SneakyGoblin', 'BrokeSummoner', 'LuckyDice', 'CursedRNG'
  ];

  // Componentes para gerar o restante dos 1.680 nicks com variedade realista de jogos online
  const BR_FIRST = [
    'Leo', 'Rafa', 'Gui', 'Vini', 'Breno', 'Caio', 'Igor', 'Dudu', 'Luan', 'Kadu', 'Teco', 'Fael', 'Beto', 'Nando', 'Muri', 'Enzo',
    'Gael', 'Theo', 'Heitor', 'Davi', 'Bia', 'Gabi', 'Duda', 'Lari', 'Malu', 'Tati', 'Nati', 'Carol', 'Livia', 'Sofia', 'Clara', 'Manu',
    'Vick', 'Fabi', 'Lais', 'Nina', 'Luiza', 'Alice', 'Yuri', 'Kauai', 'Pietro', 'Erick', 'Otavio', 'Renan', 'Diego', 'Bruno', 'Lucas', 'Pedro',
    'Thiago', 'Matheus', 'Felipe', 'Gustavo', 'Rodrigo', 'Andre', 'Cesar', 'Sandro', 'Danilo', 'Artur', 'Henrique', 'Tadeu', 'Santi', 'Nico', 'Mateo', 'Valen'
  ];
  const GLOBAL_FIRST = [
    'Alex', 'Sam', 'Kai', 'Max', 'Zack', 'Jake', 'Cole', 'Ryan', 'Luke', 'Adam', 'Noah', 'Liam', 'Owen', 'Finn', 'Evan', 'Seth',
    'Jade', 'Kira', 'Nova', 'Maya', 'Zoe', 'Nora', 'Iris', 'Luna', 'Aria', 'Ruby', 'Mila', 'Cleo', 'Tara', 'Vera', 'Sora', 'Yuki',
    'Kaito', 'Ren', 'Hiro', 'Taro', 'Ken', 'Ryu', 'Jin', 'Hana', 'Mika', 'Aoi', 'Yumi', 'Sven', 'Lars', 'Erik', 'Nils', 'Emil',
    'Marek', 'Kuba', 'Piotr', 'Marco', 'Luca', 'Hugo', 'Louis', 'Jules', 'Felix', 'Leon', 'Paul', 'Dante', 'Nero', 'Ezio', 'Sora', 'Cloud'
  ];
  const FANTASY_A = [
    'Shadow', 'Night', 'Blood', 'Iron', 'Storm', 'Frost', 'Ember', 'Ash', 'Soul', 'Void', 'Star', 'Moon', 'Sun', 'Dark', 'Grim', 'Pale',
    'Crimson', 'Silver', 'Golden', 'Onyx', 'Cobalt', 'Jade', 'Amber', 'Violet', 'Scarlet', 'Obsidian', 'Arcane', 'Mystic', 'Astral', 'Runic', 'Eldritch', 'Cursed',
    'Sombra', 'Noite', 'Brasa', 'Ferro', 'Cinza', 'Alma', 'Vazio', 'Lua', 'Sol', 'Corvo', 'Lobo', 'Fogo', 'Gelo', 'Raio', 'Rubro', 'Negro',
    'Vex', 'Kael', 'Nyx', 'Thal', 'Drak', 'Vorn', 'Zeph', 'Morn', 'Syl', 'Ryn', 'Orin', 'Kyr', 'Mal', 'Ser', 'Val', 'Tor'
  ];
  const FANTASY_B = [
    'Blade', 'Fang', 'Claw', 'Wing', 'Heart', 'Crown', 'Throne', 'Walker', 'Weaver', 'Slayer', 'Hunter', 'Knight', 'Warden', 'Mage', 'Sage', 'Bane',
    'Spark', 'Flame', 'Tide', 'Wind', 'Crest', 'Veil', 'Shade', 'Wraith', 'Ghost', 'Wolf', 'Raven', 'Hawk', 'Fox', 'Viper', 'Drake', 'Lion',
    'Born', 'Bound', 'Fall', 'Rise', 'Strike', 'Break', 'Guard', 'Watch', 'Keeper', 'Lord', 'King', 'Queen', 'Ace', 'Zero', 'Prime', 'Core',
    'Rei', 'Mago', 'Lobo', 'Corvo', 'Furia', 'Lamina', 'Escudo', 'Selo', 'Orbe', 'Pacto', 'Fogo', 'Vento', 'Norte', 'Sul', 'Ouro', 'Aco'
  ];
  const CLAN_TAGS = [
    'ORV', 'BR', 'GG', 'PRO', 'TCG', 'KNG', 'SLY', 'NYX', 'SOL', 'IGN', 'OCC', 'VRT', 'DMN', 'ARC', 'VAL', 'ZEN', 'ACE', 'TOP', 'MVP', 'FOX'
  ];
  const SUFFIXES = [
    'GG', 'BR', 'TV', 'OP', 'HD', 'XD', 'Pro', 'Jr', 'Rx', 'Ex', 'Zero', 'Max', 'Neo', 'Lux', 'Nox', 'Vex', 'Rex', 'Zen', 'Ace', 'Fox'
  ];

  // Gera lista determinística de N nomes 100% únicos (case-insensitive)
  G.genUniquePlayerNames = function (count, seed) {
    const rng = G.rng(seed || 202607);
    const out = [];
    const seen = new Set();
    const tryAdd = (raw) => {
      if (!raw) return false;
      const clean = String(raw).trim().slice(0, 18);
      if (clean.length < 3) return false;
      const k = clean.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      out.push(clean);
      return true;
    };

    // 1. Primeiro embaralha e adiciona todos os nicks curados
    const base = CURATED.slice();
    rng.shuffle(base);
    for (let i = 0; i < base.length && out.length < count; i++) tryAdd(base[i]);

    // 2. Completa com padrões autênticos de gamertags até atingir exatamente `count` nomes únicos
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const p = rng();
      let cand = '';
      if (p < 0.28) {
        // Composto fantasia/gamer: ShadowFang, CrimsonWolf, LoboNorte
        const a = rng.pick(FANTASY_A), b = rng.pick(FANTASY_B);
        if (a.toLowerCase() === b.toLowerCase()) continue;
        const sep = rng() < 0.22 ? '_' : '';
        const num = rng() < 0.24 ? String(rng.int(98) + 2) : '';
        cand = a + sep + b + num;
      } else if (p < 0.52) {
        // Nome BR/global + sufixo gamer ou número: Rafa_GG, Luan97, MayaNox
        const fn = rng() < 0.55 ? rng.pick(BR_FIRST) : rng.pick(GLOBAL_FIRST);
        const q = rng();
        if (q < 0.42) cand = fn + (rng() < 0.35 ? '_' : '') + rng.pick(SUFFIXES);
        else if (q < 0.78) cand = fn + (rng() < 0.4 ? '_' : '') + (rng.int(989) + 10);
        else cand = fn + (rng() < 0.3 ? '_' : '') + rng.pick(FANTASY_B);
      } else if (p < 0.72) {
        // Tag competitiva: [ORV]Kael, BR_Luan, xNyx_7
        const tag = rng.pick(CLAN_TAGS);
        const core = rng() < 0.5 ? rng.pick(BR_FIRST) : rng.pick(GLOBAL_FIRST);
        const st = rng();
        if (st < 0.45) cand = tag + '_' + core + (rng() < 0.3 ? rng.int(99) : '');
        else if (st < 0.75) cand = core + '.' + tag.toLowerCase() + (rng() < 0.25 ? rng.int(9) : '');
        else cand = 'x' + core + rng.pick(SUFFIXES);
      } else if (p < 0.88) {
        // Handle curto com número estilo console/PC: Vex_404, Sora_88, Drak777
        const root = rng() < 0.5 ? rng.pick(FANTASY_A) : rng.pick(FANTASY_B);
        const sep = rng() < 0.45 ? '_' : (rng() < 0.25 ? '.' : '');
        const num = rng() < 0.5 ? (rng.int(90) + 10) : (rng.int(900) + 100);
        cand = root + sep + num;
      } else {
        // Nick de carta favorito estilo main: IgnarrMain, Zahra_99, OphanimGG
        const crIds = G.CARD_ORDER ? G.CARD_ORDER.filter((id) => G.CARDS[id] && G.CARDS[id].kind === 'creature' && !G.CARDS[id].variantOf) : [];
        if (!crIds.length) continue;
        const c = G.CARDS[rng.pick(crIds)];
        const word = c.name.pt.split(/[ ,\-]/)[0].replace(/[^A-Za-zÀ-ú]/g, '');
        if (word.length < 3) continue;
        cand = word + (rng() < 0.45 ? '_' : '') + (rng() < 0.5 ? rng.pick(['Main', 'One', 'Fan', 'GG', 'BR']) : String(rng.int(899) + 100));
      }
      tryAdd(cand);
    }
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
