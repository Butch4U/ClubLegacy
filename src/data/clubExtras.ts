import {
  CareerState,
  Club,
  ClubAmbitionId,
  Player,
  PresetClubOption,
} from '../types/game';

export interface PlayableCountry {
  id: string;
  name: string;
  code: string;
  leagueName: string;
  tagline: string;
  defaultFanbaseSuggestions: string[];
  clubs: (PresetClubOption & { fanbaseName: string })[];
}

export const PLAYABLE_COUNTRIES: PlayableCountry[] = [
  {
    id: 'england',
    name: 'England',
    code: 'ENG',
    leagueName: 'Albion Premier League',
    tagline: 'Relentless tempo, packed stands, and fierce title races.',
    defaultFanbaseSuggestions: ['The Northbank Ultras', 'Crown Faithful', 'Albion Army', 'Ironbridge Crew'],
    clubs: [
      {
        id: 'northgate_city',
        name: 'Northgate City',
        shortName: 'NGC',
        city: 'Manchester',
        stadiumName: 'Northgate Arena',
        fanbaseName: 'The Sky Blue Brigade',
        tierLabel: 'Albion Premier League',
        difficulty: 'Title Contender',
        boardObjective: 'Win the League Title',
        objectiveTargetPos: 1,
        budget: 24_000_000,
        avgRating: 78,
        crest: { shape: 'shield', pattern: 'halves', emblem: 'crown', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'Elite backing and championship expectations. Anything short of silverware brings board pressure.',
      },
      {
        id: 'westbridge_ath',
        name: 'Westbridge Athletic',
        shortName: 'WBA',
        city: 'London',
        stadiumName: 'Westbridge Park',
        fanbaseName: 'Bridge End Loyal',
        tierLabel: 'Albion Premier League',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Dominate Derbies',
        objectiveTargetPos: 2,
        budget: 21_000_000,
        avgRating: 77,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'eagle', primaryColor: '#DC2626', secondaryColor: '#F8FAFC' },
        description: 'Capital powerhouse renowned for high-tempo wing play and clinical finishing.',
      },
      {
        id: 'crown_albion',
        name: 'Crown Albion',
        shortName: 'CRA',
        city: 'Birmingham',
        stadiumName: 'Royal Crown Ground',
        fanbaseName: 'The Royalists',
        tierLabel: 'Albion Premier League',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 15_500_000,
        avgRating: 75,
        crest: { shape: 'shield', pattern: 'sash', emblem: 'crown', primaryColor: '#1E3A5F', secondaryColor: '#D97706' },
        description: 'Historic Midlands giant returning to continental ambition with strong academy roots.',
      },
      {
        id: 'thames_united',
        name: 'Thames United',
        shortName: 'THU',
        city: 'Reading',
        stadiumName: 'Riverside Bowl',
        fanbaseName: 'Thameside Crew',
        tierLabel: 'Albion Premier League',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4 & Develop Youth',
        objectiveTargetPos: 4,
        budget: 14_000_000,
        avgRating: 74,
        crest: { shape: 'rounded', pattern: 'hoops', emblem: 'ball', primaryColor: '#10B981', secondaryColor: '#F8FAFC' },
        description: 'Smart data-led club thriving on quick transitions and smart market recruitment.',
      },
      {
        id: 'ironford_wand',
        name: 'Ironford Wanderers',
        shortName: 'IRW',
        city: 'Sheffield',
        stadiumName: 'Foundry Stadium',
        fanbaseName: 'Steelworks Faithful',
        tierLabel: 'Albion Premier League',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 11_500_000,
        avgRating: 72,
        crest: { shape: 'diamond', pattern: 'stripes', emblem: 'flame', primaryColor: '#B45309', secondaryColor: '#0F172A' },
        description: 'Gritty industrial club built on pressing discipline and roaring home atmospheres.',
      },
      {
        id: 'harbor_rovers',
        name: 'Harbor Rovers',
        shortName: 'HRV',
        city: 'Bristol',
        stadiumName: 'Dockside Ground',
        fanbaseName: 'Dockyard Ultras',
        tierLabel: 'Albion Premier League',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Outperform Odds',
        objectiveTargetPos: 8,
        budget: 8_500_000,
        avgRating: 70,
        crest: { shape: 'classic', pattern: 'halves', emblem: 'anchor', primaryColor: '#881337', secondaryColor: '#CBD5E1' },
        description: 'True underdog story. Tight wage budget, loyal supporters, and zero room for transfer mistakes.',
      },
      {
        id: 'blackheath_fc',
        name: 'Blackheath FC',
        shortName: 'BHF',
        city: 'Leeds',
        stadiumName: 'Moorland Park',
        fanbaseName: 'Moorland Marching Band',
        tierLabel: 'Albion Premier League',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 12_500_000,
        avgRating: 73,
        crest: { shape: 'shield', pattern: 'solid', emblem: 'star', primaryColor: '#F8FAFC', secondaryColor: '#1E3A5F' },
        description: 'Relentless pressing traditions and fiercely demanding supporters.',
      },
      {
        id: 'pennine_vale',
        name: 'Pennine Vale',
        shortName: 'PNV',
        city: 'York',
        stadiumName: 'Vale Terrace',
        fanbaseName: 'Northern Wall',
        tierLabel: 'Albion Premier League',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 5',
        objectiveTargetPos: 5,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'classic', pattern: 'sash', emblem: 'eagle', primaryColor: '#2563EB', secondaryColor: '#F8FAFC' },
        description: 'Structured tactical outfit difficult to break down away from home.',
      },
      {
        id: 'solent_town',
        name: 'Solent Town',
        shortName: 'SOL',
        city: 'Portsmouth',
        stadiumName: 'Solent Arena',
        fanbaseName: 'Harbor Choir',
        tierLabel: 'Albion Premier League',
        difficulty: 'Underdog',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 10_000_000,
        avgRating: 71,
        crest: { shape: 'rounded', pattern: 'stripes', emblem: 'anchor', primaryColor: '#0284C7', secondaryColor: '#D97706' },
        description: 'Coastal club famed for academy graduates and counter-attacking pace.',
      },
      {
        id: 'mercia_rangers',
        name: 'Mercia Rangers',
        shortName: 'MCR',
        city: 'Nottingham',
        stadiumName: 'Forest Gate Ground',
        fanbaseName: 'Greenwood Legion',
        tierLabel: 'Albion Premier League',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 13_000_000,
        avgRating: 73,
        crest: { shape: 'diamond', pattern: 'halves', emblem: 'flame', primaryColor: '#DC2626', secondaryColor: '#0F172A' },
        description: 'Former champions rebuilding around explosive young attackers.',
      },
    ],
  },
  {
    id: 'spain',
    name: 'Spain',
    code: 'ESP',
    leagueName: 'Iberia Primera División',
    tagline: 'Technical midfield mastery, tiki-taka craft, and electric night matches.',
    defaultFanbaseSuggestions: ['La Furia Roja', 'Solara Ultras', 'Los Leones del Sur', 'Frente Dorado'],
    clubs: [
      {
        id: 'real_castilla',
        name: 'Real Castilla',
        shortName: 'RCS',
        city: 'Madrid',
        stadiumName: 'Estadio Real',
        fanbaseName: 'Los Blancos de Oro',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Title Contender',
        boardObjective: 'Win the League Title',
        objectiveTargetPos: 1,
        budget: 25_000_000,
        avgRating: 79,
        crest: { shape: 'shield', pattern: 'solid', emblem: 'crown', primaryColor: '#F8FAFC', secondaryColor: '#D97706' },
        description: 'Serial title challengers expecting stylish football and major silverware every season.',
      },
      {
        id: 'atletico_valiente',
        name: 'Atlético Valiente',
        shortName: 'VAL',
        city: 'Valencia',
        stadiumName: 'Estadio Sol',
        fanbaseName: 'Frente Valiente',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Outscore Rivals',
        objectiveTargetPos: 2,
        budget: 19_500_000,
        avgRating: 77,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'flame', primaryColor: '#DC2626', secondaryColor: '#F8FAFC' },
        description: 'Passionate fanbase and aggressive pressing identity. Built for high-tempo attacking football.',
      },
      {
        id: 'cd_solara',
        name: 'CD Solara',
        shortName: 'CDS',
        city: 'Seville',
        stadiumName: 'Campo del Sol',
        fanbaseName: 'Solara Norte',
        tierLabel: 'Iberia Primera División',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 15_000_000,
        avgRating: 75,
        crest: { shape: 'rounded', pattern: 'hoops', emblem: 'star', primaryColor: '#10B981', secondaryColor: '#F8FAFC' },
        description: 'Technical possession specialists producing elite creative midfielders.',
      },
      {
        id: 'deportivo_sierra',
        name: 'Deportivo Sierra',
        shortName: 'DSI',
        city: 'Bilbao',
        stadiumName: 'Estadio Sierra',
        fanbaseName: 'Sierra Ironmen',
        tierLabel: 'Iberia Primera División',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4',
        objectiveTargetPos: 4,
        budget: 14_000_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'stripes', emblem: 'eagle', primaryColor: '#881337', secondaryColor: '#F8FAFC' },
        description: 'Fierce homegrowns and tireless pressing that overwhelm visiting sides.',
      },
      {
        id: 'cf_alhambra',
        name: 'CF Alhambra',
        shortName: 'ALH',
        city: 'Granada',
        stadiumName: 'Estadio Mirador',
        fanbaseName: 'Guardia Roja',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 11_000_000,
        avgRating: 72,
        crest: { shape: 'diamond', pattern: 'sash', emblem: 'crown', primaryColor: '#D97706', secondaryColor: '#1E3A5F' },
        description: 'Entertaining counter-attacking squad looking to climb into the upper tier.',
      },
      {
        id: 'celta_mar',
        name: 'Celta Mar',
        shortName: 'CMA',
        city: 'Vigo',
        stadiumName: 'Estadio Atlántico',
        fanbaseName: 'Marea Azul',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Develop Youth',
        objectiveTargetPos: 8,
        budget: 8_800_000,
        avgRating: 70,
        crest: { shape: 'classic', pattern: 'halves', emblem: 'anchor', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'Coastal underdogs relying on technical wingers and sharp tactical setups.',
      },
      {
        id: 'union_levantea',
        name: 'Unión Levantea',
        shortName: 'ULV',
        city: 'Alicante',
        stadiumName: 'Arena Costa',
        fanbaseName: 'Levante Crew',
        tierLabel: 'Iberia Primera División',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 5',
        objectiveTargetPos: 5,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'halves', emblem: 'ball', primaryColor: '#2563EB', secondaryColor: '#DC2626' },
        description: 'Balanced Mediterranean club with strong tactical cohesion.',
      },
      {
        id: 'racing_cantabria',
        name: 'Racing Cantabria',
        shortName: 'RCA',
        city: 'Santander',
        stadiumName: 'Estadio Norte',
        fanbaseName: 'Norte Verde',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 12_000_000,
        avgRating: 73,
        crest: { shape: 'rounded', pattern: 'sash', emblem: 'star', primaryColor: '#10B981', secondaryColor: '#0F172A' },
        description: 'Disciplined northern outfit tough to break down.',
      },
      {
        id: 'betis_costa',
        name: 'Sporting Costa',
        shortName: 'SPC',
        city: 'Málaga',
        stadiumName: 'Estadio Brisa',
        fanbaseName: 'Brisa Sur',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 10_500_000,
        avgRating: 71,
        crest: { shape: 'classic', pattern: 'hoops', emblem: 'flame', primaryColor: '#0284C7', secondaryColor: '#CBD5E1' },
        description: 'Flair-filled side chasing consistency across 18 rounds.',
      },
      {
        id: 'sporting_ebro',
        name: 'Sporting Ebro',
        shortName: 'SEB',
        city: 'Zaragoza',
        stadiumName: 'Estadio Ebro',
        fanbaseName: 'Leones del Ebro',
        tierLabel: 'Iberia Primera División',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 12_500_000,
        avgRating: 73,
        crest: { shape: 'diamond', pattern: 'stripes', emblem: 'eagle', primaryColor: '#1E3A5F', secondaryColor: '#F8FAFC' },
        description: 'Physical midfield pressers with set-piece potency.',
      },
    ],
  },
  {
    id: 'germany',
    name: 'Germany',
    code: 'GER',
    leagueName: 'Nord-Süd Oberliga',
    tagline: 'Gegenpressing intensity, towering terraces, and academy pipelines.',
    defaultFanbaseSuggestions: ['Südkurve Nord', 'Die Eiserne Wand', 'Falken Ultras', 'Sturm Brigade'],
    clubs: [
      {
        id: 'fc_nordkirchen',
        name: 'FC Nordkirchen',
        shortName: 'FCN',
        city: 'Hamburg',
        stadiumName: 'Nordpark Stadion',
        fanbaseName: 'Nordkurve Ultras',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Title Contender',
        boardObjective: 'Win the League Title',
        objectiveTargetPos: 1,
        budget: 22_000_000,
        avgRating: 78,
        crest: { shape: 'shield', pattern: 'sash', emblem: 'eagle', primaryColor: '#1E3A5F', secondaryColor: '#D97706' },
        description: 'Powerhouse club with a state-of-the-art campus demanding championship silverware.',
      },
      {
        id: 'borussia_falken',
        name: 'Borussia Falken',
        shortName: 'BFA',
        city: 'Dortmund',
        stadiumName: 'Falken Arena',
        fanbaseName: 'Die Gelbe Wand',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Attack Relentlessly',
        objectiveTargetPos: 2,
        budget: 20_000_000,
        avgRating: 77,
        crest: { shape: 'rounded', pattern: 'stripes', emblem: 'flame', primaryColor: '#D97706', secondaryColor: '#0F172A' },
        description: 'Thunderous home support and electric counter-pressing football.',
      },
      {
        id: 'sv_rheinstadt',
        name: 'SV Rheinstadt',
        shortName: 'SVR',
        city: 'Cologne',
        stadiumName: 'Rheinblick Stadion',
        fanbaseName: 'Rhein Legion',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 15_500_000,
        avgRating: 75,
        crest: { shape: 'classic', pattern: 'halves', emblem: 'crown', primaryColor: '#DC2626', secondaryColor: '#F8FAFC' },
        description: 'Ambitious Rhine club blending experienced leaders with explosive wingers.',
      },
      {
        id: 'eintracht_berg',
        name: 'Eintracht Berg',
        shortName: 'EBG',
        city: 'Frankfurt',
        stadiumName: 'Bergwald Arena',
        fanbaseName: 'Adler Front',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4',
        objectiveTargetPos: 4,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'stripes', emblem: 'eagle', primaryColor: '#0F172A', secondaryColor: '#DC2626' },
        description: 'Dynamic vertical side built to punish high defensive lines.',
      },
      {
        id: 'vfb_kronen',
        name: 'VfB Kronen',
        shortName: 'KRN',
        city: 'Stuttgart',
        stadiumName: 'Kronenpark',
        fanbaseName: 'Kronen Treue',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 12_000_000,
        avgRating: 72,
        crest: { shape: 'diamond', pattern: 'hoops', emblem: 'star', primaryColor: '#F8FAFC', secondaryColor: '#DC2626' },
        description: 'Renowned youth academy ready to launch the next generation.',
      },
      {
        id: 'rotweiss_hafen',
        name: 'Rot-Weiss Hafen',
        shortName: 'RWH',
        city: 'Bremen',
        stadiumName: 'Hafenstadion',
        fanbaseName: 'Hafen Brigade',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Build Legacy',
        objectiveTargetPos: 8,
        budget: 8_800_000,
        avgRating: 70,
        crest: { shape: 'classic', pattern: 'sash', emblem: 'anchor', primaryColor: '#10B981', secondaryColor: '#F8FAFC' },
        description: 'Cult port club surviving on spirit, sharp organization, and shrewd signings.',
      },
      {
        id: 'sc_elbe',
        name: 'SC Elbe',
        shortName: 'SCE',
        city: 'Dresden',
        stadiumName: 'Elbpark Stadion',
        fanbaseName: 'Elbe Ultras',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 11_500_000,
        avgRating: 72,
        crest: { shape: 'shield', pattern: 'halves', emblem: 'ball', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'Compact tactical block with lethal transitions.',
      },
      {
        id: 'tsv_alpen',
        name: 'TSV Alpen',
        shortName: 'ALP',
        city: 'Munich',
        stadiumName: 'Alpenstadion',
        fanbaseName: 'Alpen Garde',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 3',
        objectiveTargetPos: 3,
        budget: 18_500_000,
        avgRating: 76,
        crest: { shape: 'rounded', pattern: 'solid', emblem: 'crown', primaryColor: '#2563EB', secondaryColor: '#F8FAFC' },
        description: 'Clinical southern contenders with strong midfield depth.',
      },
      {
        id: 'hannover_stern',
        name: 'Stern Niedersachsen',
        shortName: 'STN',
        city: 'Hanover',
        stadiumName: 'Stern Arena',
        fanbaseName: 'Stern Anhänger',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 10_500_000,
        avgRating: 71,
        crest: { shape: 'diamond', pattern: 'stripes', emblem: 'star', primaryColor: '#881337', secondaryColor: '#CBD5E1' },
        description: 'Hard-running side targeting steady top-half climbs.',
      },
      {
        id: 'dynamo_wiese',
        name: 'Dynamo Wiese',
        shortName: 'DYW',
        city: 'Leipzig',
        stadiumName: 'Wiesenpark',
        fanbaseName: 'Wiese Kollektiv',
        tierLabel: 'Nord-Süd Oberliga',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 5',
        objectiveTargetPos: 5,
        budget: 14_000_000,
        avgRating: 74,
        crest: { shape: 'classic', pattern: 'hoops', emblem: 'flame', primaryColor: '#DC2626', secondaryColor: '#1E3A5F' },
        description: 'Modern pressing club investing heavily in U21 talent.',
      },
    ],
  },
  {
    id: 'italy',
    name: 'Italy',
    code: 'ITA',
    leagueName: 'Serie Azzurra',
    tagline: 'Tactical chess matches, defensive art, and iconic curva passion.',
    defaultFanbaseSuggestions: ['Curva Nord', 'Brigate Azzurre', 'Leoni di Aurelia', 'Guardia Stella'],
    clubs: [
      {
        id: 'calcio_aurelia',
        name: 'Calcio Aurelia',
        shortName: 'AUR',
        city: 'Rome',
        stadiumName: 'Stadio Aurelia',
        fanbaseName: 'Curva Aurelia',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Title Contender',
        boardObjective: 'Win the Scudetto',
        objectiveTargetPos: 1,
        budget: 23_000_000,
        avgRating: 78,
        crest: { shape: 'shield', pattern: 'halves', emblem: 'crown', primaryColor: '#881337', secondaryColor: '#D97706' },
        description: 'Imperial capital contenders backed by fiery supporters and veteran winners.',
      },
      {
        id: 'inter_adriatico',
        name: 'Inter Adriatico',
        shortName: 'IAD',
        city: 'Milan',
        stadiumName: 'Arena Adriatico',
        fanbaseName: 'Curva Azzurra',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Dominate Possession',
        objectiveTargetPos: 2,
        budget: 21_500_000,
        avgRating: 77,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'star', primaryColor: '#2563EB', secondaryColor: '#0F172A' },
        description: 'Tactical powerhouses built around wing-backs and structured midfield triangles.',
      },
      {
        id: 'ac_verona_nova',
        name: 'AC Verona Nova',
        shortName: 'ACV',
        city: 'Verona',
        stadiumName: 'Stadio Nuova',
        fanbaseName: 'Brigate Nuova',
        tierLabel: 'Serie Azzurra',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 15_000_000,
        avgRating: 75,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'crown', primaryColor: '#D97706', secondaryColor: '#1E3A5F' },
        description: 'Ambitious northern club combining iron organization with lethal counter-attacks.',
      },
      {
        id: 'as_liguria',
        name: 'AS Liguria',
        shortName: 'LIG',
        city: 'Genoa',
        stadiumName: 'Stadio Marittimo',
        fanbaseName: 'Ultras del Porto',
        tierLabel: 'Serie Azzurra',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4',
        objectiveTargetPos: 4,
        budget: 14_000_000,
        avgRating: 74,
        crest: { shape: 'rounded', pattern: 'sash', emblem: 'anchor', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'Stylish coastal outfit producing silky playmakers.',
      },
      {
        id: 'torino_stella',
        name: 'Torino Stella',
        shortName: 'TST',
        city: 'Turin',
        stadiumName: 'Stadio Stella',
        fanbaseName: 'Stella Granata',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 12_000_000,
        avgRating: 72,
        crest: { shape: 'shield', pattern: 'solid', emblem: 'star', primaryColor: '#DC2626', secondaryColor: '#F8FAFC' },
        description: 'Historic club reviving its proud defensive legacy.',
      },
      {
        id: 'virtus_emilia',
        name: 'Virtus Emilia',
        shortName: 'VEM',
        city: 'Bologna',
        stadiumName: 'Campo Emilia',
        fanbaseName: 'Fossa Emilia',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Grow Talent',
        objectiveTargetPos: 8,
        budget: 8_900_000,
        avgRating: 70,
        crest: { shape: 'diamond', pattern: 'hoops', emblem: 'ball', primaryColor: '#10B981', secondaryColor: '#0F172A' },
        description: 'Clever underdog club relying on tactical discipline and youth development.',
      },
      {
        id: 'fc_tramonto',
        name: 'FC Tramonto',
        shortName: 'TRA',
        city: 'Naples',
        stadiumName: 'Stadio Vesuvio',
        fanbaseName: 'Fuoco del Sud',
        tierLabel: 'Serie Azzurra',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 3',
        objectiveTargetPos: 3,
        budget: 17_500_000,
        avgRating: 76,
        crest: { shape: 'rounded', pattern: 'halves', emblem: 'flame', primaryColor: '#0284C7', secondaryColor: '#D97706' },
        description: 'Electric southern side fueled by relentless pace out wide.',
      },
      {
        id: 'ss_etruria',
        name: 'SS Etruria',
        shortName: 'ETR',
        city: 'Florence',
        stadiumName: 'Stadio Giglio',
        fanbaseName: 'Curva Viola',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 13_000_000,
        avgRating: 73,
        crest: { shape: 'shield', pattern: 'sash', emblem: 'eagle', primaryColor: '#7C3AED', secondaryColor: '#F8FAFC' },
        description: 'Artistic attacking football in the heart of Tuscany.',
      },
      {
        id: 'us_lombardia',
        name: 'US Lombardia',
        shortName: 'LOM',
        city: 'Bergamo',
        stadiumName: 'Stadio Alpi',
        fanbaseName: 'Curva Alpi',
        tierLabel: 'Serie Azzurra',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 5',
        objectiveTargetPos: 5,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'flame', primaryColor: '#1E3A5F', secondaryColor: '#0284C7' },
        description: 'High-pressing man-marking system that terrifies big clubs.',
      },
      {
        id: 'sporting_vesuvio',
        name: 'Palermo Sol',
        shortName: 'PLS',
        city: 'Palermo',
        stadiumName: 'Stadio Sicilia',
        fanbaseName: 'Sole del Sud',
        tierLabel: 'Serie Azzurra',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 10_500_000,
        avgRating: 71,
        crest: { shape: 'diamond', pattern: 'halves', emblem: 'crown', primaryColor: '#D97706', secondaryColor: '#0F172A' },
        description: 'Passionate island side aiming to re-establish top-flight status.',
      },
    ],
  },
  {
    id: 'estonia',
    name: 'Estonia',
    code: 'EST',
    leagueName: 'Baltic Meistriliiga',
    tagline: 'Fast-rising Nordic-Baltic division packed with hungry wonderkids.',
    defaultFanbaseSuggestions: ['Baltic Thunder', 'Põhja Leegion', 'Välk Ultras', 'Sinimustvalge Sein'],
    clubs: [
      {
        id: 'tallinn_united',
        name: 'Tallinn United',
        shortName: 'TLU',
        city: 'Tallinn',
        stadiumName: 'Baltic Park',
        fanbaseName: 'Baltic Thunder',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Title Contender',
        boardObjective: 'Win the Baltic Meistriliiga',
        objectiveTargetPos: 1,
        budget: 18_000_000,
        avgRating: 76,
        crest: { shape: 'diamond', pattern: 'stripes', emblem: 'star', primaryColor: '#2563EB', secondaryColor: '#0F172A' },
        description: 'Ambitious capital powerhouse investing heavily in young wonderkids and modern analytics.',
      },
      {
        id: 'kalev_harbor',
        name: 'Kalev Harbor FC',
        shortName: 'KHF',
        city: 'Tallinn',
        stadiumName: 'Sadam Arena',
        fanbaseName: 'Sadama Kaardivägi',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Dominate Capital Derby',
        objectiveTargetPos: 2,
        budget: 16_500_000,
        avgRating: 75,
        crest: { shape: 'shield', pattern: 'halves', emblem: 'anchor', primaryColor: '#10B981', secondaryColor: '#F8FAFC' },
        description: 'Fierce cross-town rival with rapid wingers and fortress home form.',
      },
      {
        id: 'tartu_valk',
        name: 'Tartu Välk',
        shortName: 'TVK',
        city: 'Tartu',
        stadiumName: 'Emajõe Stadion',
        fanbaseName: 'Välk Ultras',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 13_500_000,
        avgRating: 73,
        crest: { shape: 'classic', pattern: 'sash', emblem: 'flame', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'University city innovators playing brave, high-tempo attacking football.',
      },
      {
        id: 'parnu_rannik',
        name: 'Pärnu Rannik',
        shortName: 'PRN',
        city: 'Pärnu',
        stadiumName: 'Rannapark Arena',
        fanbaseName: 'Laine Legion',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4 & Promote Youth',
        objectiveTargetPos: 4,
        budget: 12_500_000,
        avgRating: 72,
        crest: { shape: 'rounded', pattern: 'hoops', emblem: 'crown', primaryColor: '#D97706', secondaryColor: '#1E3A5F' },
        description: 'Coastal club famed for technical academy prospects and sharp set-pieces.',
      },
      {
        id: 'narva_kindlus',
        name: 'Narva Kindlus',
        shortName: 'NRK',
        city: 'Narva',
        stadiumName: 'Kindluse Stadion',
        fanbaseName: 'Ida Müür',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 10_500_000,
        avgRating: 71,
        crest: { shape: 'shield', pattern: 'stripes', emblem: 'eagle', primaryColor: '#DC2626', secondaryColor: '#0F172A' },
        description: 'Border fortress side built on physical defending and rapid counters.',
      },
      {
        id: 'kuressaare_tuul',
        name: 'Kuressaare Tuul',
        shortName: 'KRT',
        city: 'Kuressaare',
        stadiumName: 'Saaremaa Ground',
        fanbaseName: 'Saare Viikingid',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Shock the Giants',
        objectiveTargetPos: 8,
        budget: 8_200_000,
        avgRating: 69,
        crest: { shape: 'classic', pattern: 'halves', emblem: 'anchor', primaryColor: '#D97706', secondaryColor: '#0284C7' },
        description: 'Island underdogs impossible to beat in windy home conditions.',
      },
      {
        id: 'viljandi_tamm',
        name: 'Viljandi Tamm',
        shortName: 'VJT',
        city: 'Viljandi',
        stadiumName: 'Lossimäe Park',
        fanbaseName: 'Mulgimaa Faithful',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 10_000_000,
        avgRating: 70,
        crest: { shape: 'rounded', pattern: 'solid', emblem: 'star', primaryColor: '#10B981', secondaryColor: '#0F172A' },
        description: 'Disciplined mid-table battlers with rising local stars.',
      },
      {
        id: 'nomme_mand',
        name: 'Nõmme Mänd',
        shortName: 'NMD',
        city: 'Tallinn',
        stadiumName: 'Männiku Arena',
        fanbaseName: 'Männi Ultras',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 3',
        objectiveTargetPos: 3,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'sash', emblem: 'crown', primaryColor: '#881337', secondaryColor: '#F8FAFC' },
        description: 'Stylish neighborhood giant pushing hard for the crown.',
      },
      {
        id: 'rakvere_kivi',
        name: 'Rakvere Kivi',
        shortName: 'RKV',
        city: 'Rakvere',
        stadiumName: 'Tarvas Park',
        fanbaseName: 'Viru Jõud',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 9_500_000,
        avgRating: 70,
        crest: { shape: 'diamond', pattern: 'halves', emblem: 'flame', primaryColor: '#B45309', secondaryColor: '#F8FAFC' },
        description: 'Direct, aggressive side with towering aerial threat.',
      },
      {
        id: 'haapsalu_laht',
        name: 'Haapsalu Laht',
        shortName: 'HPL',
        city: 'Haapsalu',
        stadiumName: 'Lahe Stadion',
        fanbaseName: 'Lääne Tuul',
        tierLabel: 'Baltic Meistriliiga',
        difficulty: 'Underdog',
        boardObjective: 'Survive & Grow Squad',
        objectiveTargetPos: 8,
        budget: 8_800_000,
        avgRating: 69,
        crest: { shape: 'classic', pattern: 'hoops', emblem: 'ball', primaryColor: '#1E3A5F', secondaryColor: '#CBD5E1' },
        description: 'Smart underdog project built around low-block resilience.',
      },
    ],
  },
  {
    id: 'france',
    name: 'France',
    code: 'FRA',
    leagueName: 'Ligue Étoile',
    tagline: 'Explosive pace, elite youth factories, and open attacking duels.',
    defaultFanbaseSuggestions: ['Kop Lumière', 'Les Étoiles', 'Ultras Atlantique', 'Brigade Sud'],
    clubs: [
      {
        id: 'olympique_lumiere',
        name: 'Olympique Lumière',
        shortName: 'OLM',
        city: 'Lyon',
        stadiumName: 'Stade Lumière',
        fanbaseName: 'Kop Lumière',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Title Contender',
        boardObjective: 'Win the Ligue Étoile Title',
        objectiveTargetPos: 1,
        budget: 23_500_000,
        avgRating: 78,
        crest: { shape: 'shield', pattern: 'sash', emblem: 'star', primaryColor: '#2563EB', secondaryColor: '#DC2626' },
        description: 'Glamorous heavyweight with dazzling attackers and title expectations.',
      },
      {
        id: 'fc_valois',
        name: 'FC Valois',
        shortName: 'VAL',
        city: 'Paris',
        stadiumName: 'Parc Valois',
        fanbaseName: 'Collectif Valois',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Title Contender',
        boardObjective: 'Finish Top 2 & Dominate Stats',
        objectiveTargetPos: 2,
        budget: 22_000_000,
        avgRating: 77,
        crest: { shape: 'rounded', pattern: 'stripes', emblem: 'crown', primaryColor: '#1E3A5F', secondaryColor: '#DC2626' },
        description: 'Capital juggernaut brimming with electric flair and deep reserves.',
      },
      {
        id: 'as_montclair',
        name: 'AS Montclair',
        shortName: 'ASM',
        city: 'Nice',
        stadiumName: 'Stade Riviera',
        fanbaseName: 'Brigade Riviera',
        tierLabel: 'Ligue Étoile',
        difficulty: 'European Push',
        boardObjective: 'Qualify for Top 4',
        objectiveTargetPos: 4,
        budget: 15_500_000,
        avgRating: 75,
        crest: { shape: 'classic', pattern: 'halves', emblem: 'eagle', primaryColor: '#DC2626', secondaryColor: '#0F172A' },
        description: 'Sun-drenched Mediterranean contender famous for high-resale wonderkids.',
      },
      {
        id: 'rc_atlantique',
        name: 'RC Atlantique',
        shortName: 'RCA',
        city: 'Nantes',
        stadiumName: 'Stade Atlantique',
        fanbaseName: 'Tribune Océan',
        tierLabel: 'Ligue Étoile',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 4',
        objectiveTargetPos: 4,
        budget: 14_000_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'hoops', emblem: 'anchor', primaryColor: '#10B981', secondaryColor: '#D97706' },
        description: 'Fast-flowing passing club steeped in academy tradition.',
      },
      {
        id: 'stade_cote_dor',
        name: 'Stade Côte d’Or',
        shortName: 'SCO',
        city: 'Bordeaux',
        stadiumName: 'Arena d’Or',
        fanbaseName: 'Ultras Bordeaux',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Rebuild',
        boardObjective: 'Secure Top 6 Finish',
        objectiveTargetPos: 6,
        budget: 12_000_000,
        avgRating: 72,
        crest: { shape: 'diamond', pattern: 'sash', emblem: 'crown', primaryColor: '#881337', secondaryColor: '#F8FAFC' },
        description: 'Proud historic club climbing back toward European nights.',
      },
      {
        id: 'cercle_pyrenees',
        name: 'Cercle Pyrénées',
        shortName: 'CPY',
        city: 'Toulouse',
        stadiumName: 'Stade des Sommets',
        fanbaseName: 'Virage Sud',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Underdog',
        boardObjective: 'Avoid Bottom 2 & Develop Squad',
        objectiveTargetPos: 8,
        budget: 8_700_000,
        avgRating: 70,
        crest: { shape: 'rounded', pattern: 'solid', emblem: 'ball', primaryColor: '#7C3AED', secondaryColor: '#F8FAFC' },
        description: 'Analytics-driven underdogs punching well above their wage bill.',
      },
      {
        id: 'etoile_rhone',
        name: 'Étoile Rhône',
        shortName: 'ETR',
        city: 'Marseille',
        stadiumName: 'Stade Phocéen',
        fanbaseName: 'Virage Étoile',
        tierLabel: 'Ligue Étoile',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 3',
        objectiveTargetPos: 3,
        budget: 17_500_000,
        avgRating: 76,
        crest: { shape: 'classic', pattern: 'solid', emblem: 'star', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
        description: 'Volcanic atmosphere and relentless attacking urgency.',
      },
      {
        id: 'sporting_nord',
        name: 'Sporting Nord',
        shortName: 'SPN',
        city: 'Lille',
        stadiumName: 'Stade du Nord',
        fanbaseName: 'Kop du Nord',
        tierLabel: 'Ligue Étoile',
        difficulty: 'European Push',
        boardObjective: 'Finish Top 5',
        objectiveTargetPos: 5,
        budget: 14_500_000,
        avgRating: 74,
        crest: { shape: 'shield', pattern: 'stripes', emblem: 'flame', primaryColor: '#DC2626', secondaryColor: '#1E3A5F' },
        description: 'Razor-sharp scouting network unearthing pacey forwards.',
      },
      {
        id: 'racing_provence',
        name: 'Racing Provence',
        shortName: 'RPR',
        city: 'Montpellier',
        stadiumName: 'Stade Soleil',
        fanbaseName: 'Soleil Ultras',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Mid-Table',
        objectiveTargetPos: 7,
        budget: 10_500_000,
        avgRating: 71,
        crest: { shape: 'diamond', pattern: 'halves', emblem: 'flame', primaryColor: '#D97706', secondaryColor: '#1E3A5F' },
        description: 'Fearless counter-attacking team dangerous against big sides.',
      },
      {
        id: 'union_loire',
        name: 'Union Loire',
        shortName: 'ULR',
        city: 'Rennes',
        stadiumName: 'Parc Loire',
        fanbaseName: 'Brigade Loire',
        tierLabel: 'Ligue Étoile',
        difficulty: 'Rebuild',
        boardObjective: 'Finish Top 6',
        objectiveTargetPos: 6,
        budget: 13_000_000,
        avgRating: 73,
        crest: { shape: 'classic', pattern: 'stripes', emblem: 'eagle', primaryColor: '#0F172A', secondaryColor: '#DC2626' },
        description: 'Structured pressing outfit with a top youth academy.',
      },
    ],
  },
];

