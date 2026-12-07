// Run: node test.js
const assert = require('assert');
const { toUnicode, toBijoy, fixUnicode } = require('./converter.js');
const n = s => s.replace(/ড়/g, 'ড়').replace(/ঢ়/g, 'ঢ়').replace(/য়/g, 'য়').normalize('NFC');

// Pairs as typed with the Bijoy keyboard.
const known = [
  ['Avwg', 'আমি'], ['evsjv‡`k', 'বাংলাদেশ'], ['†Kv_vq', 'কোথায়'], ['†mŠ›`h©', 'সৌন্দর্য'],
  ['Kg©x', 'কর্মী'], ['KxwZ©', 'কীর্তি'], ['cÖ_g', 'প্রথম'], ['MÖvg', 'গ্রাম'], ['¸iæZ¡', 'গুরুত্ব'],
  ['Kiæb', 'করুন'], ['iƒc', 'রূপ'], ['j²x', 'লক্ষ্মী'], ['K…wl', 'কৃষি'], ['g„Zy¨', 'মৃত্যু'],
  ['gš¿x', 'মন্ত্রী'], ['¯¿x', 'স্ত্রী'], ['¯’vb', 'স্থান'], ['e¯‘', 'বস্তু'], ['Rb¥', 'জন্ম'],
  ['m¤ú`', 'সম্পদ'], ['¯‹zj', 'স্কুল'], ['D¾¡j', 'উজ্জ্বল'], ['aŸwb', 'ধ্বনি'], ['kÎæ', 'শত্রু'],
  ['i¨ve', 'র‍্যাব'], ['Kvh©', 'কার্য'], ['cwÐZ', 'পণ্ডিত'], ['Puv`', 'চাঁদ'], ['2026 mvj|', '২০২৬ সাল।'],
];
let failed = 0;
const check = (label, got, want) => {
  if (n(got) !== n(want)) { failed++; console.log(`FAIL ${label}: got ${got} want ${want}`); }
};
for (const [b, u] of known) check('toUnicode ' + b, toUnicode(b), u);
for (const [b, u] of known) if (u !== 'চাঁদ') check('toBijoy ' + u, toBijoy(u), b);

// Round trip: Unicode -> Bijoy -> Unicode must be lossless.
const words = `অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ ক খ গ ঘ ঙ চ ছ জ ঝ ঞ ট ঠ ড ঢ ণ ত থ দ ধ ন প ফ ব ভ ম য র ল শ ষ স হ ড় ঢ় য় ৎ
 পক্ব অক্টোবর শক্ত রুক্মিণী চক্র ক্লান্ত পরীক্ষা সূক্ষ্ম বাক্স তীক্ষ্ণ লক্ষ্য আকাঙ্ক্ষা অঙ্ক শঙ্খ সঙ্গে সঙ্ঘ বাঙ্ময় উচ্চ ইচ্ছা উচ্ছ্বাস
 লজ্জা কুজ্ঝটিকা জ্ঞান জ্বর অঞ্চল বাঞ্ছা গঞ্জ ঝঞ্ঝা চট্টগ্রাম আড্ডা ঘণ্টা কণ্ঠ কাণ্ড উত্তর উত্থান আত্মা যত্ন ছাত্র তত্ত্ব
 উদ্গম উদ্ঘাটন উদ্দেশ্য বুদ্ধ দ্বিতীয় পদ্ম উদ্ভব উদ্ভ্রান্ত ভদ্র দ্রুত অন্ত পন্থা আনন্দ অন্ধ অন্ন সান্ত্বনা প্যান্ট লন্ঠন লন্ডন
 কেন্দ্র যন্ত্র কিন্তু প্ত প্টেম্বর গল্প স্বপ্ন সমাপ্ত লিপ্সা কব্জি শব্দ ক্ষুব্ধ ব্রত অভ্র সম্ভব সম্ভ্রম সম্মান কম্বল গুম্ফ নিম্ন আম্র
 সম্প্রতি অল্প উল্কা ফাল্গুন উল্টো ফিল্ড গল্ফ উল্লাস বাল্ব গুল্ম নিশ্চয় শিরশ্ছেদ প্রশ্ন শ্মশান বিশ্ব শ্রম শ্রুতি শ্লোক অশ্রু
 শুষ্ক কষ্ট ওষ্ঠ কৃষ্ণ পুষ্প নিষ্ফল গ্রীষ্ম স্কেল স্ক্রু স্খলন স্টেশন স্ট্রিট স্তব স্তুতি স্ত্রী স্থূল স্নান স্পর্শ স্প্রে স্ফীত স্মৃতি স্ব স্লোগান
 অপরাহ্ণ চিহ্ন ব্রহ্ম আহ্বান আহ্লাদ হ্রাস হৃদয় হুকুম শুভ গুণ রুমাল রূপালি ভ্রূণ ফ্রিজ ফুল কূল গ্লাস প্লাবন ব্লক ফ্ল্যাট
 অগ্নি দুগ্ধ বাগ্দান যুগ্ম খড়্গ ট্রেন ড্রাম থ্রি ধ্রুব ম্লান ন্যায় র‍্যালি সূর্য ধর্ম অর্থ ভর্ৎসনা মর্ত্যে বর্ষার্ত নৈঃশব্দ্য হঠাৎ দুঃখ
 হ্যাঁ কৌতূহল সৈকত চৌধুরী ওই এক্স ঊর্ধ্ব পার্শ্ব দৌর্বল্য ১২৩৪৫৬৭৮৯০ ৳৫০।`.split(/\s+/);
for (const w of words) check(`roundtrip ${w} [${toBijoy(w)}]`, toUnicode(toBijoy(w)), w);

check('English kept (Bijoy->Unicode URL)', toUnicode('†`Lyb www.example.com'), 'দেখুন www.example.com');
check('English kept (Unicode->Bijoy)', toBijoy('আমি HSC 2026 দেব'), 'Avwg HSC 2026 †`e');
check('fix pre-kar', fixUnicode('িক  োদ'), 'কি দো');
check('fix split o', fixUnicode('কো ।'), 'কো।');

console.log(failed ? `${failed} failed` : `all passed (${known.length} known pairs, ${words.length} round trips)`);
process.exitCode = failed ? 1 : 0;
