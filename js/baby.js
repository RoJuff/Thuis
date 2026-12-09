// Baby: sprongenschema op basis van de uitgerekende datum, teksten per sprong,
// slaapgeluiden (Web Audio) en hulpjes voor slaap en groei.
import * as D from './dates.js';

// Weken na de uitgerekende datum waarin een sprong ongeveer valt (de onrustige periode).
// Dit is een richtlijn: elke baby is anders, een paar dagen of een week verschil is normaal.
export const LEAPS = [
  {
    n: 1, name: 'Nieuwe gewaarwordingen', from: 4.5, to: 5.5,
    world: 'Alles wat je baby ziet, hoort, ruikt en voelt komt ineens sterker binnen. De zintuigen werken beter samen en de wereld voelt voor het eerst echt “anders”.',
    signs: ['Wil veel vaker gedragen worden', 'Huilt meer, vooral aan het eind van de dag', 'Wil vaker drinken, ook als voeding troost'],
    skills: ['Kijkt langer en aandachtiger naar gezichten', 'Volgt een langzaam bewegend voorwerp met de ogen', 'Eerste echte glimlach naar jullie', 'Reageert duidelijker op stemmen en geluiden', 'Maakt meer zachte geluidjes', 'Houdt in buikligging het hoofdje even op'],
    play: ['Breng je gezicht op 20 tot 30 cm en praat of zing zachtjes', 'Geef een rustige massage na het badje', 'Laat zwart-witte plaatjes of een contrastkaart zien', 'Draag je baby in een draagzak tijdens het opruimen'],
    tip: 'Houd de prikkels laag: gedimd licht, weinig bezoek en veel huid-op-huidcontact helpen.',
  },
  {
    n: 2, name: 'Patronen', from: 7.5, to: 9.5,
    world: 'Je baby begint vaste vormen en herhalingen te herkennen: het eigen handje, een lamp, de vorm van jullie gezicht. Ook in het eigen lijfje ontdekt hij of zij patronen.',
    signs: ['Heeft minder zin in spelen alleen', 'Slaapt onrustiger of korter', 'Wil steeds dicht bij jullie zijn'],
    skills: ['Kijkt geboeid naar de eigen handjes en voetjes', 'Slaat met armpjes naar speelgoed', 'Draait het hoofd naar een geluid toe', 'Maakt korte klanken zoals “aa” en “oe”', 'Tilt het hoofd hoger op in buikligging', 'Lacht terug als jullie lachen'],
    play: ['Geef een lichte rammelaar in het handje', 'Leg een babyspiegel naast de speelmat', 'Doe buiktijd met een speeltje net voor het hoofd', 'Zing liedjes met vaste gebaren'],
    tip: 'Korte momenten buiktijd, een paar keer per dag, zijn genoeg. Stop zodra je baby het niet meer leuk vindt.',
  },
  {
    n: 3, name: 'Vloeiende overgangen', from: 11.5, to: 12.5,
    world: 'Bewegingen, klanken en beelden lopen nu soepel in elkaar over. Je baby merkt dat een stem kan aanzwellen of dat een bal rustig kan wegrollen.',
    signs: ['Huilt sneller en is moeilijker te troosten', 'Wordt wat eenkenniger bij onbekenden', 'Drinkt onrustig of laat de borst of fles los'],
    skills: ['Grijpt soepeler naar iets dat dichtbij is', 'Volgt een voorwerp vloeiend met de ogen', 'Kraait of gilt met hoge en lage tonen', 'Brengt handjes samen naar de mond', 'Duwt zich op de armpjes op in buikligging', 'Draait misschien van buik naar rug'],
    play: ['Beweeg een speeltje langzaam van links naar rechts', 'Praat afwisselend hoog en laag', 'Schommel zachtjes op je arm of in een hangmatje', 'Kijk samen naar een boekje met grote plaatjes'],
    tip: 'Afwisselen helpt: even spelen, dan even rust. Een overprikkelde baby gaapt, kijkt weg of wordt rood.',
  },
  {
    n: 4, name: 'Gebeurtenissen', from: 14.5, to: 19.5,
    world: 'Je baby ziet nu korte reeksen als één geheel: de bal valt, stuitert en rolt weg. Dit is vaak een lange en pittige sprong, die soms samenvalt met de bekende slaapterugval rond 4 maanden.',
    signs: ['Wordt vaker wakker ’s nachts', 'Wil overdag vaker bij jullie op schoot', 'Stopt alles in de mond, ook tijdens het drinken'],
    skills: ['Pakt gericht iets vast en houdt het vast', 'Geeft speelgoed door van de ene naar de andere hand', 'Rolt om', 'Brabbelt met klanken als “ba” en “ga”', 'Lacht hardop', 'Herkent bekende gezichten van een afstand'],
    play: ['Speel kiekeboe met je handen voor je gezicht', 'Laat een speeltje vallen en raap het samen op', 'Doe de geluidjes van je baby na, en wacht op antwoord', 'Laat je baby verschillende materialen voelen'],
    tip: 'Houd ’s nachts dezelfde rustige routine aan. Een sprong is tijdelijk; nieuwe gewoontes blijven vaak langer.',
  },
  {
    n: 5, name: 'Relaties', from: 22.5, to: 26.5,
    world: 'Je baby begrijpt afstand: iets kan dichtbij of ver weg zijn, ergens in of achter zitten. Ook dat jullie kunnen weglopen. Daardoor kan eenkennigheid of verlatingsangst opspelen.',
    signs: ['Huilt als jullie de kamer uitlopen', 'Is eenkennig bij bekenden die minder vaak komen', 'Slaapt slechter in of wordt vaker wakker'],
    skills: ['Merkt het op als jullie weggaan', 'Zoekt waar een gevallen speeltje is gebleven', 'Zit met steun, of al even zelf', 'Houdt in elke hand iets vast', 'Reageert op de eigen naam', 'Schuift of draait over de grond om iets te pakken'],
    play: ['Verstop een speeltje half onder een doekje', 'Doe blokjes in een bak en weer eruit', 'Zeg altijd even dat je weggaat en weer terugkomt', 'Rol een bal heen en weer'],
    tip: 'Afscheid nemen en terugkomen oefenen helpt: kort weg, en altijd duidelijk terug.',
  },
  {
    n: 6, name: 'Categorieën', from: 33.5, to: 37.5,
    world: 'Je baby ontdekt dat dingen bij elkaar horen: alle honden zijn honden, ook als ze er anders uitzien. Voorwerpen worden van alle kanten onderzocht.',
    signs: ['Wil vooral bij één van jullie zijn', 'Is snel boos als iets niet lukt', 'Eet of drinkt minder goed'],
    skills: ['Herkent dieren of dingen in een boekje', 'Onderzoekt voorwerpen grondig: draaien, knijpen, kloppen', 'Doet gezichtsuitdrukkingen na', 'Zwaait of klapt in de handjes', 'Trekt zich op aan meubels', 'Zegt klanken als “mama” of “papa”'],
    play: ['Maak dierengeluiden bij een plaatjesboek', 'Sorteer samen: blokjes in de ene bak, ballen in de andere', 'Maak een voelzakje met stof, folie en een borstel', 'Wijs dingen aan en benoem ze'],
    tip: 'Benoem veel wat je ziet en doet. Je baby begrijpt al veel meer woorden dan hij of zij zelf kan zeggen.',
  },
  {
    n: 7, name: 'Volgordes', from: 41.5, to: 46.5,
    world: 'Je baby snapt dat sommige dingen in een vaste volgorde gaan: eerst het blokje pakken, dan op de toren zetten. Hij of zij wil graag zelf meedoen.',
    signs: ['Wordt boos als jullie iets voor hem of haar doen', 'Klampt zich vast bij het weggaan', 'Wil niet slapen omdat er nog zoveel te doen is'],
    skills: ['Zet twee blokjes op elkaar', 'Wijst naar iets dat hij of zij wil hebben', 'Helpt mee bij het aankleden: steekt een arm uit', 'Probeert zelf te eten met een lepel of handjes', 'Loopt langs de bank of tafel', 'Begrijpt korte woorden zoals “nee” en “bal”'],
    play: ['Bouw torens en gooi ze samen om', 'Speel met een vormenstoof', 'Ruim samen op: “de bal gaat in de mand”', 'Zing liedjes waarin dingen steeds in dezelfde volgorde gebeuren'],
    tip: 'Geef tijd om zelf te proberen, ook al gaat het langzaam of wordt het een rommeltje.',
  },
  {
    n: 8, name: 'Programma’s', from: 50.5, to: 54.5,
    world: 'Je kind ziet hoe meerdere stappen samen een geheel vormen, zoals boodschappen doen of de tafel dekken, en doet daar vol overgave aan mee.',
    signs: ['Is wisselend in stemming', 'Wil weer vaker gedragen worden', 'Wordt ’s nachts wakker en wil bij jullie liggen'],
    skills: ['Doet huishoudelijke dingen na, zoals vegen of bellen', 'Zegt eerste woordjes met betekenis', 'Zet de eerste stapjes los', 'Brengt iets als je erom vraagt', 'Geeft een knuffel of pop “te eten”', 'Kiest zelf tussen twee dingen'],
    play: ['Geef een pannetje en lepel: samen “koken”', 'Speel winkeltje of telefoontje', 'Laat je kind kleine klusjes doen, zoals sokken in de mand', 'Maak een wandeling en vertel wat jullie onderweg zien'],
    tip: 'Laat je kind “helpen”. Het duurt langer, maar het is precies wat hij of zij nu wil oefenen.',
  },
  {
    n: 9, name: 'Principes', from: 59.5, to: 64.5,
    world: 'Je kind gaat flexibeler denken: er zijn meerdere manieren om iets te doen. Het test uit, maakt plannetjes en ontdekt grenzen, ook die van jullie.',
    signs: ['Zegt vaker “nee” of verzet zich', 'Heeft driftbuien als iets anders gaat dan gepland', 'Is extra aanhankelijk of juist heel eigenwijs'],
    skills: ['Probeert iets op verschillende manieren als het niet lukt', 'Doet volwassenen tot in detail na', 'Gebruikt meer woorden, soms al twee samen', 'Test of een regel echt een regel is', 'Helpt mee met opruimen', 'Laat zien wat hij of zij wil met woorden en gebaren'],
    play: ['Maak eenvoudige puzzels met knopjes', 'Speel verstoppertje in huis', 'Speel “alsof”: verzorgen, koken, auto rijden', 'Ga buiten op ontdekking: stenen, blaadjes, plassen'],
    tip: 'Geef keuzes binnen grenzen: “wil je de rode of de blauwe beker?” werkt beter dan “wat wil je?”.',
  },
  {
    n: 10, name: 'Systemen', from: 70.5, to: 75.5,
    world: 'Je kind gaat zichzelf zien als iemand met een eigen wil, en begrijpt dat er in jullie gezin regels en gewoontes gelden. Ook gevoelens van anderen gaan meetellen.',
    signs: ['Wil alles zelf en per se op een bepaalde manier', 'Is snel verdrietig of gefrustreerd', 'Slaapt slechter of wil langer bij jullie blijven'],
    skills: ['Herkent zichzelf in de spiegel', 'Zegt “ik”, “mijn” of de eigen naam', 'Kent de regels in huis en wijst jullie erop', 'Troost iemand die verdrietig is', 'Speelt fantasiespel met een verhaaltje', 'Maakt korte zinnetjes'],
    play: ['Verkleden en rollenspel', 'Tekenen en kleien', 'Samen koken of bakken met een echte taak', 'Lees boekjes over gevoelens en praat erover'],
    tip: 'Benoem gevoelens: “je bent boos, omdat het niet lukt”. Dat helpt je kind ze te leren begrijpen.',
  },
];