export function getCountryById(countryId?: string): PlayableCountry {
  return PLAYABLE_COUNTRIES.find((c) => c.id === countryId) ?? PLAYABLE_COUNTRIES[0];
}

// ==========================================
// CLUB AMBITIONS (SM27-Inspired Club Focus)
// ==========================================
export interface AmbitionTaskProgress {
  label: string;
  current: number;
  target: number;
  done: boolean;
}

export interface ClubAmbitionDefinition {
  id: ClubAmbitionId;
  title: string;
  subtitle: string;
  rewardCash: number;
  rewardBoostShots: number;
  rewardLoyalty: number;
  badgeColor: string;
  evaluate: (career: CareerState, club: Club, leaguePos: number) => AmbitionTaskProgress[];
}

export const CLUB_AMBITIONS: ClubAmbitionDefinition[] = [
  {
    id: 'fortress',
    title: 'Home Fortress',
    subtitle: 'Turn your stadium into an intimidating stronghold backed by roaring supporters.',
    rewardCash: 1_800_000,
    rewardBoostShots: 4,
    rewardLoyalty: 8,
    badgeColor: '#10B981',
    evaluate: (career, club) => {
      const homeWins = career.fixtures.filter(
        (f) => f.played && f.competition === 'League' && f.homeClubId === club.id && f.homeGoals > f.awayGoals
      ).length;
      return [
        { label: 'Win 3 home league matches', current: Math.min(3, homeWins), target: 3, done: homeWins >= 3 },
        {
          label: 'Keep 2 clean sheets',
          current: Math.min(2, career.manager.careerCleanSheets),
          target: 2,
          done: career.manager.careerCleanSheets >= 2,
        },
        {
          label: 'Reach 80% fan loyalty',
          current: Math.min(80, club.fanLoyalty),
          target: 80,
          done: club.fanLoyalty >= 80,
        },
      ];
    },
  },
  {
    id: 'youth_dynasty',
    title: 'Youth Dynasty',
    subtitle: 'Invest in academy pipelines and accelerate U21 wonderkid development.',
    rewardCash: 1_500_000,
    rewardBoostShots: 5,
    rewardLoyalty: 6,
    badgeColor: '#38BDF8',
    evaluate: (career, club) => [
      {
        label: 'Develop 2 player OVR level-ups',
        current: Math.min(2, career.manager.playersLeveledUp),
        target: 2,
        done: career.manager.playersLeveledUp >= 2,
      },
      {
        label: 'Promote 1 youth academy graduate',
        current: Math.min(1, career.manager.youthPromoted),
        target: 1,
        done: career.manager.youthPromoted >= 1,
      },
      {
        label: 'Upgrade Training or Academy to Lv.2+',
        current: Math.min(2, Math.max(club.facilities.trainingLevel, club.facilities.academyLevel)),
        target: 2,
        done: Math.max(club.facilities.trainingLevel, club.facilities.academyLevel) >= 2,
      },
    ],
  },
  {
    id: 'iron_wall',
    title: 'Defensive Wall',
    subtitle: 'Master compact lines, clean sheets, and disciplined fair-play football.',
    rewardCash: 1_800_000,
    rewardBoostShots: 4,
    rewardLoyalty: 6,
    badgeColor: '#F59E0B',
    evaluate: (career, club) => {
      const solidDefMatches = club.played >= 3 && club.goalsAgainst <= Math.ceil(club.played * 1.1) ? 1 : 0;
      return [
        {
          label: 'Keep 4 competitive clean sheets',
          current: Math.min(4, career.manager.careerCleanSheets),
          target: 4,
          done: career.manager.careerCleanSheets >= 4,
        },
        {
          label: 'Complete 3 zero-card fair-play matches',
          current: Math.min(3, career.manager.fairPlayMatches),
          target: 3,
          done: career.manager.fairPlayMatches >= 3,
        },
        {
          label: 'Hold <= 1.1 goals conceded/game (min 3 games)',
          current: solidDefMatches,
          target: 1,
          done: solidDefMatches === 1,
        },
      ];
    },
  },
  {
    id: 'market_masters',
    title: 'Market Masters',
    subtitle: 'Outsmart rivals in auctions, strengthen the campus, and keep healthy books.',
    rewardCash: 2_200_000,
    rewardBoostShots: 4,
    rewardLoyalty: 5,
    badgeColor: '#A855F7',
    evaluate: (career, club) => {
      const totalFacLevels =
        club.facilities.stadiumLevel +
        club.facilities.trainingLevel +
        club.facilities.academyLevel +
        club.facilities.medicalLevel;
      return [
        {
          label: 'Complete 3 transfer signings or sales',
          current: Math.min(3, career.manager.playersTraded),
          target: 3,
          done: career.manager.playersTraded >= 3,
        },
        {
          label: 'Reach 9+ combined campus facility levels',
          current: Math.min(9, totalFacLevels),
          target: 9,
          done: totalFacLevels >= 9,
        },
        {
          label: 'Maintain a positive treasury balance',
          current: club.budget >= 0 ? 1 : 0,
          target: 1,
          done: club.budget >= 0,
        },
      ];
    },
  },
  {
    id: 'continental_glory',
    title: 'Title Charge',
    subtitle: 'Relentless winning mentality aimed squarely at the top of the table.',
    rewardCash: 2_500_000,
    rewardBoostShots: 6,
    rewardLoyalty: 10,
    badgeColor: '#EF4444',
    evaluate: (_career, club, leaguePos) => [
      {
        label: 'Win 6 league matches this season',
        current: Math.min(6, club.won),
        target: 6,
        done: club.won >= 6,
      },
      {
        label: 'Score 16 league goals this season',
        current: Math.min(16, club.goalsFor),
        target: 16,
        done: club.goalsFor >= 16,
      },
      {
        label: 'Sit inside the Top 3 (after 4+ matches)',
        current: club.played >= 4 && leaguePos <= 3 ? 1 : 0,
        target: 1,
        done: club.played >= 4 && leaguePos <= 3,
      },
    ],
  },
];

