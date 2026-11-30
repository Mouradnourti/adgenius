// Offline template engine: writes ads from the user's own inputs with no API key and no cost.
// It never invents facts: claims come only from the description and offer the user typed.
// Output uses the same light format as Claude's: "## Heading" lines, paragraphs and "- " lists.
import { detectCategory } from './categories.js'

export const TEMPLATE_LANGUAGES = ['English', 'French', 'Moroccan Darija']

function rng(seed) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}
const pick = (arr, r) => arr[Math.floor(r() * arr.length)]
const clean = (s) => String(s || '').trim()
const lower1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s)
const upper1 = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/** Benefit phrases taken from the description ("light, absorbs fast and smells of argan" -> 3 phrases). */
export function benefits(description, max = 4) {
  return clean(description)
    .split(/[\n.;•!?؟]+|[,،]\s*|\s+(?:and|et|و)\s+/i)
    .map((s) => s.replace(/^[-–*\s]+/, '').trim())
    .filter((s) => s.length >= 3 && s.length <= 90)
    .slice(0, max)
}

function seconds(duration) {
  return parseInt(duration, 10) || 30
}

// ---------------------------------------------------------------- language packs

const L = {
  English: {
    hooks: {
      UGC: ['Okay, I need to talk about {product}.', 'I didn\'t expect {product} to change my routine, but here we are.', 'POV: you finally found something for {problem}.'],
      Emotional: ['You deserve better than {problem}.', 'Remember the last time you felt really good about your {noun}?', 'This one is for everyone tired of {problem}.'],
      'Problem-Solution': ['Tired of {problem}? Watch this.', 'If {problem} sounds familiar, stop scrolling.', 'Here\'s the fix for {problem}.'],
      'Direct Selling': ['Meet {product}.', '{product}: here\'s why people are switching.', 'Stop scrolling: {product} is here.'],
      Storytelling: ['A few weeks ago I was dealing with {problem}.', 'Let me tell you how {product} ended up in my bag.', 'This started with a simple problem: {problem}.'],
      Professional: ['Introducing {product}.', 'A smarter answer to {problem}: {product}.', '{product}, designed for {audience}.'],
    },
    problem: ['We\'ve all been there: {problem}. You try everything and nothing really sticks.', 'Most people just live with {problem}. It doesn\'t have to be that way.'],
    solution: ['That\'s where {product} comes in.', 'So I tried {product}.', 'Enter {product}.'],
    benefitLead: ['What I love: {list}.', 'The best part: {list}.', 'Here\'s why it works: {list}.'],
    and: 'and',
    offer: (o) => `And right now: ${o}.`,
    cta: ['Tap the link and try {product} today.', 'Order {product} now. Your future self will thank you.', 'Click below and get yours.', 'Try it for yourself: link below.'],
    sections: { hook: 'Hook', problem: 'Problem', solution: 'Solution', benefits: 'Benefits', offer: 'Offer', cta: 'Call to action', script: 'Full voice-over', notes: 'Delivery notes' },
    notes: (style, sec, words) => [`Style: ${style}. Speak naturally, as if talking to one person.`, `About ${words} words for ${sec} seconds of voice-over.`, 'Show the product in the first 3 seconds.'],
    audienceDefault: 'people like you',
    copy: {
      angles: ['Pain point', 'Transformation', 'Offer & urgency'],
      primary: {
        0: ['Still dealing with {problem}? {product} was made for {audience}.', 'Let\'s be honest: {problem} is exhausting. {product} makes it simpler.'],
        1: ['Imagine your {noun}, upgraded. That\'s {product}: {b1}.', 'Small change, big difference. {product}: {b1}.'],
        2: ['{product} is ready when you are.', 'Don\'t wait for "someday". {product} is here.'],
      },
      headline: { 0: ['Say goodbye to {problem}', 'The fix you\'ve been looking for'], 1: ['Your {noun}, upgraded', 'Feel the difference'], 2: ['Get {product} today', 'Your sign to try {product}'] },
      description: { 0: ['Made for {audience}.', 'Simple. Effective. Yours.'], 1: ['{B1}.', 'Designed around your routine.'], 2: ['{offerShort}', 'Order in a few taps.'] },
      cta: ['Shop now', 'Learn more', 'Order now'],
      labels: { primary: 'Primary text', headline: 'Headline', description: 'Description', cta: 'Call to action', angle: 'Angle' },
      more: 'What you get:',
    },
    note: (lang) => `Note: the offline engine writes in English, French or Moroccan Darija. This draft is in English; add a Claude API key to write it in ${lang}.`,
  },
  French: {
    hooks: {
      UGC: ['Ok, il faut que je vous parle de {product}.', 'Je ne pensais pas que {product} changerait ma routine.', 'POV : vous avez enfin trouvé la solution à {problem}.'],
      Emotional: ['Vous méritez mieux que {problem}.', 'À quand remonte la dernière fois où vous étiez fier de votre {noun} ?', 'Pour tous ceux qui en ont assez de vivre avec {problem}.'],
      'Problem-Solution': ['Marre de vivre avec {problem} ? Regardez ça.', 'Si {problem} vous parle, arrêtez de scroller.', 'Voici la solution à {problem}.'],
      'Direct Selling': ['Voici {product}.', '{product} : voici pourquoi tout le monde l\'adopte.', 'Stop : {product} est arrivé.'],
      Storytelling: ['Il y a quelques semaines, je vivais avec {problem}.', 'Laissez-moi vous raconter comment {product} est entré dans ma vie.', 'Tout a commencé par un problème simple : {problem}.'],
      Professional: ['Découvrez {product}.', 'Une réponse plus intelligente à {problem} : {product}.', '{product}, pensé pour {audience}.'],
    },
    problem: ['On connaît tous ça : {problem}. On essaie tout, rien ne marche vraiment.', 'Beaucoup vivent avec {problem}. Ce n\'est pas une fatalité.'],
    solution: ['C\'est là qu\'intervient {product}.', 'Alors j\'ai essayé {product}.', 'Voici {product}.'],
    benefitLead: ['Ce que j\'adore : {list}.', 'Le meilleur : {list}.', 'Pourquoi ça marche : {list}.'],
    and: 'et',
    offer: (o) => `Et en ce moment : ${o}.`,
    cta: ['Cliquez sur le lien et essayez {product} dès aujourd\'hui.', 'Commandez {product} maintenant.', 'Cliquez ci-dessous pour en profiter.', 'Essayez par vous-même : lien ci-dessous.'],
    sections: { hook: 'Accroche', problem: 'Problème', solution: 'Solution', benefits: 'Bénéfices', offer: 'Offre', cta: 'Appel à l\'action', script: 'Voix off complète', notes: 'Conseils de tournage' },
    notes: (style, sec, words) => [`Style : ${style}. Parlez naturellement, comme à une seule personne.`, `Environ ${words} mots pour ${sec} secondes de voix off.`, 'Montrez le produit dans les 3 premières secondes.'],
    audienceDefault: 'vous',
    copy: {
      angles: ['Point de douleur', 'Transformation', 'Offre et urgence'],
      primary: {
        0: ['Toujours confronté à {problem} ? {product} a été pensé pour {audience}.', 'Soyons honnêtes : {problem}, c\'est épuisant. {product} simplifie tout.'],
        1: ['Imaginez votre {noun}, en mieux. C\'est {product} : {b1}.', 'Petit changement, grande différence. {product} : {b1}.'],
        2: ['{product} n\'attend que vous.', 'N\'attendez pas « un jour ». {product} est là.'],
      },
      headline: { 0: ['Dites adieu à {problem}', 'La solution que vous cherchiez'], 1: ['Votre {noun}, en mieux', 'Sentez la différence'], 2: ['{product}, dès aujourd\'hui', 'Le signe qu\'il vous faut'] },
      description: { 0: ['Pensé pour {audience}.', 'Simple. Efficace.'], 1: ['{B1}.', 'Conçu pour votre quotidien.'], 2: ['{offerShort}', 'Commandez en quelques clics.'] },
      cta: ['Acheter', 'En savoir plus', 'Commander'],
      labels: { primary: 'Texte principal', headline: 'Titre', description: 'Description', cta: 'Appel à l\'action', angle: 'Angle' },
      more: 'Ce que vous obtenez :',
    },
  },
  'Moroccan Darija': {
    hooks: {
      UGC: ['واخا، خاصني نهضر معاكم على {product}.', 'ما كنتش متيقة بلي {product} غادي يبدل ليا الروتين ديالي.', 'إلا كنتي عييتي من {problem}، شوف هادي.'],
      Emotional: ['نتا كتستاهل أحسن من {problem}.', 'فوقاش آخر مرة حسيتي براسك مرتاح مع {noun} ديالك؟', 'هادي لكل واحد عيا من {problem}.'],
      'Problem-Solution': ['عييتي من {problem}؟ شوف هادي.', 'إلا {problem} كتعرفها مزيان، حبس شوية.', 'ها الحل ديال {problem}.'],
      'Direct Selling': ['تعرف على {product}.', '{product}: علاش الناس كاملين ولاو كيخدمو بيه.', 'حبس السكرول: {product} وصل.'],
      Storytelling: ['شي سيمانات هادي كنت عايش مع {problem}.', 'غادي نحكي ليكم كيفاش {product} دخل لحياتي.', 'كلشي بدا بمشكل بسيط: {problem}.'],
      Professional: ['نقدمو ليكم {product}.', 'حل ذكي لـ {problem}: {product}.', '{product}، مصاوب لـ {audience}.'],
    },
    problem: ['كلنا دازت علينا: {problem}. كتجرب كلشي وما كاين والو.', 'بزاف ديال الناس عايشين مع {problem}. ولكن ماشي ضروري.'],
    solution: ['هنا فين كيجي {product}.', 'داكشي علاش جربت {product}.', 'ها هو {product}.'],
    benefitLead: ['اللي عجبني: {list}.', 'أحسن حاجة: {list}.', 'علاش كيخدم: {list}.'],
    and: 'و',
    offer: (o) => `ودابا كاين: ${o}.`,
    cta: ['كليكي على اللينك وجرب {product} اليوم.', 'كوموندي {product} دابا.', 'كليكي لتحت وخود ديالك.', 'جربو براسك: اللينك لتحت.'],
    sections: { hook: 'البداية (Hook)', problem: 'المشكل', solution: 'الحل', benefits: 'المميزات', offer: 'العرض', cta: 'الدعوة للشراء', script: 'النص الكامل ديال الفواكس', notes: 'نصائح للتصوير' },
    notes: (style, sec, words) => [`الستيل: ${style}. هضر بطبيعتك بحال إلا كتهضر مع صاحبك.`, `تقريبا ${words} كلمة ل ${sec} ثانية.`, 'بين البرودوي ف 3 ثواني الأولى.'],
    audienceDefault: 'الناس بحالك',
    copy: {
      angles: ['المشكل', 'التحول', 'العرض والاستعجال'],
      primary: {
        0: ['مازال كتعاني مع {problem}؟ {product} مصاوب لـ {audience}.', 'بصراحة، {problem} كتعيي. {product} كيسهل عليك كلشي.'],
        1: ['تخيل {noun} ديالك حسن من دابا. هادا هو {product}: {b1}.', 'تبديل صغير وفرق كبير. {product}: {b1}.'],
        2: ['{product} كيتسناك.', 'ما تبقاش تقول "من بعد". {product} راه هنا.'],
      },
      headline: { 0: ['بسلامة لـ {problem}', 'الحل اللي كنتي كتقلب عليه'], 1: ['{noun} ديالك حسن', 'حس بالفرق'], 2: ['خود {product} اليوم', 'هادي هي الإشارة باش تجرب {product}'] },
      description: { 0: ['مصاوب لـ {audience}.', 'ساهل وكيخدم.'], 1: ['{b1}.', 'مصاوب للروتين ديالك.'], 2: ['{offerShort}', 'كوموندي ف جوج دقايق.'] },
      cta: ['شري دابا', 'عرف كثر', 'كوموندي دابا'],
      labels: { primary: 'النص الرئيسي', headline: 'العنوان', description: 'الوصف', cta: 'الدعوة للشراء', angle: 'الزاوية' },
      more: 'شنو غادي تلقى:',
    },
  },
}