export const SIGNS_GENERAL = ['Meer huilen of sneller van slag', 'Meer vastklampen en bij jullie willen zijn', 'Slechter slapen', 'Anders drinken of eten', 'Minder zin in spelen'];

export const leap = (n) => LEAPS.find((l) => l.n === +n);
export const skillId = (n, i) => `babyskill-${n}-${i}`;

// Datums per sprong, gerekend vanaf de uitgerekende datum.
export function leapDates(due, l) {
  return { start: D.addDays(due, Math.round(l.from * 7)), end: D.addDays(due, Math.round(l.to * 7)) };
}

export function schedule(due) {
  return LEAPS.map((l) => ({ ...l, ...leapDates(due, l) }));
}

// Waar zit de baby nu? { kind: 'leap' | 'calm' | 'done' | 'before', leap, next, daysLeft, daysTo }
export function phase(due, on = D.today()) {
  const s = schedule(due);
  const cur = s.find((l) => on >= l.start && on <= l.end);
  if (cur) return { kind: 'leap', leap: cur, daysLeft: D.diffDays(on, cur.end), progress: D.diffDays(cur.start, on) / Math.max(1, D.diffDays(cur.start, cur.end)) };
  const next = s.find((l) => l.start > on);
  if (!next) return { kind: 'done' };
  const prev = [...s].reverse().find((l) => l.end < on);
  return { kind: prev ? 'calm' : 'before', next, daysTo: D.diffDays(on, next.start) };
}

