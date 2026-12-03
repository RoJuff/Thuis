// Ingebouwde recepten voor de weekmenu-generator.
// Hoeveelheden zijn PER PERSOON. Formaat per ingrediënt: "hoeveelheid eenheid naam" (eenheid mag ontbreken).

const R = (id, name, meal, opts, desc, ing) => ({ id, name, meal, veg: !!opts.veg, time: opts.time || 30, kids: opts.kids ?? true, desc, ing });

export const BUILTIN_RECIPES = [
  // ---------------- Diner ----------------
  R('d-tikka', 'Romige kip tikka masala met rijst', 'diner', { time: 35 }, 'Kip aanbraden met ui, knoflook en kruiden, laten sudderen in tomaat en kookroom. Met basmatirijst.',
    ['125 g kipfilet', '75 g basmatirijst', '0.5 st ui', '1 teen knoflook', '100 g tomatenblokjes', '50 ml kookroom', '1 tl garam masala', '0.5 tl kurkuma', '0.5 tl komijnpoeder', '15 g verse koriander']),
  R('d-spaghetti-bolo', 'Spaghetti bolognese', 'diner', { time: 30 }, 'Gehakt rul bakken met ui, wortel en knoflook, tomaten erbij en laten pruttelen. Met spaghetti en Parmezaanse kaas.',
    ['100 g rundergehakt', '90 g spaghetti', '0.5 st ui', '0.5 st wortel', '1 teen knoflook', '125 g tomatenblokjes', '0.5 el tomatenpuree', '1 tl italiaanse kruiden', '15 g Parmezaanse kaas']),
  R('d-zalm-puree', 'Zalm met aardappelpuree en sperziebonen', 'diner', { time: 30 }, 'Zalmfilet in de pan of oven, romige aardappelpuree en gekookte sperziebonen met een beetje boter.',
    ['1 st zalmfilet', '250 g kruimige aardappelen', '150 g sperziebonen', '50 ml melk', '10 g roomboter', '0.25 st citroen']),
  R('d-orzo-grieks', 'Griekse orzo met gehaktballetjes', 'diner', { time: 35 }, 'Kruidige gehaktballetjes uit de oven met orzo, tomaat, komkommer, rode ui en feta.',
    ['100 g rundergehakt', '75 g orzo', '0.25 st komkommer', '100 g cherrytomaten', '0.25 st rode ui', '40 g feta', '0.5 tl oregano', '10 g paneermeel', '0.25 st citroen']),
  R('d-pompoensoep', 'Romige pompoensoep met stokbrood', 'diner', { veg: true, time: 35 }, 'Pompoen, ui en zoete aardappel zacht koken in bouillon, pureren en afmaken met room. Met warm stokbrood.',
    ['200 g pompoenblokjes', '75 g zoete aardappel', '0.5 st ui', '1 st groentebouillonblokjes', '50 ml kookroom', '0.25 st afbakstokbrood', '0.5 tl kerriepoeder']),
  R('d-stamppot-boerenkool', 'Boerenkoolstamppot met rookworst', 'diner', { time: 30 }, 'Aardappelen en boerenkool samen koken, stampen met melk en boter. Met rookworst en eventueel jus.',
    ['300 g kruimige aardappelen', '150 g boerenkool', '0.5 st rookworst', '50 ml melk', '10 g roomboter', '1 tl mosterd']),
  R('d-hutspot', 'Hutspot met klapstuk of gehaktbal', 'diner', { time: 35 }, 'Aardappel, winterpeen en ui samen koken en grof stampen. Met een gehaktbal en jus.',
    ['250 g kruimige aardappelen', '200 g winterpeen', '0.5 st ui', '125 g rundergehakt', '10 g roomboter', '5 g paneermeel']),
  R('d-andijvie', 'Andijviestamppot met spekjes', 'diner', { time: 25 }, 'Gekookte aardappels stampen met rauwe andijvie, gebakken spekjes en een scheut melk.',
    ['300 g kruimige aardappelen', '150 g andijvie', '60 g spekjes', '50 ml melk', '1 tl mosterd']),
  R('d-nasi', 'Nasi goreng met kip en ei', 'diner', { time: 30 }, 'Rijst bakken met kip, prei, kool en nasikruiden; met een gebakken eitje en kroepoek.',
    ['75 g rijst', '100 g kipfilet', '0.25 st prei', '75 g witte kool', '1 st eieren', '1 el ketjap', '1 tl sambal', '15 g kroepoek']),
  R('d-bami', 'Bami goreng met saté', 'diner', { time: 30 }, 'Mie roerbakken met groenten en kip, met satésaus en komkommer.',
    ['75 g mie', '100 g kipfilet', '100 g roerbakgroente', '1 el ketjap', '50 ml satésaus', '0.25 st komkommer']),
  R('d-wraps', 'Wraps met kip en guacamole', 'diner', { time: 25 }, 'Gekruide kipreepjes met paprika en ui, avocado, sla en zure room in warme wraps.',
    ['2 st wraps', '100 g kipfilet', '0.5 st paprika', '0.5 st avocado', '30 g ijsbergsla', '30 ml zure room', '25 g geraspte kaas', '0.5 tl paprikapoeder']),
  R('d-taco', 'Mexicaanse tacoschotel', 'diner', { time: 35 }, 'Gehakt met kidneybonen, mais en tomaat, afgedekt met tortillachips en kaas uit de oven.',
    ['100 g rundergehakt', '60 g kidneybonen', '40 g mais', '100 g tomatenblokjes', '40 g tortillachips', '30 g geraspte kaas', '0.5 st paprika', '1 tl paprikapoeder']),
  R('d-chili-sin', 'Chili sin carne', 'diner', { veg: true, time: 35 }, 'Bonen, linzen en paprika in een pittige tomatensaus, met rijst en zure room.',
    ['75 g rijst', '100 g kidneybonen', '50 g linzen', '0.5 st paprika', '0.5 st ui', '150 g tomatenblokjes', '1 tl komijnpoeder', '30 ml zure room']),
  R('d-pasta-pesto', 'Pasta pesto met kip en tomaatjes', 'diner', { time: 20 }, 'Pasta door groene pesto met gebakken kip, cherrytomaatjes en rucola.',
    ['90 g penne', '100 g kipfilet', '30 g pesto', '100 g cherrytomaten', '20 g rucola', '15 g Parmezaanse kaas']),
  R('d-pasta-spinazie', 'Pasta met spinazie, ricotta en citroen', 'diner', { veg: true, time: 20 }, 'Romige pasta met spinazie, ricotta, knoflook en citroenrasp.',
    ['90 g tagliatelle', '100 g spinazie', '60 g ricotta', '1 teen knoflook', '0.25 st citroen', '15 g Parmezaanse kaas']),
  R('d-lasagne', 'Lasagne', 'diner', { time: 60 }, 'Lagen lasagnebladen, gehaktsaus en bechamel, gegratineerd met kaas.',
    ['3 st lasagnebladen', '100 g rundergehakt', '150 g tomatenblokjes', '0.5 st ui', '100 ml melk', '10 g roomboter', '10 g bloem', '30 g geraspte kaas']),
  R('d-groentelasagne', 'Groentelasagne met courgette en aubergine', 'diner', { veg: true, time: 60 }, 'Lasagne met geroosterde courgette, aubergine, tomatensaus en mozzarella.',
    ['3 st lasagnebladen', '0.5 st courgette', '0.25 st aubergine', '150 g tomatenblokjes', '60 g mozzarella', '15 g Parmezaanse kaas']),
  R('d-ovenschotel-kip', 'Ovenschotel met kip, broccoli en krieltjes', 'diner', { time: 40 }, 'Krieltjes, broccoli en kip met kookroom en kaas uit de oven.',
    ['250 g krieltjes', '100 g kipfilet', '150 g broccoli', '50 ml kookroom', '30 g geraspte kaas']),
  R('d-shoarma', 'Shoarma met pita en knoflooksaus', 'diner', { time: 20 }, 'Gebakken shoarmavlees in pitabroodjes met sla, tomaat, komkommer en knoflooksaus.',
    ['125 g shoarma', '2 st pitabroodje', '30 g ijsbergsla', '1 st tomaten', '0.25 st komkommer', '30 ml knoflooksaus']),
  R('d-burger', 'Zelfgemaakte hamburgers met frietjes', 'diner', { time: 35 }, 'Burgers op een broodje met sla, tomaat, kaas en augurk; ovenfrietjes en coleslaw.',
    ['1 st hamburger', '1 st hamburgerbroodje', '1 plak kaas', '1 st tomaten', '15 g ijsbergsla', '150 g friet', '75 g coleslaw']),
  R('d-vis-oven', 'Kabeljauw uit de oven met groenten en krieltjes', 'diner', { time: 35 }, 'Kabeljauw op een bedje van courgette, paprika en tomaat, met krieltjes.',
    ['1 st kabeljauw', '250 g krieltjes', '0.5 st courgette', '0.5 st paprika', '1 st tomaten', '0.25 st citroen']),
  R('d-kibbeling', 'Visburrito met koolvis en mangosalsa', 'diner', { time: 30 }, 'Gebakken koolvis in wraps met mango, rode ui, koriander en limoen.',
    ['125 g koolvis', '2 st wraps', '0.33 st mango', '0.25 st rode ui', '0.25 st limoen', '15 g verse koriander', '30 g ijsbergsla']),
  R('d-curry-groente', 'Groene curry met groenten en tofu', 'diner', { veg: true, time: 30 }, 'Tofu en groenten in kokosmelk met groene currypasta, met rijst.',
    ['75 g pandanrijst', '100 g tofu', '150 g roerbakgroente', '100 ml kokosmelk', '1 el groene currypasta', '0.25 st limoen']),
  R('d-dahl', 'Linzendahl met naan', 'diner', { veg: true, time: 30 }, 'Rode linzen met ui, gember, tomaat en kokosmelk; met naan en spinazie.',
    ['75 g rode linzen', '0.5 st ui', '1 teen knoflook', '5 g gember', '100 g tomatenblokjes', '75 ml kokosmelk', '50 g spinazie', '1 st naan', '1 tl kerriepoeder']),
  R('d-risotto', 'Paddenstoelenrisotto', 'diner', { veg: true, time: 40 }, 'Romige risotto met kastanjechampignons, Parmezaanse kaas en peterselie.',
    ['80 g risottorijst', '150 g kastanjechampignons', '0.5 st ui', '1 st groentebouillonblokjes', '20 g Parmezaanse kaas', '10 g roomboter']),
  R('d-quiche', 'Quiche met prei en geitenkaas', 'diner', { veg: true, time: 50 }, 'Hartige taart met prei, geitenkaas en eieren; met een frisse salade.',
    ['1.5 plak bladerdeeg', '0.5 st prei', '40 g geitenkaas', '1.5 st eieren', '40 ml kookroom', '40 g sla']),
  R('d-pizza', 'Zelfgemaakte pizza', 'diner', { veg: true, time: 35 }, 'Pizzabodem met tomatensaus, mozzarella, paprika, champignons en rucola.',
    ['1 st pizzabodem', '50 ml tomatensaus', '60 g mozzarella', '0.33 st paprika', '50 g champignons', '15 g rucola']),
  R('d-gnocchi', 'Gnocchi uit de oven met tomaat en mozzarella', 'diner', { veg: true, time: 25 }, 'Gnocchi in tomatensaus met mozzarella en basilicum uit de oven.',
    ['200 g gnocchi', '150 g tomatenblokjes', '60 g mozzarella', '1 teen knoflook', '10 g verse basilicum']),
  R('d-pannenkoeken', 'Pannenkoeken', 'diner', { veg: true, time: 30 }, 'Pannenkoeken naar keuze: met appel, kaas of stroop.',
    ['75 g bloem', '150 ml melk', '1 st eieren', '0.5 st appels', '20 g geraspte kaas', '1 el stroop']),
  R('d-soep-tomaat', 'Tomatensoep met balletjes en tosti', 'diner', { time: 30 }, 'Gevulde tomatensoep met soepballetjes, met een tosti ham-kaas.',
    ['200 g tomatenblokjes', '50 g rundergehakt', '0.5 st ui', '1 st groentebouillonblokjes', '2 plak brood', '1 plak ham', '1 plak kaas']),
  R('d-erwtensoep', 'Snert (erwtensoep)', 'diner', { time: 90 }, 'Dikke erwtensoep met spliterwten, groenten en rookworst; roggebrood met spek erbij.',
    ['75 g spliterwten', '0.25 st prei', '0.5 st wortel', '50 g knolselderij', '0.33 st rookworst', '1 plak roggebrood']),
  R('d-kipsate', 'Kipsaté met rijst en atjar', 'diner', { time: 30 }, 'Gemarineerde kipspiesjes met satésaus, rijst, kroepoek en komkommersalade.',
    ['75 g rijst', '125 g kippendijen', '75 ml satésaus', '0.25 st komkommer', '15 g kroepoek', '1 el ketjap']),
  R('d-stoof', 'Hachee met rode kool en aardappelen', 'diner', { time: 150 }, 'Stoofvlees met uien, laurier en kruidnagel, langzaam gegaard. Met rode kool en aardappelen.',
    ['150 g stoofvlees', '1 st ui', '250 g kruimige aardappelen', '150 g rode kool', '1 st laurierblad']),
  R('d-schnitzel', 'Schnitzel met gebakken aardappeltjes en salade', 'diner', { time: 30 }, 'Gepaneerde schnitzel met gebakken krieltjes en een frisse salade.',
    ['1 st schnitzel', '250 g krieltjes', '50 g sla', '0.25 st komkommer', '0.25 st citroen']),
  R('d-couscous', 'Couscous met geroosterde groenten en halloumi', 'diner', { veg: true, time: 30 }, 'Geroosterde paprika, courgette en rode ui met couscous, gebakken halloumi en munt.',
    ['75 g couscous', '0.5 st paprika', '0.5 st courgette', '0.25 st rode ui', '60 g halloumi', '5 g verse munt', '0.25 st citroen']),
  R('d-wokzalm', 'Teriyakizalm met noedels en paksoi', 'diner', { time: 25 }, 'Zalm in teriyakisaus met noedels, paksoi en sesam.',
    ['1 st zalmfilet', '75 g noedels', '1 st paksoi', '2 el teriyakisaus', '5 g sesamzaad']),
  R('d-gado', 'Gado gado met ei', 'diner', { veg: true, time: 30 }, 'Gekookte groenten, aardappel en tahoe met pindasaus en een gekookt ei.',
    ['150 g krieltjes', '100 g sperziebonen', '50 g taugé', '75 g witte kool', '1 st eieren', '75 ml satésaus', '75 g tofu']),
  R('d-ovenkip', 'Hele kippenpoten uit de oven met zoete aardappel', 'diner', { time: 50 }, 'Gekruide kippenpoten met partjes zoete aardappel en rode ui uit de oven, met yoghurtsaus.',
    ['1 st kippenpoot', '200 g zoete aardappel', '0.5 st rode ui', '50 g griekse yoghurt', '1 tl paprikapoeder']),
  R('d-mac', 'Macaroni met ham en kaas', 'diner', { time: 25 }, 'Macaroni met gehakt of ham, tomatensaus, paprika en geraspte kaas.',
    ['90 g macaroni', '75 g rundergehakt', '0.5 st paprika', '0.5 st ui', '100 g tomatenblokjes', '25 g geraspte kaas']),
  R('d-gevulde-paprika', 'Gevulde paprika met rijst en feta', 'diner', { veg: true, time: 45 }, 'Paprika gevuld met rijst, tomaat, ui en feta, uit de oven.',
    ['1 st paprika', '50 g rijst', '75 g tomatenblokjes', '0.25 st ui', '40 g feta', '0.5 tl oregano']),
  R('d-poke', 'Pokébowl met zalm en edamame', 'diner', { time: 25 }, 'Sushirijst met zalm, avocado, komkommer, edamame, wortel en sojasaus.',
    ['75 g sushirijst', '100 g zalmfilet', '0.5 st avocado', '0.25 st komkommer', '50 g edamame', '0.5 st wortel', '1 el sojasaus']),

  // ---------------- Lunch ----------------
  R('l-broodjes', 'Broodjes met kaas, ham en salade', 'lunch', { time: 10 }, 'Volkoren broodjes met kaas, ham, tomaat, komkommer en sla.',
    ['2 st broodjes', '1 plak kaas', '1 plak ham', '0.5 st tomaten', '0.1 st komkommer']),
  R('l-tosti', 'Tosti ham-kaas', 'lunch', { time: 10 }, 'Klassieke tosti met ham en kaas, met ketchup.',
    ['2 plak brood', '1 plak ham', '2 plak kaas']),
  R('l-wrap-hummus', 'Wrap met hummus en geroosterde groenten', 'lunch', { veg: true, time: 15 }, 'Wraps met hummus, geroosterde paprika, rucola en feta.',
    ['1 st wraps', '40 g hummus', '0.5 st paprika', '15 g rucola', '25 g feta']),
  R('l-salade-ei', 'Salade met ei en avocado', 'lunch', { veg: true, time: 15 }, 'Gemengde sla met gekookt ei, avocado, tomaat en croutons.',
    ['50 g sla', '1 st eieren', '0.5 st avocado', '1 st tomaten', '15 g croutons']),
  R('l-soep', 'Groentesoep met brood', 'lunch', { veg: true, time: 25 }, 'Snelle groentesoep met soepgroente en bouillon, met een bolletje.',
    ['150 g soepgroente', '0.5 st groentebouillonblokjes', '1 st broodjes']),
  R('l-uitsmijter', 'Uitsmijter', 'lunch', { time: 10 }, 'Gebakken eieren op brood met ham en kaas.',
    ['2 plak brood', '2 st eieren', '1 plak ham', '1 plak kaas']),
  R('l-bagel-zalm', 'Bagel met gerookte zalm en roomkaas', 'lunch', { time: 10 }, 'Bagel met roomkaas, gerookte zalm, rode ui en dille.',
    ['1 st bagels', '30 g roomkaas', '50 g gerookte zalm', '0.1 st rode ui']),
  R('l-pastasalade', 'Pastasalade met pesto', 'lunch', { veg: true, time: 20 }, 'Pasta met pesto, cherrytomaten, mozzarella en rucola.',
    ['70 g fusilli', '20 g pesto', '75 g cherrytomaten', '40 g mozzarella', '10 g rucola']),
  R('l-kipsalade', 'Broodje kipsalade', 'lunch', { time: 15 }, 'Zelfgemaakte kipsalade met ei en bieslook op een stokbroodje.',
    ['0.33 st stokbrood', '75 g kipfilet', '0.5 st eieren', '1 el mayonaise']),
  R('l-croissant', 'Croissants met kaas en jam', 'lunch', { veg: true, time: 10 }, 'Afgebakken croissants met kaas of jam.',
    ['2 st croissants', '1 plak kaas', '1 el jam']),

  // ---------------- Ontbijt ----------------
  R('o-yoghurt', 'Yoghurt met granola en fruit', 'ontbijt', { veg: true, time: 5 }, 'Griekse yoghurt met granola, blauwe bessen en een beetje honing.',
    ['150 g griekse yoghurt', '40 g granola', '50 g blauwe bessen', '1 tl honing']),
  R('o-brood', 'Boterhammen met beleg', 'ontbijt', { veg: true, time: 5 }, 'Volkoren brood met kaas, pindakaas of hagelslag.',
    ['2 plak brood', '1 plak kaas', '1 el pindakaas']),
  R('o-havermout', 'Havermoutpap met appel en kaneel', 'ontbijt', { veg: true, time: 10 }, 'Warme havermout gekookt in melk met geraspte appel en kaneel.',
    ['50 g havermout', '200 ml melk', '0.5 st appels', '0.25 tl kaneel']),
  R('o-eitjes', 'Roerei met toast', 'ontbijt', { veg: true, time: 10 }, 'Romig roerei met bieslook op geroosterd brood.',
    ['2 st eieren', '2 plak brood', '10 ml melk']),
  R('o-smoothie', 'Smoothie bowl', 'ontbijt', { veg: true, time: 10 }, 'Bevroren fruit met banaan en yoghurt, met granola en kokos.',
    ['100 g diepvriesfruit', '1 st bananen', '100 g yoghurt', '25 g granola']),
  R('o-croissant', 'Croissant en jus d\'orange', 'ontbijt', { veg: true, time: 15 }, 'Afgebakken croissants met boter en jam, en een glas sinaasappelsap.',
    ['1 st croissants', '200 ml sinaasappelsap', '1 el jam']),
  R('o-muesli', 'Muesli met melk en banaan', 'ontbijt', { veg: true, time: 5 }, 'Muesli met melk en plakjes banaan.',
    ['60 g muesli', '200 ml melk', '0.5 st bananen']),
  R('o-pancakes', 'Bananenpannenkoekjes', 'ontbijt', { veg: true, time: 15 }, 'Kleine pannenkoekjes van banaan, ei en havermout met honing.',
    ['1 st bananen', '1 st eieren', '30 g havermout', '1 tl honing']),
];