function packFor(language) {
  if (!language || L[language]) return { lang: language || 'English', pack: L[language || 'English'], note: '' }
  return { lang: 'English', pack: L.English, note: L.English.note(language) }
}

function fill(text, vars) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''))
}

function baseVars(inputs, lang) {
  const product = clean(inputs.product) || { English: 'this product', French: 'ce produit', 'Moroccan Darija': 'هاد البرودوي' }[lang]
  const cat = detectCategory(`${inputs.product} ${inputs.description}`)
  const bs = benefits(inputs.description)
  const audience = clean(inputs.audience) || L[lang].audienceDefault
  return { product, audience, problem: cat.problem[lang], noun: cat.noun[lang], cat, bs, b1: lower1(bs[0] || cat.noun[lang]), B1: upper1(bs[0] || ''), offer: clean(inputs.offer) }
}

// ---------------------------------------------------------------- tools

/** The beats of a voice-over script: [key, heading, text], in order. */
function scriptBeats(inputs, seed) {
  const { lang, pack, note } = packFor(inputs.language)
  const r = rng(seed)
  const v = baseVars(inputs, lang)
  const sec = seconds(inputs.duration)
  const style = pack.hooks[inputs.style] ? inputs.style : 'UGC'
  const S = pack.sections
  const nb = sec <= 15 ? 1 : sec <= 30 ? 2 : sec <= 40 ? 3 : 4
  const chosen = v.bs.slice(0, nb).map(lower1)
  const list = chosen.length > 1 ? `${chosen.slice(0, -1).join(', ')} ${pack.and} ${chosen.at(-1)}` : chosen[0]

  const beats = [['hook', S.hook, fill(pick(pack.hooks[style], r), v)]]
  if (sec > 15) beats.push(['problem', S.problem, fill(pick(pack.problem, r), v)])
  beats.push(['solution', S.solution, fill(pick(pack.solution, r), v)])
  if (chosen.length) beats.push(['benefits', S.benefits, fill(pick(pack.benefitLead, r), { list })])
  if (v.offer) beats.push(['offer', S.offer, pack.offer(v.offer)])
  beats.push(['cta', S.cta, fill(pick(pack.cta, r), v)])
  return { pack, note, beats, sec, style, v }
}