export function getAmbitionById(id?: ClubAmbitionId): ClubAmbitionDefinition {
  return CLUB_AMBITIONS.find((a) => a.id === id) ?? CLUB_AMBITIONS[0];
}

// ==========================================
// SPONSORS CATALOG (SM27-Inspired 4 Contracts)
// ==========================================
export interface SponsorOffer {
  id: string;
  name: string;
  monogram: string;
  sector: string;
  durationSeasons: number;
  payoutMode: 'per_round' | 'per_season';
  instalmentAmount: number;
  totalValue: number;
  bonusBoostShots: number;
  accentColor: string;
  pitchLine: string;
  tierLabel?: string;
  minClubOvr?: number;
  minTopPosition?: number; // e.g., 6 means Top 6 in league also unlocks
}

export interface EvaluatedSponsorOffer extends SponsorOffer {
  unlocked: boolean;
  unlockHint: string;
  scaledInstalment: number;
  scaledTotalValue: number;
}

export interface GoatStadiumSponsorOffer {
  id: string;
  name: string;
  stadiumTitle: string;
  sector: string;
  accentColor: string;
  ticketPriceBonusEur: number;
  maxTicketPriceCap: number;
  perHomeMatchBonus: number;
  pitchLine: string;
}

export const SPONSOR_OFFERS: SponsorOffer[] = [
  {
    id: 'nordic_volt',
    name: 'Nordic Volt',
    monogram: 'NV',
    sector: 'Clean Mobility',
    tierLabel: 'Regional Partner',
    minClubOvr: 0,
    durationSeasons: 1,
    payoutMode: 'per_round',
    instalmentAmount: 360_000,
    totalValue: 7_920_000,
    bonusBoostShots: 2,
    accentColor: '#38BDF8',
    pitchLine: 'Reliable per-round cashflow with electric blue sleeve branding.',
  },
  {
    id: 'solstice_pay',
    name: 'Solstice Pay',
    monogram: 'SP',
    sector: 'Digital Banking',
    tierLabel: 'Regional Partner',
    minClubOvr: 0,
    durationSeasons: 1,
    payoutMode: 'per_season',
    instalmentAmount: 5_200_000,
    totalValue: 5_200_000,
    bonusBoostShots: 3,
    accentColor: '#F59E0B',
    pitchLine: 'Instant upfront capital to strike immediately in live player auctions.',
  },
  {
    id: 'vanguard_media',
    name: 'Vanguard Media',
    monogram: 'VM',
    sector: 'Sports Broadcast',
    tierLabel: 'National Partner',
    minClubOvr: 73,
    minTopPosition: 8,
    durationSeasons: 2,
    payoutMode: 'per_round',
    instalmentAmount: 490_000,
    totalValue: 21_560_000,
    bonusBoostShots: 3,
    accentColor: '#10B981',
    pitchLine: 'Strong 2-season broadcast sleeve deal paid after every league match.',
  },
  {
    id: 'apex_aero',
    name: 'Apex Aero',
    monogram: 'AA',
    sector: 'Global Aviation',
    tierLabel: 'National Partner',
    minClubOvr: 75,
    minTopPosition: 6,
    durationSeasons: 2,
    payoutMode: 'per_season',
    instalmentAmount: 7_400_000,
    totalValue: 14_800_000,
    bonusBoostShots: 4,
    accentColor: '#FF2800',
    pitchLine: 'High-impact annual aviation lump sums with Ferrari-red wing emblem.',
  },
  {
    id: 'titan_quantum',
    name: 'Titan Quantum',
    monogram: 'TQ',
    sector: 'AI & Supercomputing',
    tierLabel: 'Continental Elite',
    minClubOvr: 78,
    minTopPosition: 4,
    durationSeasons: 2,
    payoutMode: 'per_round',
    instalmentAmount: 680_000,
    totalValue: 29_920_000,
    bonusBoostShots: 5,
    accentColor: '#818CF8',
    pitchLine: 'Continental tech flagship rewarding Top-4 contenders every round.',
  },
  {
    id: 'helios_hypercar',
    name: 'Helios Hypercar',
    monogram: 'HH',
    sector: 'Motorsport Engineering',
    tierLabel: 'Continental Elite',
    minClubOvr: 80,
    minTopPosition: 3,
    durationSeasons: 1,
    payoutMode: 'per_season',
    instalmentAmount: 10_800_000,
    totalValue: 10_800_000,
    bonusBoostShots: 6,
    accentColor: '#FF2800',
    pitchLine: 'Prestigious racing sleeve badge & massive single-season war chest.',
  },
  {
    id: 'meridian_sovereign',
    name: 'Meridian Sovereign',
    monogram: 'MS',
    sector: 'Global Private Capital',
    tierLabel: 'Global Mega-Sponsor',
    minClubOvr: 83,
    minTopPosition: 2,
    durationSeasons: 2,
    payoutMode: 'per_round',
    instalmentAmount: 960_000,
    totalValue: 42_240_000,
    bonusBoostShots: 8,
    accentColor: '#0088FF',
    pitchLine: 'World-class global partner reserved for powerhouse title challengers.',
  },
  {
    id: 'veloce_motorsport',
    name: 'Veloce Scuderia',
    monogram: 'VS',
    sector: 'Factory Racing Team',
    tierLabel: 'Global Mega-Sponsor',
    minClubOvr: 85,
    minTopPosition: 1,
    durationSeasons: 2,
    payoutMode: 'per_season',
    instalmentAmount: 15_500_000,
    totalValue: 31_000_000,
    bonusBoostShots: 10,
    accentColor: '#FF2800',
    pitchLine: 'Record-breaking annual factory racing deal for championship dynasties.',
  },
];

