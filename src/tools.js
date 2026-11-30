import { Clapperboard, Search, Type, Video } from 'lucide-react'

export const TOOLS = [
  { id: 'script', name: 'AI Script Generator', short: 'Script Generator', desc: 'Turn product ideas into scroll-stopping video scripts.', icon: Clapperboard, color: 'purple', tag: 'MOST POPULAR', action: 'script' },
  { id: 'copy', name: 'Ad Copy & Headlines', short: 'Ad Copy & Headlines', desc: 'Write compelling copy that turns clicks into customers.', icon: Type, color: 'orange', tag: 'HIGH CONVERTING', action: 'ad copy' },
  { id: 'flow', name: 'Google Flow Prompts', short: 'Google Flow Prompts', desc: 'Create detailed prompts for stunning AI video ads.', icon: Video, color: 'blue', tag: 'VIDEO ADS', action: 'video prompt' },
  { id: 'keywords', name: 'Video Clip Keywords', short: 'Video Clip Keywords', desc: 'Find the perfect footage for every part of your ad.', icon: Search, color: 'pink', tag: 'CREATIVE RESEARCH', action: 'keywords' },
]
export const toolById = (id) => TOOLS.find((t) => t.id === id)

export const FIELDS = {
  script: ['product', 'description', 'audience', 'country', 'language', 'duration', 'style', 'offer'],
  copy: ['product', 'description', 'audience', 'country', 'language', 'length', 'offer'],
  flow: ['product', 'description', 'format', 'style', 'character', 'scene', 'language', 'duration'],
  keywords: ['description'],
}

export const DEFAULTS = {
  script: { product: '', description: '', audience: '', country: '', language: 'English', duration: '30 seconds', style: 'UGC', offer: '' },
  copy: { product: '', description: '', audience: '', country: '', language: 'English', length: 'Medium', offer: '' },
  flow: { product: '', description: '', format: '9:16', style: 'UGC', character: '', scene: '', language: 'English', duration: '30 seconds' },
  keywords: { description: '', language: 'English' },
}

export const EXAMPLES = {
  script: { product: 'Atlas Argan Serum', description: 'Lightweight argan oil serum, absorbs in seconds, no greasy feel, cold-pressed in Agadir', audience: 'Women aged 25–40', country: 'Morocco', language: 'English', duration: '30 seconds', style: 'UGC', offer: '20% off this week' },
  copy: { product: 'Stride Sneakers', description: 'صباط خفيف وكيتنفس، السمطة ديالو مريحة للمشي طول النهار، كيتصبن فالماشينة', audience: 'الشباب اللي كيخدمو فالمدينة', country: 'Morocco', language: 'Moroccan Darija', length: 'Medium', offer: 'التوصيل فابور فالمغرب' },
  flow: { product: 'Kahwa Spiced Coffee', description: 'Coffee roasted in Fes with gentle spices, ready in 2 minutes, kraft pouch with a red label', format: '9:16', style: 'UGC', character: 'A young Moroccan man in his late 20s, short beard, grey hoodie, friendly smile', scene: 'Small apartment kitchen at sunrise, steam rising from a glass cup', language: 'French', duration: '30 seconds' },
  keywords: { description: 'Handmade Berber rugs from the Atlas mountains, natural wool, delivered across Morocco', language: 'English' },
}

export const LANGUAGES = ['English', 'Moroccan Darija', 'French', 'Arabic', 'Swahili']
export const LABELS = { product: 'Product name', description: 'Product description & benefits', audience: 'Target audience', country: 'Target country', language: 'Language', duration: 'Video duration', style: 'Advertising style', offer: 'Price & offers (optional)', length: 'Copy length', format: 'Video format', character: 'Character description', scene: 'Scene description' }
export const PLACEHOLDERS = { product: 'e.g. Nourishing hair oil', description: 'What makes your product special? Describe its benefits...', audience: 'e.g. Women aged 25–40', country: 'e.g. Morocco', offer: 'e.g. 20% off this week', character: 'Describe the person in your video...', scene: 'Describe the setting and atmosphere...' }
export const OPTIONS = {
  language: LANGUAGES,
  duration: ['15 seconds', '30 seconds', '40 seconds', '60 seconds'],
  length: ['Short', 'Medium', 'Long'],
  format: ['9:16', '16:9', '1:1'],
  style: ['UGC', 'Emotional', 'Problem-Solution', 'Direct Selling', 'Storytelling', 'Professional'],
  flowStyle: ['UGC', 'Cinematic', 'Realistic commercial', 'Product demonstration', 'Testimonial'],
}
export const TIPS = {
  script: 'List 2 to 4 concrete benefits in the description, separated by commas: they become the benefit lines of your script.',
  copy: 'Each angle targets a different reason to buy. Run all three as separate ads and keep the one that wins.',
  flow: 'Add a product photo so Flow keeps the exact packaging. Each shot is about 8 seconds, one Flow clip.',
  keywords: 'Paste your finished script here to get footage ideas for each part of it.',
}
export const RTL_LANGS = ['Moroccan Darija', 'Arabic']