// Basisartikelen die je meestal al in huis hebt: die komen standaard niet op de lijst.
export const PANTRY = new Set(['zout', 'peper', 'zwarte peper', 'olijfolie', 'olie', 'zonnebloemolie', 'bloem', 'suiker',
  'garam masala', 'kurkuma', 'komijnpoeder', 'kerriepoeder', 'paprikapoeder', 'oregano', 'italiaanse kruiden', 'kaneel',
  'laurierblad', 'ketjap', 'sojasaus', 'sambal', 'mosterd', 'mayonaise', 'honing', 'stroop', 'tomatenpuree', 'jam',
  'pindakaas', 'sesamzaad', 'paneermeel', 'teriyakisaus', 'groentebouillonblokjes']);

const UNITS = {
  g: 'g', gr: 'g', gram: 'g', kg: 'kg', ml: 'ml', cl: 'cl', dl: 'dl', l: 'l', liter: 'l',
  el: 'el', eetlepel: 'el', eetlepels: 'el', tl: 'tl', theelepel: 'tl', theelepels: 'tl',
  st: 'st', stuk: 'st', stuks: 'st', teen: 'teen', tenen: 'teen', teentje: 'teen', teentjes: 'teen',
  blik: 'blik', blikken: 'blik', pak: 'pak', pakken: 'pak', bakje: 'bakje', bakjes: 'bakje',
  zak: 'zak', zakje: 'zakje', zakjes: 'zakje', plak: 'plak', plakken: 'plak', plakjes: 'plak', bos: 'bos', bosje: 'bos',
};

