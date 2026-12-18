export type Lang = 'bn' | 'en';
type Dict = Record<string, string>;

const en: Dict = {
  'ui.title': 'AI or real?',
  'ui.tagline': 'Check if a photo or video was made by AI. Your file stays on your device — nothing is uploaded.',
  'ui.drop': 'Drop an image or video here',
  'ui.or': 'or',
  'ui.pick': 'Choose a file',
  'ui.formats': 'JPG, PNG, WebP, MP4, WebM, MOV · images up to 50 MB, videos up to 300 MB',
  'ui.reading': 'Reading the file…',
  'ui.frames': 'Checking video frames… {done} of {total}',
  'ui.checking': 'Checking the pixels…',
  'ui.downloading': 'Downloading the AI detector ({mb} MB, only the first time)… {pct}%',
  'ui.why': 'Why',
  'ui.chance': 'chance of AI',
  'ui.experimental': 'experimental',
  'ui.experimentalNote': 'The pixel check is experimental: in our test it missed about 1 in 4 realistic AI photos.',
  'ui.warning': 'No tool is 100% sure. Compressed, edited or screenshotted files are harder to judge. Use this as a hint, not proof.',
  'ui.again': 'Check another file',
  'ui.retry': 'Try again',
  'ui.framesTitle': 'Frames checked',
  'ui.sec': '{n}s',
  'ui.privacy': 'Runs fully in your browser. No upload, no tracking.',
  'ui.howTitle': 'How it works',
  'ui.how': 'It reads labels inside the file (Content Credentials, AI tool names, camera details) and runs an open-source AI-image detector on the pixels. For videos it checks {frames} frames.',
  'band.ai': 'Likely AI',
  'band.unsure': 'Unsure',
  'band.real': 'Likely real',
  'reason.model': 'Based on the pixel check',
  'reason.aiLabel': 'The file carries an AI label',
  'reason.cameraSigned': 'Signed by a camera ({issuer})',
  'reason.noModel': 'The pixel check could not run, and the file has no clear label',
  'ev.model': 'Pixel check: {percent}% chance of AI',
  'ev.c2paAi': 'Content Credentials say it was made with AI ({tool})',
  'ev.c2paAiEdit': 'Content Credentials say parts were made with AI ({tool})',
  'ev.c2paCamera': 'Content Credentials: captured by a camera, signed by {issuer}',
  'ev.c2paCameraUntrusted': 'Content Credentials claim a camera capture, signed by {issuer} (signer not verified)',
  'ev.c2paInvalid': 'Content Credentials are present but broken or tampered with',
  'ev.c2paPresent': 'Has Content Credentials from {tool}, with no AI statement',
  'ev.iptcAi': 'The file’s info says it was made by AI',
  'ev.iptcAiEdit': 'The file’s info says parts were edited with AI (e.g. a phone’s AI eraser)',
  'ev.aiSoftware': 'Made with an AI tool: {tool}',
  'ev.sdParams': 'Contains Stable Diffusion generation settings',
  'ev.camera': 'Camera information: {camera} (easy to fake or remove)',
  'ev.noMetadata': 'No file information (common after WhatsApp/Facebook or screenshots)',
  'ev.modelFailed': 'The AI detector could not be loaded (check your internet and try again)',
  'ev.videoMax': 'Highest frame: {percent}% chance of AI ({frames} frames checked)',
  'err.unreadable': 'This file can’t be read by your browser. Try a JPG/PNG photo or an MP4 video (HEIC photos: open in a photo app and save as JPG).',
  'err.tooBig': 'This file is too big. Images up to 50 MB and videos up to 300 MB.',
  'err.unsupported': 'Please choose an image or a video.',
};