function script(inputs, seed) {
  const { pack, note, beats: keyed, sec, style } = scriptBeats(inputs, seed)
  const S = pack.sections
  const beats = keyed.map(([, h, t]) => [h, t])

  // Spread the beats over the duration, roughly by length.
  const total = beats.reduce((n, [, t]) => n + t.length, 0)
  let t0 = 0
  const timed = beats.map(([h, t], i) => {
    const t1 = i === beats.length - 1 ? sec : Math.max(t0 + 2, Math.round(t0 + (t.length / total) * sec))
    const out = `## ${h} (${t0}–${t1} s)\n${t}`
    t0 = t1
    return out
  })
  const full = beats.map(([, t]) => t).join(' ')
  const words = Math.round(sec * 2.4)
  return [note, ...timed, `## ${S.script}\n${full}`, `## ${S.notes}\n${pack.notes(style, sec, words).map((n) => `- ${n}`).join('\n')}`]
    .filter(Boolean).join('\n\n')
}

function copy(inputs, seed) {
  const { lang, pack, note } = packFor(inputs.language)
  const r = rng(seed)
  const v = baseVars(inputs, lang)
  const C = pack.copy
  const offerShort = v.offer || C.description[0][1]
  const blocks = C.angles.map((angle, i) => {
    const vars = { ...v, offerShort, b1: lower1(v.bs[i % Math.max(1, v.bs.length)] || v.b1), B1: upper1(v.bs[i % Math.max(1, v.bs.length)] || v.noun) }
    let primary = fill(pick(C.primary[i], r), vars)
    if (inputs.length !== 'Short' && v.bs.length) {
      primary += `\n\n${C.more}\n${v.bs.map((b) => `- ${upper1(b)}`).join('\n')}`
    }
    if (i === 2 && v.offer) primary += `\n\n${pack.offer(v.offer)}`
    if (inputs.length === 'Long') primary += `\n\n${fill(pick(pack.cta, r), vars)}`
    return [
      `## ${C.labels.angle} ${i + 1}: ${angle}`,
      `**${C.labels.primary}:**\n${primary}`,
      `**${C.labels.headline}:** ${fill(pick(C.headline[i], r), vars)}`,
      `**${C.labels.description}:** ${fill(pick(C.description[i], r), vars)}`,
      `**${C.labels.cta}:** ${C.cta[i]}`,
    ].join('\n\n')
  })
  return [note, ...blocks].filter(Boolean).join('\n\n')
}