export function leapOn(due, date) {
  const s = schedule(due);
  return s.find((l) => date >= l.start && date <= l.end) || [...s].reverse().find((l) => l.start <= date) || null;
}

// Leeftijd in woorden, vanaf de geboortedatum (of anders de uitgerekende datum).
export function ageLabel(from, on = D.today()) {
  const days = D.diffDays(from, on);
  if (days < 0) {
    const w = Math.ceil(-days / 7);
    return `nog ${-days < 7 ? `${-days} ${-days === 1 ? 'dag' : 'dagen'}` : `${w} weken`} tot de uitgerekende datum`;
  }
  const weeks = Math.floor(days / 7);
  if (weeks < 13) return `${weeks} ${weeks === 1 ? 'week' : 'weken'}${days % 7 ? ` en ${days % 7} ${days % 7 === 1 ? 'dag' : 'dagen'}` : ''}`;
  const a = D.parse(from); const b = D.parse(on);
  let months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) months--;
  if (months < 24) return `${months} maanden`;
  const y = Math.floor(months / 12); const m = months % 12;
  return `${y} jaar${m ? ` en ${m} ${m === 1 ? 'maand' : 'maanden'}` : ''}`;
}
export const weekNumber = (due, on = D.today()) => Math.floor(D.diffDays(due, on) / 7);