const bn: Dict = {
  'ui.title': 'AI না আসল?',
  'ui.tagline': 'ছবি বা ভিডিও AI দিয়ে বানানো কি না যাচাই করুন। ফাইল আপনার ডিভাইসেই থাকে — কোথাও আপলোড হয় না।',
  'ui.drop': 'এখানে ছবি বা ভিডিও ছেড়ে দিন',
  'ui.or': 'অথবা',
  'ui.pick': 'ফাইল বেছে নিন',
  'ui.formats': 'JPG, PNG, WebP, MP4, WebM, MOV · ছবি ৫০ MB পর্যন্ত, ভিডিও ৩০০ MB পর্যন্ত',
  'ui.reading': 'ফাইল পড়া হচ্ছে…',
  'ui.frames': 'ভিডিওর ফ্রেম যাচাই হচ্ছে… {total}টির মধ্যে {done}টি',
  'ui.checking': 'ছবির পিক্সেল যাচাই হচ্ছে…',
  'ui.downloading': 'AI ডিটেক্টর ডাউনলোড হচ্ছে ({mb} MB, শুধু প্রথমবার)… {pct}%',
  'ui.why': 'কেন',
  'ui.chance': 'AI হওয়ার সম্ভাবনা',
  'ui.experimental': 'পরীক্ষামূলক',
  'ui.experimentalNote': 'পিক্সেল যাচাই এখনো পরীক্ষামূলক: আমাদের পরীক্ষায় বাস্তবের মতো দেখতে প্রতি ৪টি AI ছবির ১টি এটি ধরতে পারেনি।',
  'ui.warning': 'কোনো টুলই ১০০% নিশ্চিত নয়। কম্প্রেস করা, এডিট করা বা স্ক্রিনশট নেওয়া ফাইল যাচাই করা কঠিন। এটাকে ইঙ্গিত হিসেবে নিন, প্রমাণ হিসেবে নয়।',
  'ui.again': 'আরেকটি ফাইল যাচাই করুন',
  'ui.retry': 'আবার চেষ্টা করুন',
  'ui.framesTitle': 'যাচাই করা ফ্রেম',
  'ui.sec': '{n} সে.',
  'ui.privacy': 'পুরোটা আপনার ব্রাউজারেই চলে। কোনো আপলোড নেই, কোনো ট্র্যাকিং নেই।',
  'ui.howTitle': 'কীভাবে কাজ করে',
  'ui.how': 'এটি ফাইলের ভেতরের লেবেল পড়ে (Content Credentials, AI টুলের নাম, ক্যামেরার তথ্য) আর পিক্সেলের ওপর একটি ওপেন-সোর্স AI-ছবি ডিটেক্টর চালায়। ভিডিওর ক্ষেত্রে {frames}টি ফ্রেম যাচাই করে।',
  'band.ai': 'সম্ভবত AI',
  'band.unsure': 'নিশ্চিত নয়',
  'band.real': 'সম্ভবত আসল',
  'reason.model': 'পিক্সেল যাচাইয়ের ভিত্তিতে',
  'reason.aiLabel': 'ফাইলে AI-এর লেবেল আছে',
  'reason.cameraSigned': 'ক্যামেরার স্বাক্ষর আছে ({issuer})',
  'reason.noModel': 'পিক্সেল যাচাই চালানো যায়নি, আর ফাইলে স্পষ্ট কোনো লেবেল নেই',
  'ev.model': 'পিক্সেল যাচাই: AI হওয়ার সম্ভাবনা {percent}%',
  'ev.c2paAi': 'Content Credentials অনুযায়ী এটি AI দিয়ে বানানো ({tool})',
  'ev.c2paAiEdit': 'Content Credentials অনুযায়ী এর কিছু অংশ AI দিয়ে বানানো ({tool})',
  'ev.c2paCamera': 'Content Credentials: ক্যামেরায় তোলা, স্বাক্ষর করেছে {issuer}',
  'ev.c2paCameraUntrusted': 'Content Credentials বলছে ক্যামেরায় তোলা, স্বাক্ষর {issuer}-এর (স্বাক্ষরকারী যাচাই করা নয়)',
  'ev.c2paInvalid': 'Content Credentials আছে, কিন্তু ভাঙা বা বদলানো',
  'ev.c2paPresent': '{tool}-এর Content Credentials আছে, AI নিয়ে কোনো তথ্য নেই',
  'ev.iptcAi': 'ফাইলের তথ্যে লেখা আছে এটি AI দিয়ে বানানো',
  'ev.iptcAiEdit': 'ফাইলের তথ্যে লেখা আছে এর কিছু অংশ AI দিয়ে এডিট করা (যেমন ফোনের AI ইরেজার)',
  'ev.aiSoftware': 'AI টুল দিয়ে বানানো: {tool}',
  'ev.sdParams': 'ভেতরে Stable Diffusion-এর সেটিংস আছে',
  'ev.camera': 'ক্যামেরার তথ্য: {camera} (সহজেই বানানো বা মুছে ফেলা যায়)',
  'ev.noMetadata': 'ফাইলে কোনো তথ্য নেই (WhatsApp/Facebook বা স্ক্রিনশটের পরে এমন হওয়া স্বাভাবিক)',
  'ev.modelFailed': 'AI ডিটেক্টর লোড করা যায়নি (ইন্টারনেট দেখে আবার চেষ্টা করুন)',
  'ev.videoMax': 'সবচেয়ে বেশি একটি ফ্রেমে: AI হওয়ার সম্ভাবনা {percent}% ({frames}টি ফ্রেম যাচাই করা হয়েছে)',
  'err.unreadable': 'আপনার ব্রাউজার এই ফাইলটি পড়তে পারছে না। JPG/PNG ছবি বা MP4 ভিডিও দিয়ে চেষ্টা করুন (HEIC ছবি হলে ফটো অ্যাপে খুলে JPG হিসেবে সেভ করুন)।',
  'err.tooBig': 'ফাইলটি অনেক বড়। ছবি ৫০ MB পর্যন্ত, ভিডিও ৩০০ MB পর্যন্ত।',
  'err.unsupported': 'অনুগ্রহ করে একটি ছবি বা ভিডিও বেছে নিন।',
};

export const STRINGS: Record<Lang, Dict> = { bn, en };

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[+d]);

/** Stored choice, else Bangla. */
export function getLang(stored: string | null | undefined): Lang {
  return stored === 'en' ? 'en' : 'bn';
}

let lang: Lang = getLang(typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null);

export function setLang(l: Lang): void {
  lang = l;
  if (typeof localStorage !== 'undefined') localStorage.setItem('lang', l);
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}

export const currentLang = (): Lang => lang;

/** Translate `key`; numbers in params are shown with Bangla digits in Bangla. */
export function t(key: string, params: Record<string, string | number> = {}): string {
  const s = STRINGS[lang][key];
  if (!s) return key;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = params[k];
    if (v === undefined) return '';
    return typeof v === 'number' && lang === 'bn' ? toBnDigits(String(v)) : String(v);
  });
}

/** Format a plain number for the current language. */
export const num = (n: number): string => (lang === 'bn' ? toBnDigits(String(n)) : String(n));
