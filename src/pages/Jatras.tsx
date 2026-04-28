import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring, animate } from 'motion/react';
import { ArrowLeft, Clock, MapPin, Info, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import festivalBackground from '../assets/images/jatras/festival-background.jpg';
import { navigateToPage } from '../lib/site';

// Types and Data
interface Jatra {
  id: string;
  name: string;
  adDate: string; // ISO format
  bsYear: number;
  bsMonth: string;
  bsDay: number;
  location: string;
  description: string; // Meaning
  route?: string; // Where to go / Chariot path
  highlights?: string; // What you'll see
  story?: string; // The legend
  district?: string;
  temple?: string;
}

const INITIAL_JATRAS: Jatra[] = [
  { 
    id: 'shivaratri', 
    name: 'Maha Shivaratri', 
    adDate: '2026-02-15T00:00:00Z', 
    bsYear: 2082, bsMonth: 'Falgun', bsDay: 4, 
    location: 'Pashupatinath Temple, Kathmandu', 
    description: 'The "Great Night of Shiva" is the most significant event in the Shaivite tradition, commemorating the night Lord Shiva performed the Tandava—the cosmic dance of creation, preservation, and destruction. It is also celebrated as the sacred union of Shiva and Shakti (Goddess Parvati). According to the Puranas, the observation of this night with fasting and meditation allows seekers to overcome the darkness of ignorance and ego, as Shiva drink the poison of the world to protect the universe.', 
    route: 'The epicenter is the Pashupatinath Temple complex on the holy banks of the Bagmati River. Pilgrims form massive queues from Gaushala, Tilganga, and the Pingalasthan area. Across the city, at nearly every major intersection and crossroad, local communities ignite massive bonfires called "Duni," which are kept burning throughout the night to welcome the presence of Shiva.',
    highlights: 'You will see thousands of Naga Sadhus (naked holy men) who travel from all over the Indian subcontinent, their bodies covered in sacred ash. The evening Maha-Arati rituals at the Bagmati ghats are a spectacular sight of light and devotion. Marijuana, considered a "gift" from Shiva, is often consumed by ascetics and devotees as part of the ritualistic night vigil.',
    story: 'Legend has it that on this night, Shiva manifested as a boundless pillar of fire (Jyotirlinga) to settle a dispute of supremacy between Brahma and Vishnu. Another popular legend describes a hunter who, while waiting for prey, dropped Bel leaves on a hidden Shiva Lingam. Pleased by this unintentional act of devotion performed while keeping a night-long vigil, Shiva granted him instant liberation (Moksha).',
    district: 'Kathmandu', 
    temple: 'Pashupatinath' 
  },
  { 
    id: 'ghode', 
    name: 'Ghode Jatra', 
    adDate: '2026-03-18T00:00:00Z', 
    bsYear: 2082, bsMonth: 'Chaitra', bsDay: 5, 
    location: 'Tundikhel, Kathmandu', 
    description: 'Ghode Jatra, or the Festival of Horses, is a historical tradition that serves as a protective ritual for the Kathmandu Valley. Its spiritual purpose is to trample and suppress the spirit of the demon Tundi, who was buried under the grounds of Tundikhel. The thundering of thousands of horse hooves is believed to create a vibrational seal that prevents the demon from rising again to devour the residents of the city.', 
    route: 'The official military parade and horse races are held at the Tundikhel parade ground in central Kathmandu. Simultaneously, in the ancient city of Patan, a "lonely" horse race is held at the Bal Kumari temple. Another critical ritual happens at Asan, where the palanquins (Khats) of various deities from surrounding localities are gathered and exchanged.',
    highlights: 'The Nepal Army performs incredible feats of horsemanship, including cavalry maneuvers, precision racing, and gymnastics atop moving horses. You will see motorcycle stunts and parachuting demonstrations. The central highlight is the symbolic presence of the Living Goddess Kumari, who arrives to observe the event in her golden palanquin.',
    story: 'Tundi was a giant demon who fed on humans near the Tundikhel area. After he was finally defeated and buried, locals began racing horses over his grave. The sound is meant to frighten the demon and prevent any potential resurrection of his evil power.',
    district: 'Kathmandu', 
    temple: 'Tundikhel' 
  },
  { 
    id: 'seto', 
    name: 'Seto Machindranath Jatra', 
    adDate: '2026-04-05T00:00:00Z', 
    bsYear: 2082, bsMonth: 'Chaitra', bsDay: 23, 
    location: 'Ason / Hanumandoka, Kathmandu', 
    description: 'This is a dedicated chariot festival for Janabaha Dyah, also known as the White Avalokiteshvara. He is the Buddhist deity of compassion and the Hindu god of rain. The jatra is specifically performed to ensure enough rainfall for the spring crops and to protect the city from diseases and epidemics that typically arise during the change of seasons.', 
    route: 'The Chariot path follows a sacred three-day circuit: Day 1 starts from Jamal and moves to Asan. Day 2 proceeds from Asan through Hanumandoka. Day 3 continues from Hanumandoka to the site at Lagan, where the chariot is finally dismantled. After the jatra, the deity is carried in a special palanquin back to its permanent home in the Janabahal temple in Kel Tole.',
    highlights: 'The chariot is a massive, multi-tiered timber structure wrapped in vines and decorated with greenery. The deity, painted in white with compassionate eyes, is visible inside. You will see large groups of Newari men pulling the chariot with thick ropes, navigating ancient alleys that are barely wider than the chariot itself, accompanied by traditional musicians.',
    story: 'A farmer once found the deity in his fields while tilling the land. The King brought the deity to the city and established the temple. It is believed that the deity agreed to remain in the city on the condition that he be taken on a tour of the city once a year to look upon the suffering and joys of his followers.',
    district: 'Kathmandu', 
    temple: 'Hanumandoka' 
  },
  { 
    id: 'bisket', 
    name: 'Bisket Jatra', 
    adDate: '2026-04-14T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Baisakh', bsDay: 1, 
    location: 'Bhaktapur', 
    description: 'Bisket Jatra is Bhaktapur’s most dramatic festival, coinciding with the Bikram Sambat solar New Year. The name is derived from "Bi" (serpent) and "Syat" (slain), marking the "killing of the serpents." It represents the end of an era of fear and the beginning of a new period of abundance. Unlike other festivals that follow the lunar calendar, Bisket is uniquely tied to the solar cycle.', 
    route: 'The center of action is Taumadhi Square, the site of the Nyatapola Temple. From here, a massive three-story chariot of God Bhairab is pulled by hundreds of people. It moves through the ancient streets of Bhaktapur to the Yohsi-Khye field, where a colossal 25-meter wooden pole (the Yohsi) is erected.',
    highlights: 'A fierce tug-of-war where upper and lower residents compete for the chariot. You will see the felling of the Yohsi pole at the exact moment of the New Year, symbolizing the victory of life over death. In nearby Thimi and Bode, the festival includes the intense tongue-piercing ceremony where a devotee punctures his tongue with an iron spike.',
    story: 'A princess was cursed: every husband she married was found dead on the wedding night. A brave prince decided to stay awake. At midnight, two serpents emerged from the princess\'s nostrils. The prince drew his sword and killed them. The next morning, the snakes were hung on a large pole for all to see, proving the curse was broken.',
    district: 'Bhaktapur', 
    temple: 'Taumadhi Square' 
  },
  { 
    id: 'sindoor', 
    name: 'Sindoor Jatra', 
    adDate: '2026-04-15T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Baisakh', bsDay: 2, 
    location: 'Thimi, Lalitpur', 
    description: 'Sindoor Jatra is the high-energy celebration of the residents of Thimi to welcome the New Year and various deities. It is an explosion of color and sound, intended to Invoke the blessings of the goddesses for fertility and prosperous harvests. The orange vermillion powder (Sindoor) is a symbol of vitality and the energetic force of the sun.', 
    route: 'The festival consists of a massive procession where 32 palanquins (Khats), each carrying a different deity from Thimi and its surrounding villages like Nagadesh and Bode, gather and circle the Balkumari temple. The bearers carry the heavy palanquins on their shoulders through the narrow, brick-paved streets of Thimi.',
    highlights: 'The most stunning sight is the orange haze created by thousands of people throwing vermillion powder simultaneously. You will see "Dhime" drums beating a repetitive, hypnotic rhythm that drives the palanquin bearers to dance and spin their loads with incredible strength and stamina.',
    story: 'This festival has evolved as a celebration of victory and communal solidarity. It is believed that the gods themselves arrive at Thimi to observe the new year, and the orange powder is the people\'s way of ensuring the gods stay long enough to bless every house and field in the area.',
    district: 'Lalitpur', 
    temple: 'Thimi' 
  },
  { 
    id: 'rato', 
    name: 'Rato Machindranath Jatra', 
    adDate: '2026-05-11T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Baisakh', bsDay: 28, 
    location: 'Patan, Lalitpur', 
    description: 'Known as "Bunga Dyah Jatra," this is the longest chariot festival in Nepal and the primary rain-invoking ritual of the Kathmandu Valley. The deity, Rato Machindranath, is the compassionate Avalokiteshvara who oversees the monsoons. The festival is critical for the valley’s agricultural survival, as the deity’s movement is believed to directly trigger the clouds and the rains.', 
    route: 'The journey spans several weeks and moves through the ancient core of Patan (Lalitpur). Key stops include Gabahal, Sundhara, and Lagankhel, eventually concluding in the grand field of Jawalakhel. Every twelve years, the festival takes on a special significance as the chariot is constructed in Bungamati and pulled across the entire valley.',
    highlights: 'The chariot is a masterpiece of Newari architecture, featuring a towering 60-foot spire that sways dangerously as it is pulled. A major highlight is the "Coconut Dropping" at Lagankhel, where a priest drops a coconut from the chariot pinnacle, and whoever catches it is believed to be blessed with a son.',
    story: 'In the 7th century, a severe drought lasted 18 years because the serpent gods were tied up by a vengeful sage. King Narendra Dev and a priest traveled to Kamarup Kamakhya (Assam) to bring Machindranath to Nepal. As the deity entered the valley, the serpents were forced to move, and torrential rains finally saved the kingdom from extinction.',
    district: 'Lalitpur', 
    temple: 'Patan Durbar' 
  },
  { 
    id: 'bhoto', 
    name: 'Bhoto Jatra', 
    adDate: '2026-06-01T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Jestha', bsDay: 18, 
    location: 'Jawalakhel, Lalitpur', 
    description: 'Bhoto Jatra is the public culmination of the Rato Machindranath festival. It is a grand judicial and religious ceremony where a precious, jewel-studded black vest (the "Bhoto") is displayed to the thousands gathered. The ritual serves as a commitment to truth and divine justice, as the vest belongs to a serpent king and is being held until the rightful owner presents proof.', 
    route: 'The ceremony is held at the sprawling Jawalakhel ground. The vest is displayed from the four corners of the towering Machindranath chariot toward all four cardinal directions. The event is attended by the Living Goddess Kumari, the President of Nepal, and thousands of devotees.',
    highlights: 'The display of the jewel-studded vest is the central spectacle. You will see state officials and priests holding the relic high for all to see. The arrival of the Living Goddess in her palanquin signals the start of the ceremony, and the atmosphere is one of immense reverence mixed with festive excitement.',
    story: 'A farmer cured the eyes of a serpent king’s (Karkotaka) wife and was rewarded with a magical vest. A ghost later stole it from the farmer. A dispute broke out between the farmer and the ghost. They brought the case to the deity Rato Machindranath, who decided that the vest should be kept on display annually until the real owner could provide indisputable evidence.',
    district: 'Lalitpur', 
    temple: 'Jawalakhel' 
  },
  { 
    id: 'gai', 
    name: 'Gai Jatra', 
    adDate: '2026-08-29T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Bhadra', bsDay: 13, 
    location: 'Kathmandu Valley', 
    description: 'Gai Jatra, or the Festival of Cows, is a unique ritual to help families commemorate relatives who died in the past year. In Hindu belief, the cow (or a child dressed as one) leads the soul of the deceased across the difficult Vaitarani river to the afterlife. It is a festival that blends mourning with the healing power of satire and comedy.', 
    route: 'The processions follow the historic town centers of Kathmandu, Bhaktapur, and Patan. Families of the deceased lead the parade through the many temples and squares of the city, often following a circular path meant to symbolize the cycle of birth and death.',
    highlights: 'You will see hundreds of young boys dressed as cows with whimsical headdresses and painted faces. There are groups of performers doing street plays, comedy routines, and political satire that lampoon the government and high-ranking officials. The atmosphere and the distribution of "Samay Baji" (Newari food) make it a community-wide event.',
    story: 'King Pratap Malla’s young son died, and the Queen was unconsolable. To help her realize she wasn\'t alone in her grief, the King ordered a parade where every family that had lost someone that year participated. The variety of silly costumes and the humorous plays finally made the Queen laugh, teaching her that life must go on.',
    district: 'Kathmandu Valley' 
  },
  { 
    id: 'indra', 
    name: 'Indra Jatra', 
    adDate: '2026-09-25T00:00:00Z', 
    bsYear: 2083, bsMonth: 'Ashwin', bsDay: 9, 
    location: 'Kathmandu Durbar Square', 
    description: 'Indra Jatra, the "Yenya" festival, is the grandest street festival in Nepal. It honors Indra, the King of Heaven and the God of Rain, thanking him for the monsoon. It also commemorates the founding of the city of Kathmandu and centers around the presence of the Living Goddess Kumari, who is the guardian deity of the nation.', 
    route: 'The "Kumari Jatra" involves pulling three local chariots (Kumari, Ganesh, and Bhairab) through the historic lower, upper, and central parts of old Kathmandu. A massive 36-foot wooden pole (the Lingo) is erected in front of the Hanuman Dhoka Palace to mark the start of the eight-day festival.',
    highlights: 'The masked "Lakhey" dance, the "Pulu Kisi" elephant dance, and the display of the massive 16th-century mask of Sweta Bhairab at Durbar Square. You will see people crowding to receive traditional liquor poured through the mouth of the Sweta Bhairab mask. The gathering of thousands at Basantapur during the chariot pulling is an unforgettable sight.',
    story: 'Lord Indra descended to the Kathmandu Valley disguised as a commoner to pick "Parijat" flowers for his mother. He was caught and imprisoned by locals for theft. His mother (Goddess Dagini) came down to reveal his identity. In exchange for his release, she promised to bring fog and dew to ripen the valley’s crops, explaining the clear harvests that follow the festival.',
    district: 'Kathmandu', 
    temple: 'Kumari Ghar' 
  },
  { 
    id: 'sikali', 
    name: 'Sikali Jatra', 
    adDate: '2025-09-28T00:00:00Z', 
    bsYear: 2082, bsMonth: 'Ashwin', bsDay: 12, 
    location: 'Khokana, Lalitpur', 
    description: 'Sikali Jatra is an ancient 5-day festival celebrated by the Newars of Khokana. Most interestingly, the residents of Khokana do not celebrate the national festival of Dashain. Instead, they observe Sikali Jatra, which follows a sequence of pre-Vedic rituals and highly specialized masked dances that have been preserved for centuries.', 
    route: 'The festival maneuvers from the village square of Khokana to the Sikali Temple, which sits on a hill just outside the town. Dancers in heavy masks and ornate costumes march through the narrow streets and into the open fields, accompanied by the specific drone of traditional Newari flutes and drums.',
    highlights: 'You will see 14 masked dancers representing various deities, including Goddess Rudrayani. The highlight is the "Sikali Dance," where the dancers enact a battle between gods and demons. The entire village participates in the feasts, and the absence of any other Dashain rituals in the village makes it a unique cultural enclave.',
    story: 'The festival celebrates the victory of the local goddess Rudrayani over evil spirits. It is believed that the goddess protected the village of Khokana during ancient times when it was settled, and this jatra is the community’s ancestral way of renewing their contract of protection with the divine.',
    district: 'Lalitpur', 
    temple: 'Khokana' 
  },
  { 
    id: 'hadigaun', 
    name: 'Hadigaun Jatra', 
    adDate: '2025-10-25T00:00:00Z', 
    bsYear: 2082, bsMonth: 'Kartik', bsDay: 9, 
    location: 'Hadigaun, Kathmandu', 
    description: 'Hadigaun Jatra is famously known as the "Jatra that is different from all others." It is a highly localized festival in the ancient neighborhood of Hadigaun. Its structural uniqueness lies in the chariots (Khats), whose pinnacles (the Gajur) are built facing downward, and the deity is kept at the top—the opposite of all other chariot festivals in Nepal.', 
    route: 'Three large wooden chariots are carried by hand through the ancient brick-lined streets of Hadigaun. The procession is slow and deliberate, with frequent stops for rituals and the "Sata Chaki" (rotating) ceremony at various town junctions.',
    highlights: 'The "upside-down" design of the chariots is the most curious sight. You will see young men carrying these heavy structures with incredible precision. There are no wheels; the chariots are carried on poles. The "Sata Chaki" involves rotating the chariots three times at high speed in narrow spaces, representing the movement of the celestial bodies.',
    story: 'A woman in Hadigaun was in labor for twelve long years and could not give birth, which was seen as a curse. A great priest advised a festival that violated all norms—where the tops of the chariots were at the bottom—to confuse the dark spirits causing the curse. The woman successfully gave birth as soon as the jatra was performed, and it became an annual miracle-celebration.',
    district: 'Kathmandu', 
    temple: 'Hadigaun' 
  },
];

const ProgressBar = ({ progress, color = "bg-green-400" }: { progress: number, color?: string }) => (
  <div className="w-full h-12 bg-black/10 rounded-xl overflow-hidden relative border-2 border-black/5 shadow-inner">
    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: `${progress}%` }}
      transition={{ 
        type: "spring", 
        stiffness: 120, 
        damping: 14, 
        mass: 1
      }}
      className={cn("h-full transition-all", color)}
    />
  </div>
);

