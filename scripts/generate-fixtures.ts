/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(import.meta.dirname, '../examples/voices');
fs.mkdirSync(OUT_DIR, { recursive: true });

interface SampleFixture {
  text: string;
  channel: string;
  daysAgo: number;
}

// 1. Kaapi Katte — Bengaluru filter-coffee chain (playful Kanglish, short lines, 1 emoji, decoction puns, 'maga' sparingly)
const kaapiIgTopics = [
  'Monday morning traffic on DVG Road? One strong tumbler of brass-filter decoction fixes it. Banni maga, first pour is hot ☕',
  'Rain outside, piping hot degree kaapi inside. Namma Basavanagudi counter smells like roasted Chikmagalur peaberry right now ☕',
  'No syrup, no foam art, no nonsense. Just 80-20 coffee-chicory decoction and full-cream froth. Pure sakkath start ☕',
  'Your 4 PM slump called. We answered with double-strength decoction and hot maddur vada. Drop by before the batch finishes ☕',
  'Why pay ₹420 for watery espresso when ₹35 gets you real brass-dabara foam? Ask your heart, maga ☕',
  'Friday evening on Gandhi Bazaar. Steaming tumblers, old Kannada radio, and zero meeting invites. Come sit for ten minutes ☕',
  'New Chikmagalur estate roast just landed at Indiranagar counter. Rich cocoa finish, zero bitterness. Taste it fresh ☕',
  'That sound when coffee pours from a foot high between tumbler and davara? Pure Bengaluru music. Ready from 6:30 AM ☕',
  'Skipped breakfast again? Pair namma strong filter kaapi with warm khara bath for ₹75. Your stomach will thank you ☕',
  'Sunday walk at Lalbagh ends at one place only. Hot kaapi, crisp benne biscuit, and unhurried gossip ☕',
  'Overheard at the Jayanagar counter: "One sip and my code compiled." We take zero credit for the bugs, full credit for the decoction ☕',
  'Cold brew is fine for tourists. Real Bengalureans drink hot filter kaapi even at 34 degrees. Respect the davara ☕',
  'Fresh batch of chicory-roasted powder packed at 7 AM. Take home a 250g tin for ₹185 and smell like Basavanagudi all week ☕',
  'Mid-week check-in: have you had real coffee today or that sad office vending machine water? Fix it at 4 PM ☕',
  'Malleshwaram folks, your evening decoction is brewing. Bring a friend, split a plate of hot bajji, stay till sunset ☕',
];

const kaapiWaTopics = [
  'Namma morning pour is live at all 4 Bengaluru counters from 6:30 AM. Pre-order your 500g house roast pack on WhatsApp for ₹340 ☕',
  'Weekend special at Basavanagudi and Jayanagar: hot rava idli + strong filter kaapi combo at ₹85 till 11 AM. Walk right in ☕',
  'Fresh peaberry batch roasted this morning. Zero bitterness, thick decoction. Reply PACK to reserve your 250g tin at ₹185 ☕',
  'Rainy evening alert, Bengaluru. Hot mirchi bajji and brass-tumbler kaapi are ready at the counter till 8:30 PM ☕',
  'Gifting season? Send namma Brass Davara + 250g Roast box for ₹650. Packed in cotton cloth, zero plastic ☕',
  'Office team craving real kaapi? Our 2-litre insulated flask serves 16 cups hot for ₹480. Order 2 hours ahead ☕',
];

const kaapiSamples: SampleFixture[] = [];
for (let i = 0; i < 60; i++) {
  const isIg = i % 3 !== 2;
  const base = isIg
    ? kaapiIgTopics[i % kaapiIgTopics.length]
    : kaapiWaTopics[i % kaapiWaTopics.length];
  const suffixes = [
    '',
    ' Counter open till 9 PM.',
    ' First sip hits right.',
    ' See you at the brass counter.',
  ];
  const text = i < 21 ? base : `${base}${suffixes[i % suffixes.length]}`;
  kaapiSamples.push({
    text,
    channel: isIg ? 'Instagram caption' : 'WhatsApp broadcast',
    daysAgo: 90 - i,
  });
}

