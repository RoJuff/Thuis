// Bekijkt foto's van een kamerplant met Claude (Anthropic) en geeft een verzorgingsrapport terug.
// De API-sleutel staat als geheim in Supabase (ANTHROPIC_API_KEY), nooit in de app zelf.
// Alleen ingelogde gebruikers van het huishouden mogen deze functie gebruiken.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 2_500_000; // base64, ongeveer 1,8 MB per foto

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

const str = (description: string) => ({ type: 'string', description });
const list = (description: string) => ({ type: 'array', items: { type: 'string' }, description });

// Vaste vorm van het antwoord; Claude moet dit "gereedschap" invullen.
const REPORT_TOOL = {
  name: 'plantrapport',
  description: 'Het verzorgingsrapport voor de plant op de foto’s, in het Nederlands.',
  input_schema: {
    type: 'object',
    required: ['is_plant', 'soort', 'gezondheid', 'problemen', 'plek', 'verzorging', 'giftig', 'opnieuw_kijken_dagen'],
    properties: {
      is_plant: { type: 'boolean', description: 'false als er geen plant op de foto staat of de foto onbruikbaar is.' },
      soort: {
        type: 'object',
        required: ['naam', 'latijn', 'zekerheid'],
        properties: {
          naam: str('Gangbare Nederlandse naam, bijv. "Gatenplant".'),
          latijn: str('Wetenschappelijke naam, bijv. "Monstera deliciosa".'),
          zekerheid: { type: 'string', enum: ['hoog', 'middel', 'laag'] },
          alternatieven: list('Andere soorten die het ook kunnen zijn, als de zekerheid niet hoog is.'),
        },
      },
      gezondheid: {
        type: 'object',
        required: ['status', 'samenvatting'],
        properties: {
          status: { type: 'string', enum: ['gezond', 'aandacht', 'probleem'] },
          samenvatting: str('Eén of twee zinnen: hoe gaat het met de plant en wat is het belangrijkste om te doen.'),
        },
      },
      problemen: {
        type: 'array',
        description: 'Zichtbare problemen (gele/bruine bladeren, vlekken, schimmel, plagen, slap, rot, verbranding …). Leeg als er niets te zien is.',
        items: {
          type: 'object',
          required: ['titel', 'wat_te_zien', 'oorzaak', 'soort', 'ernst', 'aanpak'],
          properties: {
            titel: str('Korte naam, bijv. "Gele onderste bladeren".'),
            wat_te_zien: str('Wat je op de foto ziet.'),
            oorzaak: str('Meest waarschijnlijke oorzaak, met eventuele andere mogelijkheden.'),
            soort: { type: 'string', enum: ['water', 'licht', 'voeding', 'schimmel', 'bacterie', 'plaag', 'temperatuur', 'pot/grond', 'normaal', 'anders'] },
            ernst: { type: 'string', enum: ['laag', 'middel', 'hoog'] },
            aanpak: list('Concrete stappen, in volgorde.'),
            besmettelijk: { type: 'boolean', description: 'Kan dit overslaan op andere planten (schimmel, plaag)?' },
          },
        },
      },
      plek: {
        type: 'object',
        required: ['oordeel', 'uitleg'],
        properties: {
          oordeel: { type: 'string', enum: ['goed', 'kan beter', 'niet goed', 'onbekend'] },
          uitleg: str('Waarom, op basis van de foto en wat er over de plek is verteld.'),
          advies: str('Betere plek, als dat nodig is.'),
        },
      },
      verzorging: {
        type: 'object',
        required: ['water_dagen_zomer', 'water_dagen_winter', 'water', 'licht'],
        properties: {
          water_dagen_zomer: { type: 'integer', description: 'Ongeveer om de hoeveel dagen water geven, april t/m september.' },
          water_dagen_winter: { type: 'integer', description: 'Ongeveer om de hoeveel dagen water geven, oktober t/m maart.' },
          water: str('Hoe water geven en hoe je controleert of het nodig is.'),
          licht: str('Ideale hoeveelheid licht.'),
          luchtvochtigheid: str(''),
          temperatuur: str(''),
          voeding: str('Wanneer en hoe vaak voeding geven.'),
          verpotten: str('Wanneer verpotten, en of dat nu nodig lijkt.'),
          extra: list('Andere handige tips.'),
        },
      },
      giftig: {
        type: 'object',
        required: ['niveau', 'uitleg'],
        properties: {
          niveau: { type: 'string', enum: ['niet giftig', 'licht giftig', 'giftig', 'onbekend'] },
          uitleg: str('Voor kinderen en huisdieren: welke delen, wat gebeurt er.'),
        },
      },
      opnieuw_kijken_dagen: { type: 'integer', description: 'Over hoeveel dagen is een nieuwe scan zinvol (bijv. 7 bij een probleem, 60 als alles goed is).' },
    },
  },
};

