// Ship, Drone, Module, and Campaign definitions (100% earnable via Core Fragments - zero IAP)
const APP_VERSION = 'v6.1';
const APP_BUILD_NAME = 'GALAKTİK KIYAMET';

const SHIP_CATALOG = [
    {
        id: 'viper',
        name: 'VIPER MK',
        sprite: 'ship_T_green.png',
        cost: 0,
        role: 'Hızlı Lazer Avcısı',
        desc: '+%15 atış hızı, çevik çoklu lazer yelpazesi',
        accentColor: '#00ffaa',
        visualScale: 1.0,
        specialType: 'standard',
        fireRateMult: 0.85,
        damageMult: 1.0,
        bonusHp: 0,
        bonusShield: 0,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 5,
        extraChains: 0,
        evolveCosts: [240, 520],
        stats: { dmg: 55, spd: 90, hp: 50, spc: 55 }
    },
    {
        id: 'titan',
        name: 'TITAN DREADNOUGHT',
        sprite: 'ship_T_orange.png',
        cost: 350,
        role: 'Ağır Zırhlı Topçu',
        desc: '+1 Can, +%25 mermi hasarı, heybetli zırhlı gövde',
        accentColor: '#ff9433',
        visualScale: 1.12,
        specialType: 'standard',
        fireRateMult: 1.02,
        damageMult: 1.25,
        bonusHp: 1,
        bonusShield: 0,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 5,
        extraChains: 0,
        evolveCosts: [300, 620],
        stats: { dmg: 80, spd: 65, hp: 85, spc: 65 }
    },
    {
        id: 'tesla',
        name: 'CRIMSON TESLA',
        sprite: 'ship_tesla_crimson.png',
        cost: 650,
        role: 'Şimşek Ustası',
        desc: 'T3\'ten itibaren sürekli Şimşek Işını + ekstra elektrik sıçraması',
        accentColor: '#ffdf4d',
        visualScale: 1.08,
        specialType: 'standard',
        fireRateMult: 0.94,
        damageMult: 1.12,
        bonusHp: 0,
        bonusShield: 1,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 3,
        extraChains: 1,
        evolveCosts: [360, 720],
        stats: { dmg: 78, spd: 82, hp: 68, spc: 92 }
    },
    {
        id: 'valkyrie',
        name: 'FROST VALKYRIE',
        sprite: 'ship_frost_valkyrie.png',
        cost: 850,
        role: 'Buz Kruvazörü',
        desc: 'Buz kristalleri düşmanları %45 yavaşlatır, +1 Kalkanla başlar',
        accentColor: '#66f0ff',
        visualScale: 1.14,
        specialType: 'frost',
        fireRateMult: 0.92,
        damageMult: 1.18,
        bonusHp: 1,
        bonusShield: 1,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 4,
        extraChains: 1,
        evolveCosts: [420, 820],
        stats: { dmg: 82, spd: 84, hp: 82, spc: 90 }
    },
    {
        id: 'phoenix',
        name: 'SOLAR PHOENIX',
        sprite: 'ship_solar_phoenix.png',
        cost: 1050,
        role: 'Alev Anka Kruvazörü',
        desc: 'Patlayıcı güneş mermileri çarpınca geniş ALAN HASARI (splash) vurur!',
        accentColor: '#ff6a1a',
        visualScale: 1.18,
        specialType: 'splash',
        fireRateMult: 0.95,
        damageMult: 1.32,
        bonusHp: 1,
        bonusShield: 1,
        bonusBombs: 1,
        startTier: 2,
        beamTier: 4,
        extraChains: 1,
        evolveCosts: [480, 920],
        stats: { dmg: 96, spd: 78, hp: 88, spc: 95 }
    },
    {
        id: 'eclipse',
        name: 'PHANTOM ECLIPSE',
        sprite: 'ship_phantom_eclipse.png',
        cost: 1250,
        role: 'Karanlık Madde Kruvazörü',
        desc: 'Tüm düşmanları DELİP GEÇEN geniş mor Karanlık Dalga (Void) atar!',
        accentColor: '#d055ff',
        visualScale: 1.16,
        specialType: 'void',
        fireRateMult: 0.9,
        damageMult: 1.35,
        bonusHp: 1,
        bonusShield: 1,
        bonusBombs: 1,
        startTier: 2,
        beamTier: 3,
        extraChains: 2,
        evolveCosts: [540, 1020],
        stats: { dmg: 98, spd: 88, hp: 84, spc: 98 }
    },
    {
        id: 'nova',
        name: 'OMEGA NOVA',
        sprite: 'ship_omega_nova.png',
        cost: 1500,
        role: 'Kozmik Amiral Gemisi',
        desc: 'En heybetli sancak gemisi: T2 + 2 Kalkan + 2 EMP + süper şimşek',
        accentColor: '#ffd966',
        visualScale: 1.22,
        specialType: 'standard',
        fireRateMult: 0.88,
        damageMult: 1.4,
        bonusHp: 2,
        bonusShield: 2,
        bonusBombs: 1,
        startTier: 2,
        beamTier: 3,
        extraChains: 2,
        evolveCosts: [600, 1150],
        stats: { dmg: 100, spd: 90, hp: 100, spc: 100 }
    }
];