// 2. Vruksha Solar — B2B rooftop solar installer (crisp Indian English, LinkedIn & sales emails, numbers first, zero hype)
const vrukshaLiTopics = [
  'A 120 kW rooftop plant in Peenya Industrial Area cut our client’s monthly BESCOM bill by ₹1.42 lakh in its first quarter. Payback stands at 3.4 years at current commercial tariffs.',
  '78% of commercial roof failures we inspect trace back to poor walkway design, not panel defects. Every Vruksha array includes dedicated aluminium maintenance walkways and lifelines.',
  '4.2 kWh per kWp per day. That was the audited generation across 19 Bengaluru factory roofs last month despite six overcast afternoons.',
  'Net metering approval in Karnataka took 26 working days on our latest 85 kW warehousing project in Nelamangala. Clean single-line diagrams save three weeks of follow-up.',
  'Zero downtime during installation. We scheduled the LT panel tie-in for Sunday 06:00 to 10:30 so the precision machining shift lost zero production hours.',
  'Degradation matters more than brochure efficiency. Our 550 Wp mono-PERC modules carry a 25-year linear output guarantee above 84.8% at year 25.',
  'Industrial tariff crossed ₹9.10 per unit for HT consumers this quarter. Self-generated rooftop power lands at ₹3.40 per unit levelised over 15 years.',
  'A 250 kW plant in Hosur offset 312 tonnes of CO2 in 12 months while cutting peak daytime diesel generator runtime by 61%.',
  'Before quoting, our engineers run a 3D shadow study for winter solstice at 09:00 and 15:30. Skipping shadow modelling costs factories 11% to 18% annual yield.',
  'Cleaning schedule audit: fortnightly demineralised water washes lifted output by 6.4% across dusty foundry roofs in Bommasandra.',
];

const vrukshaEmailTopics = [
  'Subject: 100 kW rooftop yield estimate for your Jigani plant\n\nHi Rajesh,\n\nBased on your last 6 electricity bills (average 28,400 units/month), a 100 kW rooftop system will generate 1,46,000 units a year and reduce your annual power spend by ₹12.8 lakh.\n\nEstimated project cost is ₹44.5 lakh with a 3.5-year payback. Attached is the roof layout and 15-year cash-flow sheet.\n\nShall we review the structural load notes on Thursday at 11:00?\n\nRegards,\nKarthik Rao, Vruksha Solar',
  'Subject: BESCOM net-metering timeline and site inspection\n\nHi Meera,\n\nWe completed the electrical room audit at your Whitefield facility. Your existing 500 kVA transformer has ample headroom for a 180 kW tie-in without an upgrade.\n\nFrom PO to commissioning, the full schedule is 42 days including CEIG inspection. Happy to walk your finance team through the accelerated depreciation schedule.\n\nRegards,\nVruksha Solar Engineering',
  'Subject: Quarterly generation report — Q3 audit\n\nHi Vikram,\n\nYour 150 kW plant generated 55,820 units in Q3, beating our P90 projection by 4.1%. Inverter availability stood at 99.7%.\n\nNext preventive wash and thermography check is scheduled for 14 October at 07:30.\n\nRegards,\nVruksha Solar O&M',
];

const vrukshaSamples: SampleFixture[] = [];
for (let i = 0; i < 60; i++) {
  const isLi = i % 2 === 0;
  const base = isLi
    ? vrukshaLiTopics[i % vrukshaLiTopics.length]
    : vrukshaEmailTopics[i % vrukshaEmailTopics.length];
  const tag = isLi && i >= 20 ? ` Site batch #${10 + i}.` : '';
  vrukshaSamples.push({
    text: `${base}${tag}`,
    channel: isLi ? 'LinkedIn post' : 'Sales email',
    daysAgo: 88 - i,
  });
}

// 3. Ranga Silks — Heritage saree house, Mysuru (warm, unhurried, sensory detail, Kannada phrases, no slang)
const rangaIgTopics = [
  'The quiet click of the throw-shuttle in our Mysuru loom room begins at dawn. Forty-two hours of pure mulberry warp and tested gold zari settle into a single deep-peacock drape. Namma parampara, woven unhurried.',
  'Hold a handloom Mysuru crepe against morning light and you see why no powerloom can copy its fall. Soft as monsoon mist, dyed in temple kumkum and turmeric leaf.',
  'For seventy-two years, the weavers of Agrahara have counted every floral butta by memory. This sandalwood-and-maroon six-yard weave arrives wrapped in unbleached khadi.',
  'Sogasu is never loud. Notice the fine rudraksha border along the pallu — subtle enough for a morning muhurtha, luminous under evening brass lamps.',
  'Before the loom is dressed, raw silk skeins rest in Cauvery-soft water and natural gum-wash. That patience is what stays cool against the skin through a long Mysuru afternoon.',
  'A grandmother’s Kanchipuram folded in jasmine paper, a daughter’s first Mysuru silk for Gowri Habba. Some heirlooms carry the warmth of three generations.',
  'Deep indigo, burnt tamarind, and antique kasavu gold. Three palettes from our autumn loom ledger, each limited to four drapes.',
  'When silk is pure, it whispers as you walk. Visit our Sayyaji Rao Road showroom this week to feel the new Karthika loom releases in person.',
];

