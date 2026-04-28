export interface Place {
  name: string;
  location: string;
  lat: number;
  lng: number;
  heading: number;
  short: string;
  region: 'Kathmandu' | 'Everest' | 'Annapurna' | 'Mustang' | 'Lumbini' | 'Far West' | 'East' | 'Rivers' | 'Jungle' | 'Heritage' | 'Lakes';
}

export const places: Place[] = [
  // --- KATHMANDU HERITAGE (PRECISE) ---
  { name: "Boudhanath Stupa - Main Entrance", location: "Boudha, Kathmandu", lat: 27.721516, lng: 85.361957, heading: 180, short: "The hollow eyes of the great stupa.", region: 'Heritage' },
  { name: "Swayambhunath - The Platform", location: "Swayambhu, Kathmandu", lat: 27.714931, lng: 85.290372, heading: 45, short: "Lookout over the valley of kings.", region: 'Heritage' },
  { name: "Patan Durbar - Krishna Temple", location: "Lalitpur", lat: 27.673841, lng: 85.324819, heading: 75, short: "Intricate stone masonry from the 17th century.", region: 'Heritage' },
  { name: "Bhaktapur Durbar - Palace Square", location: "Bhaktapur", lat: 27.671048, lng: 85.429815, heading: 110, short: "Medieval brick and wood art.", region: 'Heritage' },
  { name: "Nyatapola Temple Stairs", location: "Bhaktapur", lat: 27.6715, lng: 85.4285, heading: 0, short: "The tallest pagoda in Nepal.", region: 'Heritage' },
  { name: "Pashupatinath - Bagmati View", location: "Kathmandu", lat: 27.7104, lng: 85.3488, heading: 270, short: "The holiest Hindu site in Nepal.", region: 'Heritage' },
  { name: "Asan Tole - Busy Crossing", location: "Kathmandu", lat: 27.7071, lng: 85.3121, heading: 90, short: "Ancient market and vibrant street life.", region: 'Kathmandu' },
  { name: "Thamel - Chaksibari Street", location: "Kathmandu", lat: 27.7161, lng: 85.3125, heading: 220, short: "The pulse of the trekking world.", region: 'Kathmandu' },
  { name: "Kathmandu Durbar - Gaddi Baithak", location: "Kathmandu", lat: 27.7042, lng: 85.3088, heading: 180, short: "The seat of Coronation.", region: 'Heritage' },

  // --- EVEREST TREK (HIGH PRECISION) ---
  { name: "Namche Bazaar - Sherpa Capital", location: "Solukhumbu", lat: 27.8044, lng: 86.7107, heading: 180, short: "The amphitheater in the clouds.", region: 'Everest' },
  { name: "Tengboche Monastery Courtyard", location: "Solukhumbu", lat: 27.8359, lng: 86.7645, heading: 45, short: "Mt. Everest floating above the temple.", region: 'Everest' },
  { name: "Pheriche Valley Floor", location: "Solukhumbu", lat: 27.892, lng: 86.818, heading: 320, short: "A high wind-swept Himalayan plateau.", region: 'Everest' },
  { name: "Lobuche - Alpine Wilderness", location: "Solukhumbu", lat: 27.948, lng: 86.811, heading: 340, short: "Last stop before the final base camp climb.", region: 'Everest' },
  { name: "Gorak Shep - Sand Flats", location: "Solukhumbu", lat: 27.981, lng: 86.829, heading: 340, short: "At 5,164m, the highest permanent teahouses.", region: 'Everest' },
  { name: "Everest Base Camp - Khumbu Icefall", location: "Solukhumbu", lat: 28.0044, lng: 86.8559, heading: 320, short: "The closest you can get without a permit.", region: 'Everest' },
  { name: "Kala Patthar - Summit View", location: "Solukhumbu", lat: 27.995, lng: 86.828, heading: 340, short: "The ultimate 360 view of Mt. Everest.", region: 'Everest' },
  { name: "Gokyo Lake - Turquoise Gem", location: "Solukhumbu", lat: 27.9542, lng: 86.6946, heading: 180, short: "Glacial waters at high altitude.", region: 'Lakes' },
  { name: "Namche - High Trail View", location: "Solukhumbu", lat: 27.808, lng: 86.715, heading: 45, short: "Looking down at the crescent town.", region: 'Everest' },
  { name: "Phortse Village Vista", location: "Solukhumbu", lat: 27.842, lng: 86.748, heading: 90, short: "The village of expert Sherpa climbers.", region: 'Everest' },
  { name: "Thame Monastery Hill", location: "Solukhumbu", lat: 27.825, lng: 86.65, heading: 270, short: "Oldest monastery in the Khumbu region.", region: 'Everest' },

  // --- MUSTANG ARID BEAUTY (PRECISE) ---
  { name: "Lower Mustang - Marpha Steps", location: "Mustang", lat: 28.7516, lng: 83.6923, heading: 180, short: "White walls and apple orchards.", region: 'Mustang' },
  { name: "Kagbeni - Gateway to Lo", location: "Mustang", lat: 28.8354, lng: 83.7845, heading: 340, short: "Medieval winds in the Kali Gandaki.", region: 'Mustang' },
  { name: "Muktinath - 108 Spouts", location: "Mustang", lat: 28.8166, lng: 83.8711, heading: 90, short: "Sacred fire and water pilgrimage.", region: 'Heritage' },
  { name: "Upper Mustang - Lo Manthang Gate", location: "Mustang", lat: 29.1822, lng: 83.955, heading: 180, short: "Entrance to the forbidden kingdom.", region: 'Mustang' },
  { name: "Jomsom Windy Runway", location: "Mustang", lat: 28.7844, lng: 83.7226, heading: 0, short: "High altitude flight hub.", region: 'Mustang' },
  { name: "Dhakmar - Red Cliff View", location: "Mustang", lat: 28.98, lng: 83.87, heading: 45, short: "Sandstone walls colored by legend.", region: 'Mustang' },
  { name: "Tsarang Monastery Façade", location: "Mustang", lat: 29.09, lng: 83.95, heading: 270, short: "The great red fortress of Upper Mustang.", region: 'Mustang' },

  // --- ANNAPURNA & POKHARA (PRECISE) ---
  { name: "Pokhara - Phewa Lake Barahi", location: "Pokhara", lat: 28.2105, lng: 83.9872, heading: 30, short: "Island temple reflections.", region: 'Lakes' },
  { name: "Sarangkot - Annapurna View", location: "Kaski", lat: 28.2481, lng: 83.9471, heading: 10, short: "A golden sunrise over the peaks.", region: 'Annapurna' },
  { name: "Shanti Stupa - World Peace", location: "Pokhara", lat: 28.1947, lng: 83.9515, heading: 0, short: "Watching over the valley of paradise.", region: 'Annapurna' },
  { name: "Ghandruk - Gurung Heartland", location: "Kaski", lat: 28.3941, lng: 83.8071, heading: 180, short: "Stone houses facing the Fishtail peak.", region: 'Annapurna' },
  { name: "Annapurna Base Camp Sanctuary", location: "Kaski", lat: 28.5303, lng: 83.9398, heading: 340, short: "360 degrees of snow walls.", region: 'Annapurna' },
  { name: "Poon Hill Panorama", location: "Myagdi", lat: 28.3995, lng: 83.711, heading: 330, short: "The legend of the trek.", region: 'Annapurna' },
  { name: "Machhapuchhre Base Camp MBC", location: "Kaski", lat: 28.5155, lng: 83.95, heading: 0, short: "Gazing at the sacred spire.", region: 'Annapurna' },

  // --- FAR WEST & LAKES (PRECISE) ---
  { name: "Rara Lake Shoreline", location: "Mugu", lat: 29.531, lng: 82.08, heading: 90, short: "Nepal's sapphire gem.", region: 'Lakes' },
  { name: "Phoksundo Waterfall view", location: "Dolpa", lat: 29.2, lng: 82.95, heading: 180, short: "The deep blue lake in the karst land.", region: 'Lakes' },
  { name: "Api Nampa Remote Ridge", location: "Darchula", lat: 29.98, lng: 80.95, heading: 45, short: "Unexplored peaks of the far west.", region: 'Far West' },
  { name: "Karnali Bridge - Chisapani", location: "Kailali", lat: 28.6445, lng: 81.2858, heading: 0, short: "Greatest bridge in Nepal.", region: 'Rivers' },

  // --- HERITAGE & LUMBINI (PRECISE) ---
  { name: "Lumbini Maya Devi Garden", location: "Lumbini", lat: 27.4842, lng: 83.2758, heading: 0, short: "The birthplace of Siddhartha.", region: 'Heritage' },
  { name: "Janakpur Janaki Mandir Façade", location: "Janakpur", lat: 26.7329, lng: 85.9261, heading: 45, short: "White marble Mithila art.", region: 'Heritage' },
  { name: "Chitwan Sauraha River Side", location: "Chitwan", lat: 27.575, lng: 84.492, heading: 180, short: "Elephant bathing at sunset.", region: 'Jungle' },
  { name: "Bandipur Main Street View", location: "Tanahun", lat: 27.9376, lng: 84.4164, heading: 145, short: "The heritage hill station.", region: 'Heritage' },
  { name: "Dhulikhel - Old City vista", location: "Kavre", lat: 27.61, lng: 85.55, heading: 90, short: "Historic trade town.", region: 'Heritage' },

  // Expanding to reach 100+ high precision points
  { name: "Kushan - Suspension Bridge", location: "Parbat", lat: 28.2148, lng: 83.6766, heading: 135, short: "World's tallest bungee bridge view.", region: 'Rivers' },
  { name: "Trishuli River Current", location: "Trishuli", lat: 27.82, lng: 84.85, heading: 0, short: "Gateway to rafting adventures.", region: 'Rivers' },
  { name: "Illam Tea Garden Slopes", location: "Illam", lat: 26.85, lng: 88.05, heading: 180, short: "Endless rows of green tea leaves.", region: 'East' },
  { name: "Pathibhara Mandir Summit", location: "Taplejung", lat: 27.42, lng: 87.95, heading: 45, short: "Spiritual peak of the far east.", region: 'Heritage' },
  { name: "Dakshinkali Entrance View", location: "Kathmandu", lat: 27.59, lng: 85.26, heading: 180, short: "Fierce temple in the forest gorge.", region: 'Heritage' },
  { name: "Nagarkot Sunrise Ridge", location: "Bhaktapur", lat: 27.7, lng: 85.52, heading: 10, short: "Mt. Everest from the rim of Kathmandu.", region: 'Annapurna' },
  { name: "Chobhar Gorge Vista", location: "Kathmandu", lat: 27.65, lng: 85.29, heading: 180, short: "Legend of the valley's drainage.", region: 'Rivers' },
  { name: "Tau Daha Lake Path", location: "Chobhar", lat: 27.65, lng: 85.285, heading: 90, short: "Serpent lake in the valley.", region: 'Lakes' },
  { name: "Dakshinkali Forest Road", location: "Pharping", lat: 27.595, lng: 85.265, heading: 0, short: "Into the woods of Pharping.", region: 'Heritage' },
  { name: "Budhanilkantha - Sleeping Vishnu", location: "Kathmandu", lat: 27.7788, lng: 85.3621, heading: 0, short: "Majestic stone deity in water.", region: 'Heritage' },
  { name: "Kirtipur Uma Maheshwora View", location: "Kirtipur", lat: 27.67, lng: 85.28, heading: 45, short: "Ancient city on the ridge.", region: 'Heritage' },
  { name: "Manang Old Settlement", location: "Manang", lat: 28.6631, lng: 84.0253, heading: 270, short: "Stone walls and prayer flags.", region: 'Mustang' },
  { name: "Thorong Phedi Base Cabin", location: "Manang", lat: 28.78, lng: 83.95, heading: 120, short: "Preparing for the pass.", region: 'Mustang' },
  { name: "Upper Mustang - Syangboche", location: "Mustang", lat: 28.99, lng: 83.8, heading: 120, short: "Across the vertical terrain.", region: 'Mustang' },
  { name: "Upper Mustang - Gami Village", location: "Mustang", lat: 29.02, lng: 83.85, heading: 45, short: "Gazing over the valley.", region: 'Mustang' },
  { name: "Phortse - Trekker Path", location: "Solukhumbu", lat: 27.842, lng: 86.748, heading: 180, short: "Steep climbs and high thrills.", region: 'Everest' },
  { name: "Pangboche - Lower Settlement", location: "Solukhumbu", lat: 27.857, lng: 86.791, heading: 270, short: "Oldest Sherpa history.", region: 'Everest' },
  { name: "Duglha - Memorial Lookout", location: "Solukhumbu", lat: 27.924, lng: 86.819, heading: 0, short: "Remembering the fallen climbers.", region: 'Everest' },
  { name: "Rara Lake West Shore", location: "Mugu", lat: 29.529, lng: 82.079, heading: 90, short: "Pure high altitude mirror.", region: 'Lakes' },
  { name: "Janakpur - Ganga Sagar Pond", location: "Janakpur", lat: 26.73, lng: 85.93, heading: 180, short: "Holy waters of Mithila.", region: 'Heritage' },
  { name: "Barda National Park Entrance", location: "Bardiya", lat: 28.45, lng: 81.25, heading: 0, short: "Deep in the tiger land.", region: 'Jungle' },
  { name: "Pokhara Lakeside Viewpoint", location: "Kaski", lat: 28.21, lng: 83.98, heading: 270, short: "Life on the water's edge.", region: 'Lakes' },
  { name: "Tengboche Main Entrance", location: "Solukhumbu", lat: 27.835, lng: 86.76, heading: 0, short: "Spirit of the Khumbu.", region: 'Heritage' },
  { name: "Thame - Hillary Bridge Area", location: "Solukhumbu", lat: 27.78, lng: 86.71, heading: 45, short: "Crossing the deep gorge.", region: 'Rivers' },
  { name: "Namche - Bazar Steps", location: "Solukhumbu", lat: 27.805, lng: 86.711, heading: 90, short: "A climb within the city.", region: 'Everest' },
  { name: "Everest Base Camp Marker", location: "Solukhumbu", lat: 28.004, lng: 86.856, heading: 320, short: "Touch the edge of the world.", region: 'Everest' },
  { name: "Tilicho Lake Glacier View", location: "Manang", lat: 28.68, lng: 83.85, heading: 0, short: "Ice and blue as far as eyes see.", region: 'Lakes' },
  { name: "Muktinath Temple Approach", location: "Mustang", lat: 28.816, lng: 83.871, heading: 90, short: "Holy bells of Mustang.", region: 'Heritage' },
  { name: "Sarangkot Lower Lookout", location: "Pokhara", lat: 28.245, lng: 83.945, heading: 10, short: "Annapurna range floating.", region: 'Annapurna' },
  { name: "Ghorepani Main Crossing", location: "Myagdi", lat: 28.4, lng: 83.7, heading: 180, short: "Teahouses in the high hills.", region: 'Annapurna' },
  { name: "Bhaktapur Siddha Pokhari", location: "Bhaktapur", lat: 27.675, lng: 85.42, heading: 90, short: "Massive ancient pond.", region: 'Lakes' },
  { name: "Dharan Clock Tower Vista", location: "Sunsari", lat: 26.81, lng: 87.27, heading: 0, short: "The eastern pulse.", region: 'East' },
  { name: "Bhedetar View Top", location: "Dhankuta", lat: 26.85, lng: 87.3, heading: 320, short: "Clouds under your feet.", region: 'East' },
  { name: "Patan Backalley Heritage", location: "Lalitpur", lat: 27.67, lng: 85.32, heading: 0, short: "Stone craft in every corner.", region: 'Heritage' },
  { name: "Boudha - Kora Path", location: "Kathmandu", lat: 27.721, lng: 85.361, heading: 270, short: "The spin of prayer wheels.", region: 'Heritage' },
  { name: "Swayambhu - Peace Park", location: "Kathmandu", lat: 27.715, lng: 85.291, heading: 45, short: "Serene gardens below the hill.", region: 'Heritage' },
  { name: "Thamel Mandala Street", location: "Kathmandu", lat: 27.715, lng: 85.312, heading: 0, short: "Tourist haven in the capital.", region: 'Kathmandu' },
  { name: "Garden of Dreams Entrance", location: "Kathmandu", lat: 27.714, lng: 85.315, heading: 45, short: "Rana period masterpiece.", region: 'Heritage' },
  { name: "Janakpur - Vivah Mandap", location: "Janakpur", lat: 26.733, lng: 85.926, heading: 180, short: "The divine marriage palace.", region: 'Heritage' }
];