// "400 g kipfilet" → { qty: 400, unit: 'g', name: 'kipfilet' }. Ook "1,5 kg", "½ ui", "2 uien".
export function parseIngredient(line) {
  let s = line.trim().replace(/^[-–•*]\s*/, '').replace('½', '0.5').replace('¼', '0.25').replace('¾', '0.75');
  const m = s.match(/^(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*([a-zA-Z]+\.?)?\s+(.+)$/);
  if (!m) return { qty: null, unit: '', name: s };
  let qty = parseFloat(m[1].replace(',', '.'));
  let unit = (m[2] || '').toLowerCase().replace('.', '');
  let name = m[3].trim();
  if (unit && !UNITS[unit]) { name = `${m[2]} ${name}`; unit = 'st'; }
  unit = UNITS[unit] || 'st';
  if (unit === 'kg') { qty *= 1000; unit = 'g'; }
  if (unit === 'l') { qty *= 1000; unit = 'ml'; }
  if (unit === 'cl') { qty *= 10; unit = 'ml'; }
  if (unit === 'dl') { qty *= 100; unit = 'ml'; }
  return { qty, unit, name };
}

const fmtNum = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// Afronden naar wat je in de winkel koopt.
export function formatAmount(qty, unit) {
  if (qty == null) return '';
  if (unit === 'g' || unit === 'ml') {
    if (qty >= 1000 && qty % 100 < 1e-9) return `${fmtNum(qty / 1000)} ${unit === 'g' ? 'kg' : 'liter'}`;
    const step = qty > 250 ? 50 : qty > 50 ? 25 : 5;
    const r = Math.ceil(qty / step - 1e-9) * step;
    if (r >= 1000) return `${fmtNum(Math.ceil(r / 100) / 10)} ${unit === 'g' ? 'kg' : 'liter'}`;
    return `${r} ${unit}`;
  }
  if (unit === 'el' || unit === 'tl') return `${fmtNum(Math.ceil(qty * 2) / 2)} ${unit}`;
  const n = Math.ceil(qty - 0.05);
  const plural = { plak: 'plakken', teen: 'tenen', blik: 'blikken', bakje: 'bakjes', zakje: 'zakjes', zak: 'zakken', pak: 'pakken' };
  return unit === 'st' ? `${n}` : `${n} ${n > 1 ? plural[unit] || unit : unit}`;
}