export const GOAT_STADIUM_SPONSORS: GoatStadiumSponsorOffer[] = [
  {
    id: 'goat_aetherium_arena',
    name: 'Aetherium Sovereign',
    stadiumTitle: 'Aetherium Arena',
    sector: 'GOAT Top-10 Stadium Naming Rights',
    accentColor: '#FACC15',
    ticketPriceBonusEur: 18,
    maxTicketPriceCap: 100,
    perHomeMatchBonus: 650_000,
    pitchLine:
      'Exclusive Top-10 GOAT stadium sponsor: raises fair ticket value by +€18 (up to €100/seat) and pays +€650K every home match.',
  },
  {
    id: 'goat_hyperion_dome',
    name: 'Hyperion World Dome',
    stadiumTitle: 'Hyperion Dome',
    sector: 'GOAT Top-10 Global Flagship',
    accentColor: '#0088FF',
    ticketPriceBonusEur: 22,
    maxTicketPriceCap: 105,
    perHomeMatchBonus: 820_000,
    pitchLine:
      'Prestige Top-10 GOAT arena partner: lets you charge up to €105/ticket (+€22 demand ceiling) plus +€820K per home fixture.',
  },
];

export function evaluateSponsorOffersForClub(
  club: Club,
  clubOvr: number,
  leaguePos: number
): EvaluatedSponsorOffer[] {
  const fanBonus = Math.min(0.35, Math.max(0, ((club.fanCount ?? 12_500) - 12_000) / 140_000));
  const formBonus = leaguePos <= 2 ? 0.22 : leaguePos <= 4 ? 0.14 : leaguePos <= 6 ? 0.08 : 0;
  const ovrBonus = Math.max(0, (clubOvr - 70) * 0.02);
  const multiplier = 1 + fanBonus + formBonus + ovrBonus;

  return SPONSOR_OFFERS.map((offer) => {
    const reqOvr = offer.minClubOvr ?? 0;
    const reqPos = offer.minTopPosition;
    const unlockedByOvr = clubOvr >= reqOvr;
    const unlockedByPos = typeof reqPos === 'number' && club.played >= 2 && leaguePos <= reqPos;
    const unlocked = reqOvr === 0 || unlockedByOvr || unlockedByPos;

    const scaledInstalment =
      Math.round((offer.instalmentAmount * multiplier) / 10_000) * 10_000;
    const scaledTotalValue =
      offer.payoutMode === 'per_round'
        ? scaledInstalment * offer.durationSeasons * 22
        : scaledInstalment * offer.durationSeasons;

    const unlockHint = unlocked
      ? `${offer.tierLabel ?? 'Partner'} · +${Math.round((multiplier - 1) * 100)}% Club Prestige Bonus`
      : `Unlock at ${reqOvr}+ OVR${reqPos ? ` or Top ${reqPos} in League` : ''}`;

    return {
      ...offer,
      unlocked,
      unlockHint,
      scaledInstalment,
      scaledTotalValue,
    };
  });
}

