// A curated dictionary of bad words, slang, and 18+ keywords across languages (English, Hindi/Hinglish).
const PROFANITIES = [
  // English
  'fuck', 'shit', 'asshole', 'bitch', 'bastard', 'cunt', 'dick', 'pussy', 'wanker', 'motherfucker', 'cocksucker',
  'slut', 'whore', 'bastard', 'bollocks', 'bugger', 'crap', 'piss', 'prick', 'shag', 'twat', 'fag', 'nigger', 'kike',

  // Hindi / Hinglish Profanities & Slurs
  'chutiya', 'madarchod', 'behenchod', 'bhenchod', 'gaand', 'gandu', 'bhosadi', 'bhosadike', 'laund', 'lauda', 'loda',
  'teri maa ki', 'saala', 'kamina', 'harami', 'kameena', 'randi', 'rंडी', 'tatta', 'tatte', 'choot', 'lulla', 'mutth',
  'mutthal', 'kutta', 'kutti', 'gaandmasti', 'bhadwa', 'dalal', 'hijra', 'laundia'
];

const ADULT_KEYWORDS = [
  'porn', 'porno', 'xxx', 'hentai', 'naked', 'nudity', 'nude', 'sexy', 'sex', 'erection', 'masturbate', 'orgasm',
  'vagina', 'penis', 'clitoris', 'intercourse', 'blowjob', 'handjob', 'cunnilingus', 'analsex', 'blow-job'
];

/**
 * Checks message content for profanity, adult language, and image files.
 * @param {string} text - Message text
 * @returns {object} { isViolating: boolean, type: string|null, matchedWord: string|null }
 */
function checkContentSafety(text) {
  if (!text || typeof text !== 'string') {
    return { isViolating: false, type: null, matchedWord: null };
  }

  // 1. Check for image patterns: Data URL, Markdown image, or image file extension link
  // Matches: data:image/..., ![](...), or http://.../file.png | jpg | jpeg | gif | webp | bmp
  const imageRegex = /(data:image\/|!\[.*\]\(.*\)|\.(png|jpg|jpeg|gif|webp|bmp)(\?|$|\s))/i;
  if (imageRegex.test(text)) {
    return { isViolating: true, type: '18+_image', matchedWord: 'image_detection' };
  }

  // Normalize string for checks: lowercase, replace common symbol-leets with normal characters
  const normalized = text.toLowerCase()
    .replace(/[@0]/g, 'a')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[\$5]/g, 's')
    .replace(/[*_+\-~]/g, ''); // strip symbols used to evade filter (e.g. f*ck -> fck)

  // 2. Check for exact profanity matches or matches nested inside word boundaries
  for (const word of PROFANITIES) {
    const regex = new RegExp(`\\b${word}\\b|${word}`, 'i');
    if (regex.test(normalized)) {
      return { isViolating: true, type: 'profanity', matchedWord: word };
    }
  }

  // 3. Check for exact 18+ adult keyword matches
  for (const word of ADULT_KEYWORDS) {
    const regex = new RegExp(`\\b${word}\\b|${word}`, 'i');
    if (regex.test(normalized)) {
      return { isViolating: true, type: '18+_keyword', matchedWord: word };
    }
  }

  return { isViolating: false, type: null, matchedWord: null };
}

module.exports = {
  checkContentSafety
};