const DRONE_CATALOG = [
    {
        id: 'pulse',
        name: 'NABIZ DRONU',
        cost: 0,
        icon: '💠',
        desc: 'T3+ (veya Overdrive) ile açılır, çift hızlı lazer sıkar'
    },
    {
        id: 'missile',
        name: 'FÜZE DRONU',
        cost: 400,
        icon: '🚀',
        desc: 'T1\'den itibaren aktif! Hedefe kilitlenen güdümlü füzeler atar'
    },
    {
        id: 'aegis',
        name: 'AEGIS KALKAN DRONU',
        cost: 550,
        icon: '🛡️',
        desc: 'T1\'den itibaren aktif! Lazer sıkar ve her 25 sn +1 Kalkan yeniler'
    }
];

const MODULE_CATALOG = [
    {
        id: 'magnet',
        name: 'MIKNATIS ÇİPİ',
        cost: 300,
        icon: '🧲',
        desc: 'Düşen tüm güçlendiricileri uzaktan (220px) gemiye çeker'
    },
    {
        id: 'crit',
        name: 'KRİTİK ÇEKİRDEK',
        cost: 450,
        icon: '💥',
        desc: '%22 ihtimalle 2x KRİTİK HASAR (CRIT!) vurur'
    },
    {
        id: 'overcharge',
        name: 'AŞIRI YÜKLEME',
        cost: 500,
        icon: '⚡',
        desc: 'Overdrive süresi +3 sn (10 sn) uzar, EMP hasarı +%40 artar'
    },
    {
        id: 'chrono',
        name: 'CHRONO KURTARMA',
        cost: 650,
        icon: '⏱️',
        desc: 'Her oyunda 1 kez ölürken seni kurtarır + dev şok dalgası patlatır'
    }
];

const CAMPAIGN_STAGES = [
    { id: 1, name: 'Sınır Karakolu', level: 1, waves: 5, boss: 'CYBER-HAWK', reward: 120 },
    { id: 2, name: 'Zehirli Kovan', level: 2, waves: 5, boss: 'SOLAR WYRM', reward: 160 },
    { id: 3, name: 'Mor Nebula', level: 3, waves: 5, boss: 'VOID MANTIS', reward: 200 },
    { id: 4, name: 'Kristal Kuşak', level: 4, waves: 5, boss: 'CRYSTAL TITAN', reward: 250 },
    { id: 5, name: 'Kızıl Yörünge', level: 5, waves: 5, boss: 'CYBER-HAWK II', reward: 300 },
    { id: 6, name: 'Güneş Fırtınası', level: 6, waves: 5, boss: 'SOLAR WYRM II', reward: 360 },
    { id: 7, name: 'Karanlık Yarık', level: 7, waves: 5, boss: 'VOID MANTIS II', reward: 420 },
    { id: 8, name: 'Buzul Çekirdek', level: 8, waves: 5, boss: 'CRYSTAL TITAN II', reward: 500 },
    { id: 9, name: 'İmparatorluk Kapısı', level: 9, waves: 5, boss: 'CYBER-HAWK III', reward: 600 },
    { id: 10, name: 'Galaksi Kalbi', level: 10, waves: 5, boss: 'SOLAR WYRM EX', reward: 800 }
];

const ROMAN_MK = ['', 'MK-I', 'MK-II', 'MK-III'];

function getShipConfig(shipId) {
    return SHIP_CATALOG.find(s => s.id === shipId) || SHIP_CATALOG[0];
}

function getDroneConfig(droneId) {
    return DRONE_CATALOG.find(d => d.id === droneId) || DRONE_CATALOG[0];
}

function getModuleConfig(modId) {
    return MODULE_CATALOG.find(m => m.id === modId) || null;
}