const FLOW_CLIP = 8 // Google Flow / Veo clips are about 8 seconds long

function flow(inputs, seed, { hasImage = false } = {}) {
  const r = rng(seed)
  const voiceLang = TEMPLATE_LANGUAGES.includes(inputs.language) ? inputs.language : 'English'
  const v = baseVars(inputs, voiceLang)
  const sec = seconds(inputs.duration)
  const shots = Math.max(2, Math.ceil(sec / FLOW_CLIP))
  const style = clean(inputs.style) || 'UGC'
  const realistic = /UGC|Testimonial|Realistic/i.test(style)
  const character = clean(inputs.character) || (realistic ? 'A relatable person in their late 20s, natural make-up, casual everyday clothes, warm and genuine expression' : 'A confident presenter, polished but approachable look')
  const scene = clean(inputs.scene) || v.cat.scenes[0]
  const camera = realistic
    ? ['handheld selfie-style framing, slight natural shake', 'close-up, phone held at arm\'s length', 'over-the-shoulder, handheld', 'medium shot, phone propped on a shelf']
    : ['slow dolly-in', 'smooth gimbal orbit around the product', 'macro close-up with shallow depth of field', 'wide establishing shot, slow push-in']
  const light = realistic ? 'soft natural daylight from a window, no studio look' : 'soft key light with gentle rim light, clean commercial grade'
  // The voice-over beats (hook, problem, solution, benefits, offer, call to action) are spread over the shots,
  // and each shot's action matches what is being said.
  const { beats } = scriptBeats({ ...inputs, language: voiceLang }, seed)
  const groups = Array.from({ length: shots }, () => [])
  beats.forEach((b, i) => groups[Math.min(shots - 1, Math.floor((i * shots) / beats.length))].push(b))
  const ACTION = {
    hook: 'Hook: the character looks into the camera and starts talking; the product is visible in hand.',
    problem: `Problem moment: ${v.cat.problem.English}, shown through a small, honest reaction.`,
    solution: 'The character picks up the product and shows it to the camera, label facing forward.',
    benefits: `Using the product naturally${v.bs[0] ? `, showing that it is ${lower1(v.bs[0])}` : ''}.`,
    offer: 'The character smiles and holds the product closer to the camera.',
    cta: 'Call to action: the character holds the product next to their face, smiles and points toward the camera.',
  }
  const sceneList = [scene, ...v.cat.scenes.filter((s) => s !== scene)]

  const shotText = groups.map((group, i) => {
    const what = group.length ? ACTION[group[0][0]] : 'Product hero shot: the product on a clean surface, slow push-in.'
    const vo = group.map(([, , t]) => t).join(' ')
    return [
      `### Shot ${i + 1} (${i * FLOW_CLIP}–${Math.min(sec, (i + 1) * FLOW_CLIP)} s)`,
      `- Setting: ${sceneList[i % sceneList.length]}`,
      `- Camera: ${camera[i % camera.length]}`,
      `- Action: ${what}`,
      vo ? `- Voice-over (${voiceLang}): "${vo}"` : '',
    ].filter(Boolean).join('\n')
  }).join('\n\n')

  return [
    `## Format\n${inputs.format || '9:16'} ${{ '16:9': 'horizontal', '1:1': 'square' }[inputs.format] || 'vertical'} video, ${sec} seconds, ${shots} clips of about ${FLOW_CLIP} seconds. Style: ${style}${realistic ? ', realistic user-generated content filmed on a phone' : ', polished commercial'}.`,
    `## Character\n${character}. Keep the same face, hair, outfit and voice in every shot.`,
    `## Environment\n${upper1(scene)}. Lighting: ${light}.`,
    `## Product\n${v.product}${clean(inputs.description) ? `: ${clean(inputs.description)}` : ''}. ${hasImage ? 'Match the product exactly as shown in the reference image: same shape, packaging, colours and label. Do not redesign or change the packaging.' : 'Keep the product\'s shape, colours and label identical in every shot.'}`,
    `## Shot list\n${shotText}`,
    `## Transitions\nQuick natural cuts between shots, as if filmed on one phone. ${realistic ? 'No fancy transitions.' : 'Smooth match cuts on movement.'}`,
    `## Rules\n- No captions, subtitles or on-screen text.\n- No logos other than the product's own label.\n- Do not show results or claims that are not in the product description.\n- Natural hand movements; the product label faces the camera when held.`,
  ].join('\n\n')
}