// ==========================================
// BOOST SHOT ACTIONS & PACKS
// ==========================================
export type BoostShotType = 'recovery' | 'sharpness' | 'overdrive';

export interface BoostShotAction {
  id: BoostShotType;
  name: string;
  costShots: number;
  effectShort: string;
  description: string;
}

export const BOOST_SHOT_ACTIONS: BoostShotAction[] = [
  {
    id: 'recovery',
    name: 'Stamina Shot',
    costShots: 1,
    effectShort: '+20% Stamina',
    description: 'Rapid electrolyte recovery ideal for tight 5-hour turnarounds between fixtures.',
  },
  {
    id: 'sharpness',
    name: 'Focus & Morale Shot',
    costShots: 1,
    effectShort: '+12% Morale · +1.0 Sharpness',
    description: 'Lifts dressing room confidence and sharpens match rhythm before kick-off.',
  },
  {
    id: 'overdrive',
    name: 'Matchday Overdrive',
    costShots: 2,
    effectShort: '+4 OVR Next Match',
    description: 'Peak matchday surge granting +4 effective OVR for the upcoming fixture.',
  },
];

export interface BoostShotPack {
  id: string;
  name: string;
  shots: number;
  costCash: number;
  tagline: string;
}

export const BOOST_SHOT_PACKS: BoostShotPack[] = [
  {
    id: 'pack_5',
    name: '5x Recovery Kit',
    shots: 5,
    costCash: 450_000,
    tagline: 'Compact matchday supply from the club sports-science lab.',
  },
  {
    id: 'pack_15',
    name: '15x Squad Cycle Crate',
    shots: 15,
    costCash: 1_200_000,
    tagline: 'Full multi-match rotation supply for high-pressing schedules.',
  },
];