const DetailDrawer = ({ jatra, isOpen, onClose }: { jatra: Jatra | null, isOpen: boolean, onClose: () => void }) => {
  if (!jatra) return null;
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-[99] backdrop-blur-md"
            onClick={onClose}
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] lg:w-[70vw] max-w-7xl bg-white z-[100] rounded-[3rem] shadow-[24px_24px_0px_0px_rgba(0,0,0,1)] p-12 lg:p-16 border-[6px] border-black"
          >
            <div className="flex justify-between items-start mb-12 text-black">
              <div className="space-y-3">
                <span className="text-[18px] font-black uppercase tracking-[0.4em] text-red-600 block">INFO</span>
                <h2 className="text-6xl md:text-8xl font-normal tracking-tight font-flavina leading-none">{jatra.name}</h2>
              </div>
              <button 
                onClick={onClose} 
                className="w-16 h-16 bg-black text-white hover:bg-slate-800 rounded-full flex items-center justify-center transition-all shadow-lg active:scale-90 shrink-0"
                aria-label="Close"
              >
                <X size={36} strokeWidth={5} />
              </button>
            </div>
            
            <div className="space-y-8 h-[55vh] overflow-y-auto pr-8 scrollbar-hide custom-scrollbar text-black">
              <div className="flex items-start gap-10">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shrink-0 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <MapPin size={36} className="text-black" />
                </div>
                <div className="space-y-3">
                  <div className="text-[14px] font-black uppercase tracking-widest opacity-40">Where to go</div>
                  <div className="text-3xl font-black leading-tight">{jatra.location}</div>
                  {jatra.route && <p className="text-2xl font-bold mt-3 opacity-70">{jatra.route}</p>}
                </div>
              </div>

              <div className="flex items-start gap-10">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shrink-0 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <Clock size={36} className="text-black" />
                </div>
                <div className="space-y-3">
                  <div className="text-[14px] font-black uppercase tracking-widest opacity-40">Chronology</div>
                  <div className="text-3xl font-black">{jatra.bsMonth} {jatra.bsDay}, {jatra.bsYear} BS</div>
                </div>
              </div>

              <div className="flex items-start gap-10">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shrink-0 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <Info size={36} className="text-black" />
                </div>
                <div className="space-y-3">
                  <div className="text-[14px] font-black uppercase tracking-widest opacity-40">Why it is Celebrated</div>
                  <p className="text-3xl font-black leading-relaxed border-l-8 border-black pl-8">{jatra.description}</p>
                </div>
              </div>

              {jatra.story && (
                <div className="flex items-start gap-10">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shrink-0 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-4xl font-black">📜</span>
                  </div>
                  <div className="space-y-3">
                    <div className="text-[14px] font-black uppercase tracking-widest opacity-40">The Full Legend</div>
                    <p className="text-3xl font-bold leading-relaxed">{jatra.story}</p>
                  </div>
                </div>
              )}

              {jatra.highlights && (
                <div className="flex items-start gap-10">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shrink-0 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <span className="text-4xl font-black">⚡</span>
                  </div>
                  <div className="space-y-3">
                    <div className="text-[14px] font-black uppercase tracking-widest opacity-40">What you'll see</div>
                    <p className="text-3xl font-black leading-relaxed">{jatra.highlights}</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const ScrollIndicator = ({ side }: { side: 'left' | 'right' }) => {
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  
  // Refined spring physics for smaller mass
  const x = useSpring(dragX, { stiffness: 120, damping: 20 });
  const y = useSpring(dragY, { stiffness: 120, damping: 20 });

  // Ultra-smooth continuous idle animation
  const idleValue = useMotionValue(0);
  const idleDuration = useMemo(() => 5 + Math.random() * 2, []);
  
  useEffect(() => {
    const controls = animate(idleValue, [ -3, 3, -3 ], {
      duration: idleDuration,
      repeat: Infinity,
      ease: "easeInOut"
    });
    return () => controls.stop();
  }, [idleDuration, idleValue]);

  // Natural pendulum rotation: assembly pivots at the anchor
  // -latestX because the bottom part rotates opposite to the displacement angle relative to vertical
  const rotate = useTransform([x, idleValue], ([latestX, latestIdle]) => {
    return (-Number(latestX) / 6) + Number(latestIdle);
  });

  // Balanced mapping for the stretching rope
  // Anchor center is at y=28 (top-7 on relative SVG container)
  // Card center rest position is 148px below that pivot
  const ropeY = useTransform(y, (v) => 148 + v);

  return (
    <div className={cn(
      "absolute top-0 h-full hidden xl:flex flex-col items-center z-[60] pointer-events-none",
      side === 'left' ? "-left-64" : "-right-64"
    )}>
      <motion.div 
        className="sticky top-32 flex flex-col items-center pointer-events-auto"
      >
        {/* Stable Anchor Circle - Reduced Scale */}
        <div className="w-14 h-14 rounded-full border-[5px] border-black bg-white flex items-center justify-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] z-30">
          <div className="w-3.5 h-3.5 rounded-full bg-red-500 shadow-inner" />
        </div>

        {/* SVG Container for the Rope - Centered exactly on the anchor circle */}
        <div className="absolute top-7 left-1/2 -translate-x-1/2 w-0 h-0 z-10 overflow-visible">
          <svg className="w-80 h-[800px] pointer-events-none overflow-visible -translate-x-1/2">
            <motion.line
              x1="160" // Exact SVG center
              y1="0"
              x2={useTransform(x, (v) => 160 + v)}
              y2={ropeY}
              stroke="black"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Throwable Swinging Assembly - Reduced Scale */}
        <motion.div
          drag
          dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
          dragElastic={0.9}
          onDrag={(e, info) => {
            dragX.set(info.offset.x);
            dragY.set(info.offset.y);
          }}
          onDragEnd={() => {
            dragX.set(0);
            dragY.set(0);
          }}
          style={{ x, y, rotate }}
          whileDrag={{ scale: 1.02, cursor: 'grabbing' }}
          className="flex flex-col items-center origin-top mt-24 cursor-grab active:cursor-grabbing group z-20"
        >
          {/* Arrow Bubble */}
          <div className="w-12 h-12 rounded-full border-[5px] border-black bg-white flex items-center justify-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] group-hover:bg-red-50 transition-colors">
            <ChevronRight size={24} strokeWidth={5} className="rotate-90 text-black" />
          </div>
          
          {/* Detailed Text Block */}
          <div className="mt-8 px-3 py-6 bg-white border-[4px] border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-2xl group-hover:border-red-500 transition-colors">
             <span className="text-[14px] font-black uppercase tracking-[0.4em] text-black vertical-rl select-none pointer-events-none">
               SCROLL DOWN
             </span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

const MinuteCycleCard = ({ now }: { now: Date }) => {
  const totalSeconds = Math.floor(now.getTime() / 1000);
  const secondsInMinute = totalSeconds % 60;
  const remainingInMinute = 60 - secondsInMinute;
  const progress = (secondsInMinute / 60) * 100;

  return (
    <div className="group flex flex-col items-center bg-white/50 p-8 rounded-[4rem] border-[6px] border-black shadow-[24px_24px_0px_0px_rgba(0,0,0,1)] hover:translate-x-2 hover:-translate-y-2 transition-all w-full mb-10 overflow-hidden">
      <div className="w-full flex flex-col lg:flex-row justify-between items-center mb-6 gap-10 px-8">
        <div className="flex-1 text-center lg:text-left">
          <h4 className="font-black text-5xl md:text-8xl lg:text-9xl tracking-[0.3em] text-slate-950 font-flavina leading-[0.9] uppercase opacity-90">
            NEXT MINUTE
          </h4>
        </div>
        <div className="text-4xl md:text-8xl font-black text-slate-950 tabular-nums min-w-[200px] text-center lg:text-right tracking-tighter">
          00:{remainingInMinute.toString().padStart(2, '0')}
        </div>
      </div>
      <div className="w-full px-8">
        <ProgressBar progress={progress} color="bg-green-400" />
      </div>
    </div>
  );
};

export const Jatras = () => {
  const [selectedJatra, setSelectedJatra] = useState<Jatra | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 100); // 10fps for smooth seconds
    return () => clearInterval(timer);
  }, []);

  const getProgressPercentage = (adDate: string) => {
    const target = new Date(adDate);
    const currentTime = now.getTime();
    
    // Looping cycle logic
    while (currentTime > target.getTime()) {
      target.setFullYear(target.getFullYear() + 1);
    }
    
    const targetTime = target.getTime();
    const oneYear = 365 * 24 * 60 * 60 * 1000;
    const startTime = targetTime - oneYear;
    
    const progress = ((currentTime - startTime) / (targetTime - startTime)) * 100;
    return Math.min(Math.max(progress, 0), 100);
  };

  const getTimeRemaining = (adDate: string, lowercase: boolean = false) => {
    const target = new Date(adDate);
    while (now.getTime() > target.getTime()) {
      target.setFullYear(target.getFullYear() + 1);
    }
    
    const diff = target.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    
    const units = lowercase ? { d: 'd', h: 'h', m: 'm', s: 's' } : { d: 'D', h: 'H', m: 'M', s: 'S' };
    
    if (days > 0) return `${days}${units.d} ${hours}${units.h} ${minutes}${units.m} ${seconds}${units.s}`;
    return `${hours}${units.h} ${minutes}${units.m} ${seconds}${units.s}`;
  };

  const getJatraStatus = (adDate: string) => {
    const target = new Date(adDate);
    const today = new Date();
    // Simplified: check if month and day match for 'ongoing'
    if (today.getMonth() === target.getMonth() && today.getDate() === target.getDate()) {
      return "ONGOING";
    }
    return "UPCOMING";
  };

  const { nextJatra, futureJatras } = useMemo(() => {
    // 1. Calculate next occurrence dates
    const withDates = INITIAL_JATRAS.map(j => {
      const target = new Date(j.adDate);
      while (now.getTime() > target.getTime()) {
        target.setFullYear(target.getFullYear() + 1);
      }
      return { ...j, nextOccurrence: target };
    });

    // 2. Sort by closeness (ascending time)
    const sorted = withDates.sort((a, b) => a.nextOccurrence.getTime() - b.nextOccurrence.getTime());

    // 3. Custom Rotation Logic: 
    // Usually sorted[0] is the closest. Once it passes, it moves to the end.
    // User requested "replace with second last card" - interpretation: 
    // The jatra that JUST finished should be placed in the second-to-last position.
    
    // We identify a "just finished" jatra by checking if its original target year has passed?
    // Actually, the simple sort handles the date passing. 
    // But to specifically move it to second-last:
    if (sorted.length > 2) {
      // Find the jatra that is furthest away (the last one)
      const last = sorted[sorted.length - 1];
      // Check if this last jatra is actually the one that just had its date updated (next year)
      // For simplicity, we'll swap the last two positions for the user requested feel
      const rest = sorted.slice(1);
      if (rest.length >= 2) {
         const penultimate = rest[rest.length - 2];
         const ultimate = rest[rest.length - 1];
         rest[rest.length - 2] = ultimate;
         rest[rest.length - 1] = penultimate;
      }
      return {
        nextJatra: sorted[0],
        futureJatras: rest,
      };
    }

    return {
      nextJatra: sorted[0],
      futureJatras: sorted.slice(1),
    };
  }, [now]);

  return (
    <div className="relative min-h-screen selection:bg-orange-500 selection:text-white overflow-x-hidden">
      {/* Whole Page Background: Top at Top, Bottom at Bottom */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div 
          className="h-full w-full bg-cover bg-top bg-no-repeat opacity-90"
          style={{ backgroundImage: `url(${festivalBackground})` }}
        >
          {/* Sharp overlay, no blur */}
          <div className="absolute inset-0 bg-white/65" />
        </div>
      </div>

      {/* Main Board Content */}
      <main className="relative z-10 w-full px-[10vw] pt-12 pb-60 lg:px-[15vw]">
          {/* Headline merged into body */}
          <div className="flex items-center justify-between mb-10 gap-8">
            <div className="flex items-center gap-6">
               <button 
                  onClick={() => navigateToPage('home')}
                  className="flex items-center justify-center w-14 h-14 rounded-full bg-white shadow-xl hover:scale-110 active:scale-95 transition-all text-slate-900 group/back border border-black/5"
                  title="Return Home"
                >
                  <ArrowLeft size={28} strokeWidth={3} className="group-hover/back:-translate-x-1 transition-transform" />
                </button>
                <h1 className="text-4xl md:text-5xl font-black tracking-[0.3em] text-slate-950 uppercase opacity-90 font-flavina">
                  JATRAS
                </h1>
            </div>
          </div>

          {/* Next Jatra Summary - Moved Up */}
          {nextJatra && (
            <div className="relative group/hero">
              {/* Scroll Indicators - Positioned absolutely relative to Hero Column */}
              <ScrollIndicator side="left" />
              <ScrollIndicator side="right" />

              <div className="relative mb-20 text-center flex flex-col items-center bg-white/50 p-8 rounded-[4rem] border-[6px] border-black shadow-[24px_24px_0px_0px_rgba(0,0,0,1)] hover:translate-x-2 hover:-translate-y-2 transition-all w-full overflow-hidden -mt-4">
                 {/* Status Badge */}
                 <div className={cn(
                   "absolute top-8 right-8 px-8 py-3 rounded-full text-xs font-black tracking-[0.3em] shadow-lg border-2 border-black",
                   getJatraStatus(nextJatra.adDate) === "ONGOING" ? "bg-red-500 text-white" : "bg-black text-white"
                 )}>
                   {getJatraStatus(nextJatra.adDate)}
                 </div>

                 <div 
                   onClick={() => setSelectedJatra(nextJatra)}
                   className="group cursor-pointer w-full"
                 >
                   <h3 className="text-5xl md:text-8xl lg:text-9xl font-normal tracking-[0.15em] text-slate-950 group-hover:text-orange-600 transition-colors leading-[0.9] mb-5 font-flavina">
                     {nextJatra.name}
                   </h3>
                   <div className="flex items-center justify-center gap-4 text-xl font-bold text-slate-950 mb-6">
                     <MapPin size={24} className="text-orange-600" />
                     <span>{nextJatra.temple || nextJatra.location} • {nextJatra.district}</span>
                   </div>
                   
                   <div className="flex flex-col items-center space-y-3 w-full">
                      <ProgressBar progress={getProgressPercentage(nextJatra.adDate)} />
                      <div className="text-3xl md:text-5xl font-black tracking-tighter text-slate-950 tabular-nums">
                        {getTimeRemaining(nextJatra.adDate, true)}
                      </div>
                   </div>
                 </div>
              </div>
            </div>
          )}

          {/* Chronological List Grid */}
          <div className="space-y-8 w-full">
             {futureJatras.map((jatra) => (
                <div
                  key={jatra.id}
                  onClick={() => setSelectedJatra(jatra)}
                  className="group cursor-pointer flex flex-col items-center bg-white/40 p-4 rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:-translate-y-1 transition-all w-full"
                >
                  <div className="w-full flex flex-col lg:flex-row justify-between items-center mb-4 gap-10 px-4">
                     <div className="text-3xl md:text-5xl font-black text-slate-950 uppercase tracking-tighter tabular-nums text-center lg:text-left min-w-[250px]">
                        {jatra.bsMonth} {jatra.bsDay}
                     </div>
                     <div className="flex-1 text-center">
                        <h4 className="font-normal text-3xl md:text-5xl lg:text-6xl tracking-[0.1em] text-slate-950 group-hover:text-orange-600 transition-colors font-flavina leading-[1.1]">
                          {jatra.name}
                        </h4>
                        <div className="text-lg font-bold text-slate-950 mt-1 opacity-60">
                           {jatra.location} • {jatra.district}
                        </div>
                     </div>
                     <div className="text-2xl md:text-4xl font-black text-slate-950 tabular-nums min-w-[250px] text-center lg:text-right">
                        {getTimeRemaining(jatra.adDate)}
                     </div>
                  </div>
                  <div className="w-full px-4">
                    <ProgressBar progress={getProgressPercentage(jatra.adDate)} color="bg-green-400/80" />
                  </div>
                </div>
             ))}
             
             {/* Integrated Minute Cycle Card - Sticky at the bottom of the scroll */}
             {/* Separation Bar Section */}
             <div className="w-full flex items-center gap-10 mt-24 mb-8 px-4">
                <div className="h-1.5 bg-black/5 flex-1 rounded-full shadow-inner" />
                <h2 className="text-xl md:text-3xl font-black tracking-[0.6em] text-slate-950 uppercase opacity-20 font-flavina shrink-0">
                  Real-Time Sync
                </h2>
                <div className="h-1.5 bg-black/5 flex-1 rounded-full shadow-inner" />
             </div>

             <div className="sticky bottom-12 z-[50] mt-8 pointer-events-none">
               <div className="pointer-events-auto">
                 <MinuteCycleCard now={now} />
               </div>
             </div>
          </div>
      </main>

      {/* Detail Drawer */}
      <DetailDrawer 
        jatra={selectedJatra} 
        isOpen={!!selectedJatra} 
        onClose={() => setSelectedJatra(null)} 
      />

      {/* Aesthetic Accents */}
      <div className="fixed bottom-8 right-8 pointer-events-none md:block hidden">
      </div>
    </div>
  );
};