function keywords(inputs) {
  const text = `${inputs.product || ''} ${inputs.description || ''}`
  const cat = detectCategory(text)
  const own = benefits(inputs.description, 6)
  const words = (clean(inputs.product) || benefits(inputs.description, 1)[0] || '').replace(/[^\p{L}\p{N}\s-]/gu, '').split(/\s+/).slice(0, 4).join(' ')
  const list = (xs) => xs.map((x) => `- ${x}`).join('\n')
  return [
    `## English search terms\n${list([...(words ? [`${words} close up`, `${words} in use`] : []), ...cat.keywords.English])}`,
    `## Arabic search terms\n${list(cat.keywords.Arabic)}`,
    `## Moroccan Darija search terms\n${list(cat.keywords['Moroccan Darija'])}`,
    `## Specific scenes\n${list(cat.scenes)}`,
    `## Emotional visuals\n${list(['genuine smile of relief', 'friends laughing together', 'slow exhale, shoulders relaxing', 'confident walk toward the camera'])}`,
    `## Problem visuals\n${list([cat.problem.English, `person frustrated by ${cat.problem.English}`, 'sigh in front of a mirror or screen', 'trying something that does not work'])}`,
    own.length ? `## Visuals for your benefits\n${list(own.map((b) => `${lower1(b)}, shown on screen`))}` : '',
  ].filter(Boolean).join('\n\n')
}

const TOOLS = { script, copy, flow, keywords }

export function generate(tool, inputs, { seed = Date.now(), hasImage = false } = {}) {
  if (!TOOLS[tool]) throw new Error(`Unknown tool ${tool}`)
  return TOOLS[tool](inputs, seed, { hasImage })
}