// ---------- Slaap ----------

export function minutesBetween(a, b) {
  return Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000));
}
export function durationLabel(min) {
  const h = Math.floor(min / 60); const m = min % 60;
  return h ? `${h} u${m ? ` ${m} min` : ''}` : `${m} min`;
}
export const clock = (isoTime) => new Date(isoTime).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
export const localDate = (isoTime) => D.iso(new Date(isoTime));

// Totaal geslapen minuten per dag (een dutje over middernacht telt mee op de dag van het begin).
export function sleepPerDay(sleeps, days = 7, now = new Date().toISOString()) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = D.addDays(D.today(), -i);
    const min = sleeps.filter((s) => localDate(s.data.start) === day)
      .reduce((t, s) => t + minutesBetween(s.data.start, s.data.end || now), 0);
    out.push({ day, min });
  }
  return out;
}

// ---------- Slaapgeluiden ----------

export const SOUNDS = [
  ['white', 'Witte ruis', 'Gelijkmatig, zoals een föhn of afzuigkap'],
  ['pink', 'Roze ruis', 'Zachter en warmer, zoals regen'],
  ['brown', 'Bruine ruis', 'Diep en laag, zoals de zee of een vliegtuig'],
  ['shh', 'Ssst', 'Ritmisch sussen, zoals jij doet'],
  ['heart', 'Hartslag', 'Rustige hartslag, zoals in de buik'],
];

