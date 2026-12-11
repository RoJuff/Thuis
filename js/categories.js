// Winkelcategorieën en het opsplitsen van geplakte boodschappenlijsten.

// Volgorde = ongeveer de looproute door een Nederlandse supermarkt.
export const CATEGORIES = [
  { id: 'groente', name: 'Groente & fruit', icon: '🥦' },
  { id: 'brood', name: 'Brood & bakkerij', icon: '🥖' },
  { id: 'vlees', name: 'Vlees, vis & vega', icon: '🥩' },
  { id: 'zuivel', name: 'Zuivel, kaas & eieren', icon: '🧀' },
  { id: 'ontbijt', name: 'Ontbijt & beleg', icon: '🥣' },
  { id: 'bakken', name: 'Bakproducten & stroop', icon: '🧁' },
  { id: 'pasta', name: 'Pasta, rijst & wereldkeuken', icon: '🍝' },
  { id: 'houdbaar', name: 'Houdbaar & conserven', icon: '🥫' },
  { id: 'kruiden', name: 'Kruiden, sauzen & olie', icon: '🧂' },
  { id: 'snoep', name: 'Koek, snoep & chips', icon: '🍪' },
  { id: 'drank', name: 'Dranken', icon: '🧃' },
  { id: 'diepvries', name: 'Diepvries', icon: '❄️' },
  { id: 'baby', name: 'Baby & kind', icon: '🍼' },
  { id: 'verzorging', name: 'Drogist & verzorging', icon: '🧴' },
  { id: 'huishouden', name: 'Huishouden & schoonmaak', icon: '🧽' },
  { id: 'dieren', name: 'Huisdieren', icon: '🐾' },
  { id: 'overig', name: 'Overig', icon: '🛒' },
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const KEYWORDS = {
  groente: `aardappel krieltjes friet groente sla ijsbergsla rucola spinazie andijvie boerenkool zuurkool spitskool   
    savooiekool spruitjes broccoli bloemkool courgette aubergine paprika tomaat tomaten cherrytomaat komkommer wortel winterpeen
    peen bospeen ui uien  sjalot knoflook prei selderij bleekselderij venkel champignon champignons paddenstoel kastanjechampignon
    pompoen pompoenblokjes biet bieten rode biet radijs avocado mais maïskolf sperzieboon sperziebonen boontjes snijbonen peultjes
    sugarsnaps doperwten taugé paksoi  asperge asperges gember citroen limoen sinaasappel mandarijn appel appels peer peren
    banaan bananen druif druiven aardbei aardbeien framboos frambozen  bessen kiwi mango ananas meloen watermeloen
    fruit granaatappel perzik nectarine pruim pruimen vijg dadel  chilipeper lente-ui bosui  bieslook  coleslaw rauwkost soepgroente roerbakgroente wokgroente salade  aardappelen`,
  brood: `brood broodje broodjes bolletje bolletjes stokbrood afbakbrood afbakbroodjes afbakstokbrood afbakstokbroden croissant
    croissants brioche pistolet krentenbol krentenbollen beschuit wrap wraps tortilla pita pitabroodje naan focaccia ciabatta
    bagel bagels roggebrood volkoren tijgerbrood casinobrood toast crackers knäckebröd hamburgerbroodje`,
  vlees: `vlees kip kipfilet kippendij kippendijen kippenpoot drumstick kalkoen gehakt rundergehakt half-om-half kipgehakt varkensgehakt
    rundvlees biefstuk entrecote ossenhaas sukade riblappen stoofvlees hamlap varkensvlees karbonade speklap spek spekjes
    ontbijtspek bacon pancetta ham rookworst worst worstjes braadworst chipolata saucijs slavink hamburger hamburgers shoarma
    gyros lamsvlees lamsgehakt lamskotelet vis zalm zalmfilet kabeljauw koolvis pangasius tilapia tonijnsteak forel makreel
    garnalen gamba's scampi mosselen inktvis visstick vissticks vleeswaren salami cervelaat rosbief kipfilet beleg
     tofu tempeh vegaburger  falafel seitan kipstukjes kippenvleugels`,
  zuivel: `melk  karnemelk yoghurt  kwark skyr vla room slagroom kookroom  roomkaas mascarpone ricotta boter roomboter margarine halvarine kaas    mozzarella burrata feta geitenkaas brie camembert
    parmezaan pecorino cheddar gouda emmentaler halloumi hüttenkäse  ei eieren eiersalade toetje pudding  havermelk sojamelk amandelmelk sojayoghurt`,
  ontbijt: `muesli granola cruesli havermout cornflakes ontbijtgranen pindakaas hagelslag vlokken chocoladepasta nutella jam
    honing appelstroop muisjes vruchtenhagel smeerkaas ontbijtkoek beschuitjes rijstwafels`,
  pasta: `pasta spaghetti penne macaroni fusilli farfalle tagliatelle lasagne lasagnebladen orzo gnocchi ravioli tortellini
    noedels mie mihoen rijstnoedels udon rijst basmatirijst zilvervliesrijst risottorijst pandanrijst sushirijst couscous
    bulgur quinoa taco tacoschelpen tortillachips nachos kroepoek wokolie sojasaus ketjap oestersaus currypasta kerriepasta
     kokosmelk sambal sriracha boemboe nasi bami`,
  houdbaar: `tomatenblokjes tomatenpuree passata  tomatensaus pastasaus bonen kidneybonen  kikkererwten linzen  ansjovis olijven kappertjes augurk augurken
    zilveruitjes bouillon bouillonblokje bouillonblokjes groentebouillon kippenbouillon runderbouillon fond soep  
      paneermeel        noten walnoten
    cashewnoten pijnboompitten amandelen pinda pinda's zonnebloempitten pompoenpitten sesamzaad rozijnen gedroogde`,
  kruiden: `zout peper  kruiden  oregano basilicum tijm rozemarijn peterselie
    dille laurier laurierblad paprikapoeder  kerrie kerriepoeder  komijn komijnpoeder
    kurkuma kaneel nootmuskaat chilivlokken cayennepeper gemberpoeder knoflookpoeder kruidnagel  za'atar
    olie olijfolie zonnebloemolie arachideolie sesamolie azijn balsamico balsamicoazijn mosterd dijonmosterd mayonaise
    ketchup curry saus satésaus barbecuesaus sladressing dressing pesto tahin`,
  snoep: `koek koekjes chips chocolade snoep drop popcorn nootjes borrelnootjes zoutjes stroopwafels  `,
  drank: `water bronwater spa frisdrank cola sinas cassis limonade siroop ranja sap appelsap sinaasappelsap  smoothie thee koffie koffiebonen koffiepads cups bier wijn  rosé prosecco tonic ijsthee`,
  bakken: `bloem meel tarwebloem zelfrijzend bakmeel suiker kristalsuiker basterdsuiker poedersuiker rietsuiker
    vanillesuiker vanille-extract bakpoeder gist maizena cacao cacaopoeder chocoladestukjes chocolate chips stroop
    schenkstroop pannenkoekenstroop pannenkoekmix pannenkoekenmix poffertjesmix cakemix taartbodem taartbodems glazuur
    marsepein gelatine spijs sprinkles`,
  baby: `luier luiers luierbroekjes zwemluiers billendoekjes babydoekjes babyvoeding flesvoeding opvolgmelk zuigelingenvoeding
    nutrilon olvarit bambix babypap fruithapje fruithapjes groentehapje groentehapjes knijpfruit babyhapje babykoekjes
    speen spenen fopspeen flesje flesjes babyshampoo babyzeep babyolie babycrème babylotion zinkzalf sudocrem luieremmer
    luieremmerzakken slabbetje slabbetjes tandjes rammelaar kinderparacetamol`,
  verzorging: `shampoo conditioner douchegel doucheschuim zeep handzeep tandpasta tandenborstel tandenborstels flosdraad
    floss mondwater deodorant deo scheermesjes scheerschuim scheergel aftershave maandverband tampons inlegkruisjes
    wattenstaafjes wattenschijfjes bodylotion dagcrème nachtcrème handcrème zonnebrand zonnebrandcrème aftersun
    lippenbalsem pleisters paracetamol ibuprofen vitamines vitamine multivitamine hoestdrank keelpastilles neusspray
    haarlak haargel haarelastiekjes nagellak make-up mascara reinigingsmelk contactlenzen lenzenvloeistof condooms`,
  dieren: `kattenvoer hondenvoer kattenbrokjes hondenbrokjes kattenbakkorrels kattenbakvulling kattensnoepjes
    hondensnoepjes kauwbot kauwstaaf vogelzaad visvoer konijnenvoer hooi strooisel hondenpoepzakjes poepzakjes
    kattengras vlooiendruppels`,
  diepvries: `diepvries diepvriesgroente doperwtjes ijs ijsjes pizza diepvriespizza diepvriesfruit friet frites kroketten
    bitterballen loempia  `,
  huishouden: `wc-papier toiletpapier keukenpapier keukenrol tissues zakdoekjes afwasmiddel vaatwastabletten vaatwasblokjes
    vaatwasmiddel glansspoelmiddel wasmiddel wasverzachter wasmiddeltabs vlekkenverwijderaar allesreiniger schoonmaakmiddel
    ontkalker wc-reiniger wc-blokjes chloor bleek glasreiniger sponsjes schuursponsjes vaatdoekjes schoonmaakdoekjes
    vuilniszakken afvalzakken pedaalemmerzakken aluminiumfolie folie vershoudfolie bakpapier diepvrieszakjes diepvrieszakken
    diepvriesbakjes diepvriesetiketten etiketten boterhamzakjes batterijen lampje lampjes kaarsen waxinelichtjes lucifers
    aansteker luchtverfrisser stofzuigerzakken handschoenen`,
};

// Woordeinden die veel zeggen over de categorie.
const SUFFIXES = [
  ['sap', 'drank'], ['poeder', 'kruiden'], ['saus', 'kruiden'], ['olie', 'kruiden'], ['azijn', 'kruiden'],
  ['brood', 'brood'], ['broodjes', 'brood'], ['broden', 'brood'], ['kaas', 'zuivel'], ['vlees', 'vlees'],
  ['filet', 'vlees'], ['gehakt', 'vlees'], ['worst', 'vlees'], ['yoghurt', 'zuivel'], ['melk', 'zuivel'],
  ['bonen', 'houdbaar'], ['bouillon', 'houdbaar'], ['blokjes', ''], ['thee', 'drank'], ['koek', 'snoep'],
];

const LIST = [];
for (const [cat, words] of Object.entries(KEYWORDS)) {
  // Losse woorden; termen van meerdere woorden staan hieronder in MULTI.
  for (const w of words.split(/\s+/)) if (w) LIST.push([w, cat]);
}
// Meerwoordige termen
const MULTI = [
  ['verse basilicum', 'groente'], ['verse peterselie', 'groente'], ['verse koriander', 'groente'], ['verse munt', 'groente'],
  ['verse dille', 'groente'], ['verse bieslook', 'groente'], ['verse tijm', 'groente'], ['verse rozemarijn', 'groente'],
  ['verse gember', 'groente'], ['rode peper', 'groente'], ['groene peper', 'groente'], ['zoete aardappel', 'groente'],
  ['rode ui', 'groente'], ['witte kool', 'groente'], ['rode kool', 'groente'], ['blauwe bessen', 'groente'],
  ['zwarte peper', 'kruiden'], ['italiaanse kruiden', 'kruiden'], ['garam masala', 'kruiden'], ['ras el hanout', 'kruiden'],
  ['jus d\'orange', 'drank'], ['rode wijn', 'drank'], ['witte wijn', 'drank'], ['filet americain', 'vlees'],
  ['crème fraîche', 'zuivel'], ['creme fraiche', 'zuivel'], ['zure room', 'zuivel'], ['griekse yoghurt', 'zuivel'],
  ['grana padano', 'zuivel'], ['parmezaanse kaas', 'zuivel'], ['geraspte kaas', 'zuivel'], ['halfvolle melk', 'zuivel'], ['plantaardige melk', 'zuivel'],
  ['gerookte paprikapoeder', 'kruiden'], ['provençaalse kruiden', 'kruiden'], ['bok choy', 'groente'], ['witte bonen', 'houdbaar'], ['bruine bonen', 'houdbaar'], ['zwarte bonen', 'houdbaar'],
  ['rode currypasta', 'pasta'], ['groene currypasta', 'pasta'], ['vegetarische kipstukjes', 'vlees'], ['cottage cheese', 'zuivel'], ['gevulde koek', 'snoep'], ['spinazie à la crème', 'diepvries'],
  ['tonijn uit blik', 'houdbaar'], ['gepelde tomaten', 'houdbaar'], ['kidney bonen', 'houdbaar'], ['wc papier', 'huishouden'],
  ['vegetarisch gehakt', 'vlees'], ['half om half', 'vlees'], ['diepvries', 'diepvries'],
];
for (const m of MULTI) LIST.push(m);

const norm = (s) => s.toLowerCase().normalize('NFC').replace(/[*_~`]/g, ' ').replace(/\s+/g, ' ').trim();

// Bepaal de categorie van een artikel. Wint: de vroegste vondst in de tekst, bij gelijke positie de langste.
export function categorize(name) {
  const s = ` ${norm(name)} `;
  let best = null;
  const consider = (idx, len, cat) => {
    if (!cat || idx < 0) return;
    if (!best || idx < best.idx || (idx === best.idx && len > best.len)) best = { idx, len, cat };
  };
  for (const [w, cat] of LIST) {
    // Woordbegin moet kloppen ("ui" niet in "fruit"); einde mag langer zijn ("champignons", "uien").
    const re = new RegExp(`[\\s(/,-]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u');
    const m = re.exec(s);
    if (m) consider(m.index + 1, w.length, cat);
  }
  // Achtervoegsels per woord (appelsap, paprikapoeder, rundergehakt …)
  const words = s.trim().split(' ');
  let pos = 1;
  for (const word of words) {
    const clean = word.replace(/[^\p{L}-]/gu, '');
    for (const [suf, cat] of SUFFIXES) {
      if (cat && clean.length > suf.length + 2 && clean.endsWith(suf)) consider(s.indexOf(word, pos - 1), clean.length, cat);
    }
    pos += word.length + 1;
  }
  return best?.cat || 'overig';
}

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍]/gu;

// Kop als "*Vlees & vis*", "**Zuivel**", "🥩 Vlees:" → categorie, of 'skip' voor menu/recept-secties.
function headerCategory(h) {
  const t = norm(h.replace(EMOJI, ''));
  if (/menu|recept|bereiding|instructie|gerecht|planning|dag \d/.test(t)) return 'skip';
  if (/overig|diversen|extra/.test(t)) return null;
  if (/groente|fruit/.test(t)) return 'groente';
  if (/vlees|vis\b|vega/.test(t)) return 'vlees';
  if (/zuivel|eieren|kaas/.test(t)) return 'zuivel';
  if (/brood|bakkerij/.test(t) && !/pasta|rijst/.test(t)) return 'brood';
  if (/pasta|rijst|wereld/.test(t)) return 'pasta';
  if (/houdba|conserv|blik/.test(t)) return 'houdbaar';
  if (/kruid|voorraad|saus|olie/.test(t)) return 'kruiden';
  if (/ontbijt|beleg/.test(t)) return 'ontbijt';
  if (/drank|drink/.test(t)) return 'drank';
  if (/diepvries/.test(t)) return 'diepvries';
  if (/baby|kind|luier/.test(t)) return 'baby';
  if (/drogist|verzorg|cosmetica|apotheek/.test(t)) return 'verzorging';
  if (/huishoud|schoonmaak/.test(t)) return 'huishouden';
  if (/huisdier|\bdier|kat|hond/.test(t)) return 'dieren';
  if (/bak(ken|producten)|stroop/.test(t)) return 'bakken';
  if (/snoep|koek|chips/.test(t)) return 'snoep';
  return null;
}

export const capitalize = (s) => (/^ij/i.test(s) ? 'IJ' + s.slice(2) : s[0].toUpperCase() + s.slice(1));

// Ziet de invoer eruit als een hele lijst in plaats van één artikel?
export function looksLikeList(text) {
  const t = text.trim();
  if (/\n/.test(t)) return t.split('\n').filter((l) => l.trim()).length > 1;
  if ((t.match(/\s[-–•·]\s/g) || []).length >= 2) return true;
  if ((t.match(/,\s/g) || []).length >= 2 && t.length > 25) return true;
  return /\*[^*]{3,40}\*/.test(t) && t.length > 40;
}

// Splits een geplakte lijst in artikelen met een categorie.
export function parseList(text) {
  let t = text.replace(/\r/g, '');
  // Koppen als *Vlees & vis* of **Zuivel** (eventueel met emoji ervoor) op een eigen regel zetten.
  t = t.replace(/(?:[\p{Extended_Pictographic}️‍]+\s*)?\*{1,2}([^*\n]{2,50})\*{1,2}:?/gu, '\n§$1\n');
  // Koppen met dubbele punt aan het eind van een regel: "Groente:"
  t = t.replace(/^\s*([\p{L}][\p{L} &,/'-]{2,40}):\s*$/gmu, '§$1');
  const parts = [];
  for (let line of t.split('\n')) {
    line = line.trim();
    if (!line) continue;
    if (line.startsWith('§')) { parts.push({ header: line.slice(1) }); continue; }
    // Opsommingen binnen één regel
    let pieces = line.split(/\s+[-–•·]\s+|^[-–•·*]\s+|;\s*/);
    if (pieces.length === 1 && (line.match(/,\s/g) || []).length >= 2) pieces = line.split(/,\s+/);
    for (const p of pieces) parts.push({ text: p });
  }
  const out = [];
  let section = null;
  for (const p of parts) {
    if (p.header !== undefined) { section = headerCategory(p.header); continue; }
    if (section === 'skip') continue;
    let name = p.text.replace(EMOJI, '').replace(/^[-–•·*\d.)\s]*(?=\d|\p{L})/u, (m) => (/\d/.test(m) && !/[.)]\s*$/.test(m) ? m : ''))
      .replace(/^[-–•·*]\s*/, '').replace(/\s+/g, ' ').trim();
    name = name.replace(/^\[\s?\]\s*/, '').replace(/[.,;:]+$/, '');
    if (!name || name.length < 2) continue;
    const keyword = categorize(name);
    // Het trefwoord van het artikel wint; de kop uit de geplakte lijst is de reserve.
    const cat = keyword !== 'overig' ? keyword : (section || 'overig');
    out.push({ name: capitalize(name), cat, suspicious: name.length > 60 || name.split(' ').length > 9 });
  }
  // Dubbele artikelen samenvoegen
  const seen = new Set();
  return out.filter((i) => { const k = i.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