const rangaEmailTopics = [
  'Namaskara,\n\nAs Dasara lamps begin to line Sayyaji Rao Road, our weavers have taken twelve new pure-zari Mysuru silks off the loom. Each drape carries the traditional ganda-berunda or mango-paisley border and comes with a Silk Mark certificate.\n\nOur showroom is open from 10:00 AM to 8:00 PM through the festival fortnight, and private video viewings are available for families overseas.\n\nWith warmth,\nRanga Silks, Mysuru',
  'Namaskara,\n\nA gentle note on caring for your handloom silk after the wedding season: air the drape in shade for two hours before refolding along a fresh crease, wrapped in plain cotton muslin rather than plastic.\n\nIf a treasured family saree needs zari polishing or fall replacement, our Mysuru restoration desk welcomes pieces every Tuesday and Friday.\n\nWith warmth,\nRanga Silks, Mysuru',
];

const rangaSamples: SampleFixture[] = [];
for (let i = 0; i < 60; i++) {
  const isIg = i % 3 !== 2;
  const base = isIg
    ? rangaIgTopics[i % rangaIgTopics.length]
    : rangaEmailTopics[i % rangaEmailTopics.length];
  const note = isIg && i >= 24 ? ' Handwoven in Mysuru with Silk Mark certification.' : '';
  rangaSamples.push({
    text: `${base}${note}`,
    channel: isIg ? 'Instagram caption' : 'Festival email',
    daysAgo: 92 - i,
  });
}

// 4. Chef Lakshmi's Kitchen Notes — Personal voice (consent recorded), chatty English & Kannada, cups & 'a pinch', family stories
const lakshmiTopics = [
  'Amma always said you can smell good bisibele bath two streets away before you ever taste it. Start with 1 cup sona masoori rice, half cup toor dal, and a generous pinch of hing in warm ghee. Do not rush the tamarind simmer.',
  'Whenever it drizzles in Malleshwaram, my kitchen automatically pulls out the cast-iron tawa for ragi rotti. Take 2 cups ragi flour, 1 finely chopped onion, a handful of dill leaves, and warm water — knead till it feels as soft as your earlobe.',
  'Today on the stove: my Ajji’s raw-mango chitranna. No fancy gadgets needed. Grate 1 firm totapuri mango, temper mustard seeds with 2 tablespoons groundnuts, a pinch of turmeric, and fold into cooled rice.',
  'Here is a little secret from forty years of cooking for a noisy joint family: toast your fenugreek seeds on the lowest flame until they turn warm amber, never dark brown. One extra second turns sambar bitter.',
  'Welcome back to the kitchen! Today we are making Mysore pak the slow home way — 1 cup besan, 1.5 cups sugar, and warm ghee poured ladle by ladle while the bubbles sing. Keep a greased steel plate ready before you light the stove.',
  'ಮಳೆಗಾಲದ ಸಂಜೆ ಬಿಸಿ ಬಿಸಿ ಅವಲಕ್ಕಿ ಒಗ್ಗರಣೆ ಇದ್ದರೆ ಬೇರೆ ಏನೂ ಬೇಡ. ಒಂದು ಕಪ್ ಗಟ್ಟಿ ಅವಲಕ್ಕಿ ತೊಳೆದು, ಚಿಟಿಕೆ ಅರಿಶಿನ, ಕರಿಬೇವು ಮತ್ತು ಹುರಿದ ಶೇಂಗಾ ಹಾಕಿ ಕಲಸಿ. ಐದೇ ನಿಮಿಷದಲ್ಲಿ ತಯಾರು.',
  'ನಮ್ಮ ಅಜ್ಜಿ ಹೇಳುತ್ತಿದ್ದರು — ಒಳ್ಳೆಯ ಸಾರಿಗೆ ತಾಜಾ ಕರಿಬೇವು ಮತ್ತು ಒಂದು ಚಿಟಿಕೆ ಇಂಗು ಪ್ರಾಣ. ಅರ್ಧ ಕಪ್ ತೊಗರಿ ಬೇಳೆ ಚೆನ್ನಾಗಿ ಬೇಯಿಸಿ, ಹುಣಸೆ ರಸದ ಜೊತೆ ಕುದಿಸಿದರೆ ಮನೆ ತುಂಬಾ ಘಮ.',
  'People keep asking me for gram weights, and I smile every time. Use the same steel tumbler for your rice and water — 1 cup rice to 2.5 cups water — add a pinch of salt, and trust your eyes.',
];

const lakshmiSamples: SampleFixture[] = [];
for (let i = 0; i < 60; i++) {
  const isYt = i % 2 === 1;
  const base = lakshmiTopics[i % lakshmiTopics.length];
  const extra = i >= 24 && !/[\u0C80-\u0CFF]/.test(base) ? ' Serve hot with a spoon of homemade ghee.' : '';
  lakshmiSamples.push({
    text: `${base}${extra}`,
    channel: isYt ? 'YouTube script' : 'Newsletter',
    daysAgo: 85 - i,
  });
}