// ==========================================
// STAMINA COLOR & SHIRT NUMBER HELPERS
// ==========================================
export function getStaminaDotColor(stamina: number): string {
  const clamped = Math.max(0, Math.min(100, stamina));
  // Smooth Green (max) -> Yellow/Amber -> Red (min)
  if (clamped >= 88) return '#22C55E'; // bright green
  if (clamped >= 76) return '#84CC16'; // lime green
  if (clamped >= 64) return '#EAB308'; // yellow
  if (clamped >= 50) return '#F97316'; // orange
  return '#EF4444'; // vivid red
}

export function getStaminaLabel(stamina: number): string {
  if (stamina >= 88) return 'Peak';
  if (stamina >= 76) return 'Fresh';
  if (stamina >= 64) return 'Moderate';
  if (stamina >= 50) return 'Tired';
  return 'Exhausted';
}

export function getPlayerShirtNumber(player: Player, fallbackIndex = 0): number {
  if (typeof player.shirtNumber === 'number' && player.shirtNumber >= 1 && player.shirtNumber <= 99) {
    return player.shirtNumber;
  }
  // Deterministic fallback for older saves without shirtNumber
  let hash = 0;
  for (let i = 0; i < player.id.length; i++) {
    hash = (hash * 31 + player.id.charCodeAt(i)) % 97;
  }
  if (player.position === 'GK') return fallbackIndex === 0 ? 1 : 13;
  return Math.max(2, Math.min(99, (fallbackIndex + 2 + (hash % 12)) % 99 || 19));
}
