// Ship, Drone, and Campaign definitions (100% earnable via Core Fragments - zero IAP)

const SHIP_CATALOG = [
    {
        id: 'viper',
        name: 'VIPER MK-I',
        sprite: 'ship_T_green.png',
        cost: 0,
        role: 'Hızlı Lazer Avcısı',
        desc: '+%15 atış hızı, çevik çoklu lazer yelpazesi',
        fireRateMult: 0.85,
        damageMult: 1.0,
        bonusHp: 0,
        bonusShield: 0,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 5,
        extraChains: 0
    },
    {
        id: 'titan',
        name: 'TITAN DREADNOUGHT',
        sprite: 'ship_T_orange.png',
        cost: 350,
        role: 'Ağır Zırhlı Topçu',
        desc: '+1 Can, +%25 mermi hasarı, ağır plazma topları',
        fireRateMult: 1.05,
        damageMult: 1.25,
        bonusHp: 1,
        bonusShield: 0,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 5,
        extraChains: 0
    },
    {
        id: 'tesla',
        name: 'CRIMSON TESLA',
        sprite: 'ship_tesla_crimson.png',
        cost: 650,
        role: 'Şimşek Ustası',
        desc: 'T3\'ten itibaren sürekli Şimşek Işını + ekstra elektrik sıçraması',
        fireRateMult: 0.95,
        damageMult: 1.1,
        bonusHp: 0,
        bonusShield: 1,
        bonusBombs: 0,
        startTier: 1,
        beamTier: 3,
        extraChains: 1
    },
    {
        id: 'nova',
        name: 'OMEGA NOVA',
        sprite: 'ship_omega_nova.png',
        cost: 1000,
        role: 'Kozmik Amiral',
        desc: 'T2 + Kalkan + 2 EMP ile başlar, +%20 hasar & süper şimşek',
        fireRateMult: 0.9,
        damageMult: 1.2,
        bonusHp: 1,
        bonusShield: 1,
        bonusBombs: 1,
        startTier: 2,
        beamTier: 4,
        extraChains: 2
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

function getShipConfig(shipId) {
    return SHIP_CATALOG.find(s => s.id === shipId) || SHIP_CATALOG[0];
}

function getDroneConfig(droneId) {
    return DRONE_CATALOG.find(d => d.id === droneId) || DRONE_CATALOG[0];
}