function buffer(ctx, type) {
  const rate = ctx.sampleRate;
  if (type === 'heart') {
    // Lub-dub op ongeveer 66 slagen per minuut.
    const len = Math.round(rate * 60 / 66);
    const b = ctx.createBuffer(1, len, rate);
    const d = b.getChannelData(0);
    const thump = (at, amp) => {
      const s0 = Math.round(at * rate);
      for (let i = 0; i < rate * 0.16 && s0 + i < len; i++) {
        const t = i / rate;
        d[s0 + i] += amp * Math.sin(2 * Math.PI * 48 * t) * Math.exp(-t * 28);
      }
    };
    thump(0, 0.9); thump(0.28, 0.6);
    return b;
  }
  const len = rate * 4;
  const b = ctx.createBuffer(1, len, rate);
  const d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (type === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else if (type === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      d[i] = w * 0.5;
    }
  }
  // Begin en eind laten overvloeien, zodat de herhaling niet klikt.
  const fade = Math.round(rate * 0.05);
  for (let i = 0; i < fade; i++) { const f = i / fade; d[i] = d[i] * f + d[len - fade + i] * (1 - f); }
  return b;
}

export const sound = {
  ctx: null, src: null, gain: null, lfo: null, type: '', endsAt: 0, timer: null, volume: 0.6,
  async play(type, minutes, onEnd) {
    this.stop(true);
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Dit apparaat kan geen geluid afspelen in de app.');
    this.ctx = this.ctx || new AC();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer(ctx, type === 'shh' ? 'white' : type);
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 2);
    let node = src;
    if (type === 'shh') {
      // Ruis door een filter, met een golvend volume: "sssh… sssh…".
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 0.7;
      const amp = ctx.createGain(); amp.gain.value = 0.55;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.55;
      const depth = ctx.createGain(); depth.gain.value = 0.45;
      lfo.connect(depth).connect(amp.gain); lfo.start();
      src.connect(bp).connect(amp);
      node = amp; this.lfo = lfo;
    }
    node.connect(gain).connect(ctx.destination);
    src.start();
    Object.assign(this, { src, gain, type });
    this.endsAt = minutes ? Date.now() + minutes * 60000 : 0;
    if (minutes) {
      // Laatste halve minuut langzaam zachter.
      const fadeAt = Math.max(2, minutes * 60 - 30);
      gain.gain.setValueAtTime(this.volume, ctx.currentTime + fadeAt);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + minutes * 60);
      this.timer = setTimeout(() => { this.stop(true); onEnd?.(); }, minutes * 60000);
    }
  },
  setVolume(v) {
    this.volume = v;
    if (this.gain && this.ctx) {
      this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.gain.gain.setValueAtTime(v, this.ctx.currentTime);
      if (this.endsAt) {
        const left = (this.endsAt - Date.now()) / 1000;
        if (left > 30) this.gain.gain.setValueAtTime(v, this.ctx.currentTime + left - 30);
        this.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + Math.max(1, left));
      }
    }
  },
  stop(quiet = false) {
    clearTimeout(this.timer);
    if (this.src && this.ctx) {
      const { src, gain, lfo } = this;
      const t = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + (quiet ? 0.05 : 0.8));
      setTimeout(() => { try { src.stop(); lfo?.stop(); } catch { /* al gestopt */ } }, quiet ? 80 : 900);
    }
    Object.assign(this, { src: null, gain: null, lfo: null, type: '', endsAt: 0 });
  },
};