// 5. Ananya Writes — Solo creator workspace (isolation proof)
const ananyaTopics = [
  'I stopped chasing daily posting streaks last March and started writing one honest essay a fortnight. Fewer impressions, three times the replies from readers who actually finished the piece.',
  'Good editing is mostly subtraction. Cut the throat-clearing opening paragraph, keep the concrete example, and end one sentence earlier than feels comfortable.',
  'Notes from a quiet week in Pondicherry: three notebooks, zero slide decks, and a reminder that clear thinking needs unscheduled mornings.',
  'When a client brief arrives packed with buzzwords, rewrite the first page in plain speech before opening Figma or Docs. Half the confusion disappears immediately.',
  'Reading physical printouts with a red pen catches cadence problems a glowing screen hides. Try it on your next long-form draft.',
];

const ananyaSamples: SampleFixture[] = [];
for (let i = 0; i < 35; i++) {
  ananyaSamples.push({
    text: `${ananyaTopics[i % ananyaTopics.length]}${i >= 10 ? ` (Issue #${i + 1})` : ''}`,
    channel: i % 2 === 0 ? 'Newsletter' : 'Blog post',
    daysAgo: 60 - i,
  });
}

// 6. Baseline corpus — 400 generic AI-style texts across languages & channels for calibration
const aiTemplates = [
  'In today’s fast-paced digital landscape, we are thrilled to announce a game-changing solution that will seamlessly elevate your everyday experience and unlock unprecedented synergy.',
  'Delve into the transformative power of our cutting-edge offering! Designed to leverage best-in-class innovation, this holistic approach empowers you to achieve remarkable results effortlessly.',
  'We are excited to share our latest milestone! By harnessing world-class craftsmanship and visionary excellence, we continue to redefine industry standards for discerning customers everywhere.',
  'Looking to elevate your lifestyle? Unlock seamless convenience and unparalleled quality with our revolutionary new launch. Discover the future today and experience the difference!',
  'At the intersection of tradition and innovation, our comprehensive suite of solutions delivers robust value and elevates every touchpoint of your journey.',
  'Exciting news! We are proud to unveil a dynamic new chapter designed to supercharge your productivity, streamline workflows, and unlock limitless potential.',
  'Are you ready to transform your routine? Dive into a curated world of premium excellence where cutting-edge design meets seamless functionality.',
  'In an ever-evolving world, staying ahead requires leveraging next-generation strategies that foster meaningful engagement and drive sustainable growth across every channel.',
];

const baselineChannels = [
  'Instagram caption',
  'WhatsApp broadcast',
  'LinkedIn post',
  'Sales email',
  'Festival email',
  'YouTube script',
  'Newsletter',
  'Blog post',
];

const baselineLanguages = ['en', 'en', 'en', 'kanglish', 'hinglish', 'kn', 'hi'];

const baselineCorpus: Array<{ language: string; channel: string; text: string }> = [];
for (let i = 0; i < 400; i++) {
  const tpl = aiTemplates[i % aiTemplates.length];
  const channel = baselineChannels[i % baselineChannels.length];
  const language = baselineLanguages[i % baselineLanguages.length];
  let text = tpl;
  if (language === 'kn') {
    text = `ಇಂದಿನ ವೇಗದ ಜಗತ್ತಿನಲ್ಲಿ ನಮ್ಮ ಅತ್ಯುತ್ತಮ ಸೇವೆಯು ನಿಮ್ಮ ಅನುಭವವನ್ನು ಹೊಸ ಮಟ್ಟಕ್ಕೆ ಕೊಂಡೊಯ್ಯುತ್ತದೆ. ಈಗಲೇ ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಅದ್ಭುತ ಫಲಿತಾಂಶಗಳನ್ನು ಪಡೆಯಿರಿ #${i + 1}.`;
  } else if (language === 'hi') {
    text = `आज की तेज़ रफ़्तार दुनिया में हमारा नया समाधान आपके अनुभव को नई ऊँचाइयों पर ले जाने के लिए तैयार है। आज ही जुड़ें और शानदार परिणाम देखें #${i + 1}.`;
  } else {
    text = `${tpl} Batch reference ${i + 1}.`;
  }
  baselineCorpus.push({ language, channel, text });
}

fs.writeFileSync(path.join(OUT_DIR, 'kaapi-katte.json'), JSON.stringify(kaapiSamples, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'vruksha-solar.json'), JSON.stringify(vrukshaSamples, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'ranga-silks.json'), JSON.stringify(rangaSamples, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'chef-lakshmi.json'), JSON.stringify(lakshmiSamples, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'ananya-writes.json'), JSON.stringify(ananyaSamples, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'baseline-corpus.json'), JSON.stringify(baselineCorpus, null, 2));

console.log('Generated all fixture corpora in examples/voices/ successfully.');