const SYSTEM = `Je bent een ervaren plantendokter voor kamerplanten in Nederland.
Je krijgt één tot drie foto's van een plant in huis en wat de bewoners over de plek vertellen.
Herken de soort, beoordeel de gezondheid (let op gele of bruine bladeren, vlekken, schimmel, meeldauw, wortelrot, trips, spint, wolluis, schildluis, rouwvliegjes, verbranding, tocht, te veel of te weinig water), beoordeel of de plek past, en geef een praktisch verzorgingsschema.
Wees eerlijk over onzekerheid: als iets op een foto niet goed te zien is, zeg dat en vraag in de aanpak om een close-up.
Gele onderste bladeren zijn soms gewoon natuurlijke veroudering; noem dat dan ook ("normaal").
Houd rekening met het Nederlandse klimaat en het seizoen (de datum staat in het bericht): in de winter is er minder licht en drogen planten door de verwarming uit.
Er wonen mogelijk een baby of huisdieren in huis, dus wees duidelijk over giftigheid.
Schrijf kort, concreet en in gewoon Nederlands. Vul altijd het gereedschap "plantrapport" in.`;

const LIGHT: Record<string, string> = {
  zon: 'veel directe zon',
  licht: 'licht, maar weinig directe zon',
  half: 'halfschaduw',
  donker: 'weinig licht',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'alleen POST' });

  // Controleer of de aanvrager is ingelogd.
  const auth = req.headers.get('Authorization') ?? '';
  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!user.ok) return reply(401, { error: 'niet ingelogd' });

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return reply(500, { error: 'De plantenscan is nog niet ingesteld (ANTHROPIC_API_KEY ontbreekt in Supabase).' });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply(400, { error: 'ongeldig verzoek' }); }

  const images = (Array.isArray(body.images) ? body.images : []).slice(0, MAX_IMAGES)
    .map((s) => String(s))
    .filter((s) => /^data:image\/(jpeg|png|webp);base64,/.test(s) && s.length < MAX_IMAGE_CHARS);
  if (!images.length) return reply(400, { error: 'geen (bruikbare) foto meegestuurd' });

  const s = (k: string) => String(body[k] ?? '').slice(0, 600).trim();
  const context = [
    `Datum: ${new Date().toISOString().slice(0, 10)}.`,
    s('naam') && `De bewoners noemen deze plant: ${s('naam')}.`,
    s('kamer') && `Staat in: ${s('kamer')}.`,
    s('licht') && `Licht op die plek: ${LIGHT[s('licht')] ?? s('licht')}.`,
    s('raam') && `Raam op het: ${s('raam')}.`,
    s('afstand') && `Afstand tot het raam: ${s('afstand')}.`,
    s('water') && `Water geven nu: ${s('water')}.`,
    s('opmerking') && `Wat de bewoners opvalt of willen weten: ${s('opmerking')}`,
    s('vorige') && `Vorige scan: ${s('vorige')}`,
  ].filter(Boolean).join('\n');

  const content = [
    ...images.map((d) => {
      const [, type, data] = d.match(/^data:(image\/\w+);base64,(.*)$/s)!;
      return { type: 'image', source: { type: 'base64', media_type: type, data } };
    }),
    { type: 'text', text: `${context}\n\nMaak het plantrapport.` },
  ];

  // Nieuwere modellen staan niet toe dat je een tool afdwingt (tool_choice "tool"/"any").
  // Daarom vragen we het met tool_choice "auto" en een duidelijke opdracht, en proberen we het zo nodig één keer opnieuw.
  const messages: unknown[] = [{ role: 'user', content: [...content.slice(0, -1), { type: 'text', text: `${context}\n\nMaak het plantrapport en lever het uitsluitend aan via de tool ${REPORT_TOOL.name}.` }] }];
  let report: unknown = null;
  for (let attempt = 0; attempt < 2 && !report; attempt++) {
    let res: Response;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-5-5',
          max_tokens: 8000,
          system: `${SYSTEM}\n\nGeef je antwoord altijd door de tool ${REPORT_TOOL.name} aan te roepen, nooit als losse tekst.`,
          tools: [REPORT_TOOL],
          tool_choice: { type: 'auto' },
          messages,
        }),
      });
    } catch (e) {
      return reply(502, { error: `plantendokter niet bereikbaar: ${e}` });
    }
    const out = await res.json().catch(() => null);
    if (!res.ok) return reply(502, { error: `plantendokter gaf een fout (${res.status}): ${out?.error?.message ?? ''}`.trim() });
    report = out?.content?.find((c: { type: string; name?: string }) => c.type === 'tool_use' && c.name === REPORT_TOOL.name)?.input ?? null;
    if (!report && out?.content?.length) {
      messages.push({ role: 'assistant', content: out.content });
      messages.push({ role: 'user', content: [{ type: 'text', text: `Roep nu de tool ${REPORT_TOOL.name} aan met het volledige rapport.` }] });
    }
  }
  if (!report) return reply(502, { error: 'geen rapport ontvangen, probeer het nog eens' });
  return reply(200, { report });
});
