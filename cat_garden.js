/**
 * ============================================================================
 * CAT CARE SIMULATOR & STORYBOOK — SYMA'S PINWHEEL CAT GARDEN
 * ============================================================================
 * "Ten Little Souls, Ten Stories, One Place to Call Home."
 *
 * Features:
 * - 10 complete, emotionally varied Background Stories (Bab 1 - Bab 10).
 * - Strict 5-Stage Sequential Journey per cat:
 *     1. Discovery -> 2. Getting to Know Each Other -> 3. Building Trust
 *     -> 4. Adoption -> 5. Naming Moment (Syma chooses custom name)
 * - Next cat unlocks ONLY after previous cat finishes Adoption & Naming Moment.
 * - Role-based Access Control:
 *     - Visitors (all 8 OLU characters): Read-only view of unlocked stories,
 *       adopted cats, names, profiles & memories.
 *     - Syma only (UID Euc0JLt3kWMveUEIjBwXHfOfvQD3): Can advance story stages,
 *       adopt, name/rename cats, perform 8 care activities & claim daily quests.
 * - Cloud Firestore persistence via universe_states/{uid}.elements.cat_garden
 *   (validated by firestore.rules) + localStorage offline cache.
 * ============================================================================
 */

import {
  auth,
  getVerifiedCharacterKey,
  dbFetchUniverseState,
  dbSaveUniverseState
} from './firebase.js';
import {
  getCurrentUniverseState,
  updateElementState,
  flushPendingUniverseSave,
  onUniverseStateChange
} from './universe_state.js';

// Canonical Syma UID
export const SYMA_UID = 'Euc0JLt3kWMveUEIjBwXHfOfvQD3';

// 5-Stage Story Journey Steps
export const JOURNEY_STAGE_DEFS = [
  { step: 1, key: 'discovery', label: 'Discovery', badge: '🌿' },
  { step: 2, key: 'getting_to_know', label: 'Getting to Know Each Other', badge: '🐾' },
  { step: 3, key: 'building_trust', label: 'Building Trust', badge: '💫' },
  { step: 4, key: 'adoption', label: 'Adoption', badge: '🏡' },
  { step: 5, key: 'naming', label: 'Naming Moment', badge: '🏷️' }
];

// 10 Unique Cat Definitions & Complete Background Stories
export const CAT_ROSTER_DEFS = [
  {
    id: 1,
    chapterLabel: 'Bab 1',
    storyTitle: 'The Little Visitor',
    epithet: 'Tamu Kecil di Tengah Hujan',
    breedName: 'White Kitsune Sacred Kitten',
    localBreed: 'Kucing Siluman Rubah Putih Suci',
    furTheme: 'Snow White & Lavender Frost',
    icon: '🌧️',
    colorHex: '#ffffff',
    accentHex: '#d8b4fe',
    eyeColor: '#a855f7',
    personality: 'Lembut, Rindu Kehangatan & Peka pada Suara Hujan',
    personalityDesc: 'Lembut dan sangat manja begitu merasa aman, tetapi gelisah ketika mendung turun. Kebiasaannya menyelipkan hidung ke lipatan selimut atau syal hangat serta menempelkan telinga ke jendela saat rintik hujan terdengar.',
    favoriteActivity: 'pet',
    favoriteToy: 'Selimut Sutra Lavender ☁️',
    favoriteFood: 'Kaldu Ikan Karper Hangat 🌙',
    story: {
      background: 'Anak kucing ini terlahir di bawah kolong perahu tua milik koloni kecil bersama induk dan dua saudaranya di tepi kanal luar lembah. Suatu malam, hujan badai musim semi turun tiba-tiba dengan arus deras; kotak kayu tempat induknya menyembunyikan anak-anaknya hanyut terbawa luapan air saat induknya mencari makan. Ia bukan dibuang—ia terlepas dari kehangatan keluarganya karena alam yang tak terduga.',
      shapingEvent: 'Terombang-ambing sendirian di tengah suara guntur membuat suara air deras selalu terasa menakutkan baginya, sekaligus menumbuhkan kerinduan besar terhadap pelukan dan detak jantung yang tenang.',
      habits: 'Sangat menyukai pelukan kain lembut. Setiap kali rintik hujan menyentuh atap kayu, ia akan menyelipkan hidungnya ke lipatan kain syal atau selimut hangat dan menempelkan telinganya ke kaca jendela.',
      discoveryMoment: 'Di suatu petang berhujan di pelataran gerbang kayu PINWHEEL, Syma mendengar cicit pelan mirip serangga dari balik pot teratai yang terbalik. Saat Syma membungkuk membawa payung kertas lavender, anak kucing mungil berbulu basah itu menggigil memeluk pangkal lentera batu.',
      whyHomeNeeded: 'Kanal asalnya jauh dan terputus badai; terlalu kecil untuk bertahan sendirian tanpa induknya, ia membutuhkan tangan yang mau menggantikan pelukan hangat yang hilang malam itu.',
      trustJourney: 'Awalnya ia hanya berani mendekat sejauh bayangan payung Syma. Ketika Syma mengeringkan tubuhnya dengan handuk hangat perlahan tanpa terburu-buru dan tetap duduk menjaganya ketika hujan kembali turun malam ketiga, ketegangannya pun mencair.',
      adoptionScene: 'Hujan baru saja reda menyisakan wangi tanah basah dan kelopak sakura. Syma membentangkan selimut kecil di pintu Cat Garden. Anak kucing itu berhenti sejenak menoleh ke jalan hujan di luar, lalu menyusup erat ke lengan Syma sambil mendengkur panjang untuk pertama kalinya.',
      closingQuote: 'Hujan membawamu kemari sebagai tamu kecil yang tersesat, namun sejak malam ini, seluruh atap di taman ini dibangun agar kamu tak perlu lagi kehujanan sendirian.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Cicit di Balik Pot Teratai',
          narrative: 'Di tengah petang berhujan di pelataran gerbang PINWHEEL, seekor anak kucing basah menggigil memeluk pangkal lentera batu. Ia tersapu arus badai dari tepi kanal jauh.',
          missionTitle: 'Misi: Payungi & Keringkan Tamu Kecil',
          missionHint: 'Lindungi tubuh mungilnya dari hujan lalu usap perlahan dengan handuk hangat agar ia tidak menggigil lagi.',
          actionLabel: '☂️ Payungi & Hangatkan dengan Handuk'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Takut pada Guntur',
          narrative: 'Setiap kali titik air mengenai kaca, telinganya menempel gelisah dan hidungnya bersembunyi di lipatan kain. Ia hanya mencari satu rasa: hangat yang tidak menghilang.',
          missionTitle: 'Misi: Sajikan Kaldu Hangat & Selimut',
          missionHint: 'Berikan semangkuk kaldu ikan hangat dan amati kebiasaannya memeluk lipatan kain.',
          actionLabel: '🍲 Sajikan Kaldu Hangat & Kain Lembut'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Malam Hujan Ketiga',
          narrative: 'Ketika gerimis malam kembali turun, Syma tidak pergi. Syma duduk tenang menemaninya di teras sampai degup jantung kecilnya berirama pelan.',
          missionTitle: 'Misi: Temani di Bawah Payung & Lentera',
          missionHint: 'Duduklah menemaninya dengan sabar selama hujan turun agar ia tahu hujan bukan lagi tanda perpisahan.',
          actionLabel: '🕯️ Temani Duduk Tenang Saat Hujan'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Melintasi Ambang Cat Garden',
          narrative: 'Saat Syma membentangkan selimut bermotif sakura di pintu taman, ia menoleh ke jalan luar sekali lagi lalu melangkah masuk memeluk lengan Syma dengan dengkur panjang.',
          missionTitle: 'Misi: Sambut Resmi ke Cat Garden',
          missionHint: 'Resmikan kehadirannya sebagai penghuni pertama taman suci Syma.',
          actionLabel: '🏡 Resmikan Adopsi ke Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Bisikan Nama Pertama',
          narrative: 'Malam itu ia bukan lagi "tamu kecil yang hanyut oleh hujan". Kini Syma bebas membisikkan nama pilihannya sendiri sebagai awal hidup baru.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Pilih dan simpan nama unik untuk kucing pertamamu sekaligus membuka kisah Kucing #2.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Meww... perut mungilku dingin dan berbunyi lapar... 🐟',
      thirsty: 'Nyan... ingin seteguk air embun hangat... 💧',
      sleepy: 'Rintik hujan pelan... boleh aku meringkuk di selimutmu? 💤',
      dirty: 'Bulu putihku masih basah tanah hujan, tolong lap pelan yaa ✨',
      happy: 'Purrr... atap taman ini hangat sekali bersamamu, Syma! 💖',
      idle: 'Menyelipkan hidung ke lipatan selimut sambil mendengarkan angin.'
    }
  },
  {
    id: 2,
    chapterLabel: 'Bab 2',
    storyTitle: 'The One Who Waited',
    epithet: 'Ia yang Terlalu Lama Menunggu',
    breedName: 'Celestial Russian Blue',
    localBreed: 'Kucing Biru Langit Malam',
    furTheme: 'Slate Blue & Star Silver',
    icon: '⚓',
    colorHex: '#94a3b8',
    accentHex: '#38bdf8',
    eyeColor: '#f59e0b',
    personality: 'Tenang, Setia & Bermata Senja',
    personalityDesc: 'Bermartabat namun menyimpan sorot rindu mendalam. Setiap menjelang senja ia duduk tegak menghadap ujung jembatan atau permukaan air, memiringkan kepala setiap kali riak air bergetar.',
    favoriteActivity: 'feed',
    favoriteToy: 'Kincir Angin Kertas Kecil 🎐',
    favoriteFood: 'Ikan Karper Segar Senja 🌙',
    story: {
      background: 'Bertahun-tahun ia menemani seorang nelayan paruh baya di dermaga kayu sebelah selatan. Ketika kesehatan sang nelayan memburuk dan ia harus dirawat keluarganya di kota jauh, ia menitipkannya pada pemilik kedai dekat pelabuhan dengan hati berat. Namun si kucing tak mengerti arti jarak—setiap pintu kedai terbuka, ia selalu berlari pulang ke ujung dermaga menunggu perahu tuannya bersandar.',
      shapingEvent: 'Musim berganti sementara perahu itu tak pernah merapat lagi. Kebiasaan menunggu menjadikannya setia secara sunyi namun takut beranjak jauh karena khawatir tuannya tidak menemukannya.',
      habits: 'Setiap senja ia duduk tegak menghadap permukaan air atau ujung jembatan merah, memiringkan kepala tiap kali bayangan air bergetar.',
      discoveryMoment: 'Saat menyusuri tepi danau teratai menuju dermaga tua PINWHEEL, Syma melihat siluet kucing duduk mematung di ujung papan lapuk di bawah sinar bulan—tak bergerak bahkan saat gerimis turun.',
      whyHomeNeeded: 'Pemilik kedai sudah berpindah, dermaga tua hendak dibongkar, dan kesetiaannya pada bayangan masa lalu mulai melemahkan tubuhnya karena sering lupa makan.',
      trustJourney: 'Syma tidak menariknya pergi dari dermaga. Hari pertama Syma hanya duduk di sampingnya memandang air dan menaruh ikan segar tanpa memaksa. Perlahan ia menyadari Syma bukan datang untuk menghapus kenangannya, melainkan menemani sepinya.',
      adoptionScene: 'Saat Syma menggantung kincir angin kertas di dekat kolam Cat Garden dan angin memutarnya pelan, kucing itu menoleh lama ke dermaga kosong, lalu menempelkan dahinya ke telapak tangan Syma dan menyeberangi jembatan taman menuju rumah barunya.',
      closingQuote: 'Kesetiaanmu telah menjagamu melewati ratusan senja; kini giliran taman ini yang setia menunggumu pulang setiap hari.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Siluet di Ujung Dermaga',
          narrative: 'Di atas papan kayu dermaga tua yang berkabut, ia duduk tegak menghadap air seakan masih menghitung hari kepulangan sebuah perahu.',
          missionTitle: 'Misi: Temani di Ujung Dermaga Senja',
          missionHint: 'Jangan menariknya pergi—duduklah tenang di sisinya memandang riak air agar ia tahu kamu menghargai penantiannya.',
          actionLabel: '⚓ Duduk Menemani di Tepi Dermaga'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Penjaga Senja',
          narrative: 'Ia hampir selalu melewatkan makan demi berjaga sebelum matahari tenggelam. Hanya ikan segar hangat tepat sebelum senja yang membuatnya menoleh.',
          missionTitle: 'Misi: Bawakan Ikan Segar Sebelum Senja',
          missionHint: 'Hidangkan ikan karper hangat di dekatnya agar kekuatannya perlahan pulih.',
          actionLabel: '🐟 Sajikan Ikan Segar Menjelang Senja'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Lentera & Kincir Pelabuhan',
          narrative: 'Syma membawa bantal duduk serta lentera kecil ke tepian dermaga. Malam demi malam ia mulai bergeser mendekat hingga duduk menyentuh bahu Syma.',
          missionTitle: 'Misi: Nyalakan Lentera di Sampingnya',
          missionHint: 'Biarkan ia memilih mendekat ke lentera hangat milik Syma saat kabut malam turun.',
          actionLabel: '🏮 Nyalakan Lentera & Beri Ruang Nyaman'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Pelabuhan Baru di Cat Garden',
          narrative: 'Menatap kincir kertas yang berputar pelan di tepi kolam Cat Garden, ia menempelkan dahinya ke tangan Syma lalu melangkah melintasi jembatan menuju rumah barunya.',
          missionTitle: 'Misi: Pandu Menyeberangi Jembatan Taman',
          missionHint: 'Ajak sang penjaga dermaga melangkah masuk menuju taman yang kini menunggunya pulang.',
          actionLabel: '🏡 Sambut Sang Penjaga ke Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Akhir Sebuah Penantian',
          narrative: 'Penantian panjang di dermaga sunyi kini berganti janji baru. Saatnya Syma memberinya nama yang memanggilnya pulang.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Namai kucing keduamu untuk membuka kisah Kucing #3.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Mrrr... bau ikan segar itu mengingatkan aku pada sore di dermaga... 🐟',
      thirsty: 'Air kolam yang tenang membuat hati lebih sejuk... 💧',
      sleepy: 'Bolehkah aku tidur sambil tetap melihat riak air dari jauh? 🌙',
      dirty: 'Kabut danau menempel di bulu perakkanku, tolong bersihkan perlahan ✨',
      happy: 'Kini aku punya tempat tujuan setiap kali aku menoleh kembali. 💙',
      idle: 'Duduk tegak memandang permukaan air yang memantulkan sinar rembulan.'
    }
  },
  {
    id: 3,
    chapterLabel: 'Bab 3',
    storyTitle: "A Home That Wasn't Home",
    epithet: 'Si Penghuni Persinggahan',
    breedName: 'Calico Sakura Blossom',
    localBreed: 'Kucing Belang Tiga Kelopak',
    furTheme: 'Peach, Cream & Midnight Ink',
    icon: '🧳',
    colorHex: '#fed7aa',
    accentHex: '#fb7185',
    eyeColor: '#10b981',
    personality: 'Sopan, Mudah Menyesuaikan Diri namun Takut Terikat',
    personalityDesc: 'Ramah di permukaan dan sopan menyapa semua orang, namun tidur di sudut pintu atau dekat kotak/tas karena selalu bersiap ditinggalkan esok pagi. Jarang membongkar mainan jauh dari pintu.',
    favoriteActivity: 'sleep',
    favoriteToy: 'Bantal Nama Permanen Taman 🌸',
    favoriteFood: 'Ikan Koi Emas Berkilau ✨',
    story: {
      background: 'Ia tumbuh besar di sebuah rumah singgah persimpangan jalan tempat pengelana dan pekerja musiman silih berganti menginap. Semua tamu senang mengelusnya sebentar dan memujinya, lalu pergi esok paginya bersama koper mereka. Ketika rumah singgah itu ditutup, tak ada satu pun mantan tamu yang merasa dirinya bagian dari keluarga mereka.',
      shapingEvent: 'Memiliki ratusan kenalan namun nol rumah membuatnya menjaga jarak emosional; ia selalu menyiapkan diri bahwa esok pagi ia harus pindah lagi.',
      habits: 'Selalu meringkuk di sudut pintu masuk atau di atas kardus/tas dan langsung terbangun saat ada suara langkah kaki menjauh, lalu merapikan sendiri mainannya ke satu sudut.',
      discoveryMoment: 'Syma menemukannya duduk sopan di depan beranda PINWHEEL dekat tumpukan kardus kiriman bunga kering. Ia mengibaskan ekor pelan seolah menyapa tamu lalu mundur berjaga di tepi kotak.',
      whyHomeNeeded: 'Terlalu lelah hidup dari satu beranda sementara ke beranda lain; ia membutuhkan tempat yang tidak memandangnya sebagai selingan di antara perjalanan.',
      trustJourney: 'Setelah melihatnya selalu menumpuk mainan ke sudut pintu seakan siap pergi, Syma meletakkan mangkuk dan bantal kayu permanen di tengah taman dan menyapanya di titik yang sama setiap pagi, siang, dan malam.',
      adoptionScene: 'Ketika Syma menaruh mangkuk keramik tepat di tengah padang bunga, kucing itu memandangi bantal kayu itu lama. Pelan, ia mendorong bolanya jauh dari sudut pintu ke tengah taman dan merebahkan tubuh dengan kaki terjulur santai di sisi kaki Syma.',
      closingQuote: 'Di tempat lain, kamu hanyalah persinggahan di antara dua perjalanan; di sini, namamu tertulis bukan di pintu keluar, melainkan di tengah taman yang tak akan pernah menutup pintunya bagimu.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Sopan di Samping Kardus Beranda',
          narrative: 'Di depan tangga beranda PINWHEEL, ia duduk sopan di samping tumpukan kardus kosong—ramah menyapa, namun selalu berjaga di dekat jalan keluar.',
          missionTitle: 'Misi: Sapa Tamu Beranda Tanpa Mendesaknya',
          missionHint: 'Berikan sapaan hangat dan biarkan ia tahu ia diundang masuk lebih dalam dari sekadar beranda.',
          actionLabel: '🧳 Sapa Lembut di Tepi Kardus Beranda'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Mengapa Selalu Merapikan Mainan?',
          narrative: 'Setiap kali selesai bermain, ia mengembalikan bolanya ke sudut pintu seolah harus berkemas sebelum fajar.',
          missionTitle: 'Misi: Amati Kebiasaannya di Dekat Pintu',
          missionHint: 'Berikan camilan di tengah ruangan dan lihat ia perlahan berani menjauh selangkah dari pintu keluar.',
          actionLabel: '🍘 Beri Camilan di Tengah Ruang Taman'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Bantal yang Tak Pernah Dilipat',
          narrative: 'Syma meletakkan bantal kayu permanen yang berat di tengah taman serta selalu kembali menemuinya di jam yang sama setiap hari.',
          missionTitle: 'Misi: Siapkan Tempat Tidur Permanen',
          missionHint: 'Buktikan bahwa Syma tidak akan pergi bersama koper di pagi hari.',
          actionLabel: '🛏️ Siapkan Bantal Kayu Permanen di Taman'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Menjauh dari Sudut Pintu',
          narrative: 'Ia mendorong bola benangnya menjauh dari sudut pintu keluar ke tengah taman bunga, lalu merebahkan tubuhnya sepenuhnya tanpa bersiaga lagi.',
          missionTitle: 'Misi: Resmikan Rumah Selamanya',
          missionHint: 'Resmikan ikatan bahwa ia tak lagi menjadi sekadar persinggahan.',
          actionLabel: '🏡 Resmikan Adopsi di Tengah Taman'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Nama di Papan Taman',
          narrative: 'Tidak ada lagi koper di pagi hari. Syma mengukir nama pilihannya di samping bantal permanennya.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Berikan nama indah untuk membuka kisah Kucing #4.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Bolehkah aku makan porsi penuh hari ini... tidak perlu buru-buru pergi kan? 🌸',
      thirsty: 'Airnya jernih sekali... terima kasih sudah menyisakannya untukku 💧',
      sleepy: 'Untuk pertama kalinya aku ingin tidur lelap jauh dari pintu keluar... 😴',
      dirty: 'Bulu belang tigaku sudah tak berdebu jalanan lagi! ✨',
      happy: 'Bantal ini benar-benar milikku setiap hari kan, Syma? 💕',
      idle: 'Meregangkan keempat kaki dengan tenang di tengah hamparan bunga.'
    }
  },
  {
    id: 4,
    chapterLabel: 'Bab 4',
    storyTitle: 'The Quiet One',
    epithet: 'Jiwa Sunyi di Balik Lavender',
    breedName: 'Midnight Obsidian Panther',
    localBreed: 'Kucing Hitam Bertabur Bintang',
    furTheme: 'Obsidian Velvet & Purple Star Dust',
    icon: '🌿',
    colorHex: '#1e1b4b',
    accentHex: '#c084fc',
    eyeColor: '#e2e8f0',
    personality: 'Sangat Pemalu, Peka Kebisingan & Penikmat Keheningan',
    personalityDesc: 'Nyaris tak pernah mengeong keras (*silent meow*), berjalan sepelan bayangan daun, suka bersembunyi di balik pot herbal atau lavender, dan baru menampakkan ujung hidungnya saat suasana sunyi.',
    favoriteActivity: 'pet',
    favoriteToy: 'Bantal Aroma Lavender 🌿',
    favoriteFood: 'Ikan Sisik Naga Violet 💜',
    story: {
      background: 'Terlahir sebagai anak kucing bertubuh paling kecil di pasar bunga kota bawah yang penuh teriakan pedagang dan langkah tergesa-gesa. Karena pendengarannya sangat tajam, suara gaduh membuat tubuhnya gemetar sesak. Ia belajar menyelamatkan diri ke balik celah pot herbal yang sunyi dan menelan suaranya sendiri agar tak menarik perhatian siapa pun.',
      shapingEvent: 'Dunia luar yang bising membuatnya mengasosiasikan gerakan cepat serta suara keras sebagai ancaman, sekaligus membuatnya jatuh cinta pada wangi daun teh dan keheningan malam.',
      habits: 'Membuka mulut mengeong tanpa suara (*silent meow*), berjalan tanpa jejak bunyi, dan memilih tidur di tengah rimbun lavender.',
      discoveryMoment: 'Pada pagi berkabut di dekat taman belakang Cat Garden, Syma melihat pucuk daun mint bergoyang tanpa angin. Saat merunduk tanpa suara, sepasang mata pucat mengintip dari balik rimbun daun paku dan pot lavender.',
      whyHomeNeeded: 'Pasar kota bawah semakin gaduh dan pot tempat sembunyinya dipindahkan; ia terlalu rapuh untuk hidup di jalan bising dan sangat membutuhkan ruang tenang seperti taman PINWHEEL.',
      trustJourney: 'Syma belajar berkomunikasi dalam kesunyian: duduk menyamping tanpa memanggil keras, tanpa mengulurkan tangan dari atas kepala, sambil membaca tenang hingga jarak di antara mereka menyusut sejengkal demi sejengkal.',
      adoptionScene: 'Di sore hening ketika kelopak sakura jatuh tanpa suara, ia melangkah penuh keluar dari balik dedaunan, meletakkan dua cakar depannya di lutut Syma, lalu mengeluarkan satu suara mengeong kecil yang jernih—suara pertamanya yang tak lagi ia sembunyikan.',
      closingQuote: 'Kamu tidak perlu berteriak untuk didengar di sini; bahkan bisikanmu yang paling pelan pun sudah cukup untuk membuat seluruh taman ini menoleh padamu dengan kasih.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Mata Pucat di Balik Rumpun Lavender',
          narrative: 'Daun mint bergoyang tanpa angin. Di balik rimbun lavender taman belakang, seekor kucing kecil membeku seperti patung agar tidak terdeteksi suara keras.',
          missionTitle: 'Misi: Merunduk Pelan Tanpa Suara',
          missionHint: 'Jangan mengagetkannya—duduklah tenang agak menyamping agar ia tahu keberadaanmu tidak mengancam.',
          actionLabel: '🌿 Duduk Sunyi Memberi Ruang Aman'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Bahasa Tanpa Bunyi',
          narrative: 'Mulut kecilnya membuka namun hanya keluar embusan pelan—*silent meow*. Ia hanya berani makan saat suasana sekitar benar-benar tenang.',
          missionTitle: 'Misi: Letakkan Makanan di Sudut Teduh',
          missionHint: 'Taruh hidangan di balik rimbun bunga ungu dengan langkah perlahan dan tenang.',
          actionLabel: '💜 Letakkan Sajian di Balik Lavender'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Sejengkal Demi Sejengkal',
          narrative: 'Tanpa paksaan, Syma menunggu di hamparan rumput sampai si pemalu sendiri yang melangkah mencium ujung jemari Syma.',
          missionTitle: 'Misi: Ulurkan Jemari Diam Tanpa Menyentuh Paksa',
          missionHint: 'Biarkan ia memilih mendekat dengan kecepatannya sendiri.',
          actionLabel: '🤍 Julurkan Tangan Diam & Sabar'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Suara Pertama yang Jernih',
          narrative: 'Keluar seluruhnya dari balik daun, ia menaruh dua cakar depannya di lutut Syma dan mengeong kecil jernih untuk pertama kali.',
          missionTitle: 'Misi: Sambut Si Jiwa Sunyi',
          missionHint: 'Resmikan sudut lavender Cat Garden sebagai tempat paling aman miliknya.',
          actionLabel: '🏡 Resmikan Adopsi ke Sudut Lavender'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Bisikan Nama Paling Lembut',
          narrative: 'Suaranya tidak perlu bersembunyi lagi. Syma membisikkan nama pilihannya agar hanya mereka berdua yang mendengarnya.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Simpan nama pilihanmu untuk membuka kisah Kucing #5.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: '...mew (bisikan nyaris tak terdengar sambil melirik mangkuk) 🐾',
      thirsty: 'Menyesap air embun sunyi dengan sangat hati-hati... 💧',
      sleepy: 'Wangi lavender membuat hatiku berhenti berdebar takut... 🌌',
      dirty: 'Usap pelan saja ya... tanganku masih suka gemetar jika tiba-tiba ✨',
      happy: 'Menempelkan pipi hangatnya ke jari Syma tanpa sepatah suara pun. 🤍',
      idle: 'Duduk anggun di balik kelopak ungu menatap bulan tanpa bersuara.'
    }
  },
  {
    id: 5,
    chapterLabel: 'Bab 5',
    storyTitle: 'The Forgotten Collar',
    epithet: 'Pemilik Kalung Kain Usang',
    breedName: 'Golden Sunrise Tabby',
    localBreed: 'Kucing Belang Emas Fajar',
    furTheme: 'Honey Gold & Warm Amber Stripes',
    icon: '🎐',
    colorHex: '#f59e0b',
    accentHex: '#fef3c7',
    eyeColor: '#d97706',
    personality: 'Peka Suara Halus, Protektif pada Kenangan Lama',
    personalityDesc: 'Suka menatap kincir angin atau benda berputar, namun cemas bila lehernya disentuh mendadak karena takut kalung kain tua bersulam emas—satu-satunya pengingat tuannya—diambil paksa.',
    favoriteActivity: 'play',
    favoriteToy: 'Kincir Angin Kuningan Mini 🎐',
    favoriteFood: 'Karper Panggang Madu 🍯',
    story: {
      background: 'Ia pernah hidup di bengkel kayu seorang perajin jam tua dan mainan kincir angin keliling yang menyematkan kalung kain pucat bersulam benang emas dan lonceng perak kecil di lehernya. Suatu malam kebakaran lentera melalap bengkel kayu; sang perajin membuka jendela agar ia selamat melompat keluar, namun kepulan asap memisahkan mereka di jalan berbatu hingga perajin itu dibawa pindah keluar desa.',
      shapingEvent: 'Bandul loncengnya patah terbentur batu malam itu sehingga tak berbunyi lagi, menyisakan kalung kain pudar yang sedikit kebesaran sebagai satu-satunya bukti ia pernah sangat disayangi.',
      habits: 'Langsung menoleh tajam saat mendengar putaran kincir angin atau gemerincing halus, dan sangat menjaga kalung lamanya agar tidak lepas.',
      discoveryMoment: 'Syma menemukannya duduk diam di bawah tiang Observatory yang memutar baling-baling kuningan kecil. Angin berhembus pelan, dan di lehernya tampak kalung kain usang bersulam emas dengan lonceng bisu.',
      whyHomeNeeded: 'Kalung yang memudar hampir tersangkut ranting jalanan dan tubuhnya kurus mencari aroma kayu bengkel lama; ia butuh rumah yang mau menjaga kenangan lamanya tanpa menghapus masa lalunya.',
      trustJourney: 'Alih-alih memotong kalung usang tersebut, Syma membersihkan kainnya pelan-pelan, merapikan benang yang lepas dengan benang lavender halus, serta menggantungkan lonceng kayu kecil baru di sisi lonceng lamanya.',
      adoptionScene: 'Ketika kalung yang sudah bersih dan tetap menyimpan sulaman emas lamanya terpasang kembali di lehernya dengan denting baru yang merdu, si kucing memejamkan mata mendengar bunyi yang lama hilang itu—seolah masa lalu dan masa depannya akhirnya berdamai.',
      closingQuote: 'Kenangan lama tak perlu dilupakan untuk memulai hidup baru; biarkan kalung ini terus menceritakan betapa berharganya dirimu, dulu, kini, dan selamanya di sini.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Mendongak di Bawah Kincir Observatory',
          narrative: 'Di bawah baling-baling kuningan yang berputar pelan, seekor kucing bermata kuning keemasan mengenakan kalung kain pudar dengan lonceng tanpa suara.',
          missionTitle: 'Misi: Putar Kincir Mini untuk Menyapa',
          missionHint: 'Gerakkan mainan kincir pelan di dekatnya agar perhatiannya tertuju pada niat baikmu.',
          actionLabel: '🎐 Putar Kincir Mini dengan Lembut'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Penjaga Kenangan Leher',
          narrative: 'Ia menghindar gugup setiap jari mendekati leher—bukan karena galak, melainkan takut kalung terakhir dari perajin tuanya dibuang.',
          missionTitle: 'Misi: Yakinkan Bahwa Kalungnya Aman',
          missionHint: 'Sajikan makanan hangat lalu biarkan ia terbiasa melihat tanganmu hanya membelai punggung tanpa melepas paksa kalungnya.',
          actionLabel: '🍯 Beri Makan & Belaian Punggung Aman'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Merawat Sulaman Lama',
          narrative: 'Dengan sabar Syma membersihkan noda jelaga di kain kalungnya menggunakan kapas lembap dan menyelamatkan benang emas yang hampir putus.',
          missionTitle: 'Misi: Bersihkan & Perbaiki Kalung Lamanya',
          missionHint: 'Rawat kalung tuanya tanpa membuang identitas aslinya agar ia percaya masa lalunya dihormati.',
          actionLabel: '🧵 Bersihkan & Perbaiki Sulaman Kalung'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Denting Baru yang Berdamai',
          narrative: 'Lonceng kayu kecil Cat Garden terpasang berdampingan dengan sulaman lama. Saat berdenting pelan, ia memejamkan mata dan menyandarkan dahinya di telapak tangan Syma.',
          missionTitle: 'Misi: Pasangkan Lonceng Taman & Resmikan Rumah',
          missionHint: 'Sematkan identitas Cat Garden berdampingan dengan kenangan masa lalunya.',
          actionLabel: '🏡 Sematkan Lonceng Baru & Adopsi'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Ukiran Nama di Kalung Baru',
          narrative: 'Sulaman lama dan denting baru kini menyatu sempurna. Syma menuliskan nama barunya pada tag kecil kalung tersebut.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Tuliskan nama pilihan Syma dan buka kisah Kucing #6.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Aroma hangat ini mengingatkan aku pada kue hangat di bengkel dulu... 🍖',
      thirsty: 'Air sejuk membersihkan tenggorokanku yang sempat kering oleh asap lama 💧',
      sleepy: 'Denting lonceng kecilmu merdu sekali sebagai pengantar tidur... 💤',
      dirty: 'Tolong jaga kalungku saat menyisir ya, ini sangat berharga bagiku ✨',
      happy: 'Masa laluku masih bersamaku, dan masa depanku bersamamu, Syma! 🎐',
      idle: 'Mendongak tenang memperhatikan baling-baling kincir taman berputar.'
    }
  },
  {
    id: 6,
    chapterLabel: 'Bab 6',
    storyTitle: 'The Last Piece of Warmth',
    epithet: 'Pencari Bara Kehangatan',
    breedName: 'Cloud Fluff Ragdoll',
    localBreed: 'Kucing Awan Berbulu Lebat',
    furTheme: 'Creamy Pearl & Lilac Frosting',
    icon: '🕯️',
    colorHex: '#f8fafc',
    accentHex: '#c084fc',
    eyeColor: '#0284c7',
    personality: 'Lembut, Pencinta Kehangatan & Takut Dingin Berpisah',
    personalityDesc: 'Sering meringkuk rapat seperti bola awan dan selalu menyentuhkan satu cakar depannya ke cahaya lentera atau matahari pagi untuk memastikan kehangatannya nyata dan tidak padam.',
    favoriteActivity: 'brush',
    favoriteToy: 'Potongan Kain Wol Hangat 🧶',
    favoriteFood: 'Puding Ikan Susu Hangat 🍮',
    story: {
      background: 'Dahulu ia tinggal di belakang tungku pemanggangan sebuah toko roti mungil di lembah utara yang dingin. Tukang roti sering memberinya kain wol hangat di dekat bara api. Namun musim dingin ekstrem melumpuhkan desa tersebut, membuat toko roti tutup permanen dan pemiliknya pergi ke selatan. Kucing ini tertinggal memeluk sisa gulungan wol ketika tungku berangsur membeku.',
      shapingEvent: 'Menyaksikan hangatnya tungku menghilang sedikit demi sedikit di tengah malam salju membuatnya selalu takut api atau kehangatan tangan manusia akan kembali padam.',
      habits: 'Membawa sepotong kain wol kusam ke mana-mana dan menyentuhkan telapak cakarnya pelan pada cahaya lentera atau sinar matahari.',
      discoveryMoment: 'Pada malam embun bintang di luar pagar PINWHEEL, Syma menemukannya meringkuk di atas batu datar yang masih menyimpan sedikit panas lentera taman sambil mencengkeram sobekan kain wol.',
      whyHomeNeeded: 'Lembah utara membeku sepi; tanpa makanan teratur dan kehangatan menetap, tubuh kecilnya tak mampu bertahan menghadapi musim dingin berikutnya.',
      trustJourney: 'Setiap kali Syma berdiri, ia menoleh cemas takut lenteranya dimatikan. Saat Syma menyalakan lentera gazebo terus-menerus dan memindahkan sobekan wol lamanya ke atas bantal hangat Cat Garden, ketakutannya berubah lega.',
      adoptionScene: 'Syma menempatkan bantal hangat di bawah lentera gazebo yang menyala terang, dan si kucing menaruh sobekan wol tuanya di tepi bantal itu, lalu menyandarkan seluruh punggungnya pada telapak tangan Syma yang hangat.',
      closingQuote: 'Api tungku dahulu mungkin telah padam oleh musim dingin, tetapi kehangatan di taman ini tak akan pernah berhenti menyala untuk menjagamu.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Meringkuk di Batu Lentera Luar',
          narrative: 'Di luar pagar PINWHEEL yang berembun dingin, bola bulu putih kusam memeluk sisa kehangatan terakhir dari lentera batu serta sobekan wol tuanya.',
          missionTitle: 'Misi: Balut Tubuhnya dari Embun Malam',
          missionHint: 'Selimuti perlahan tanpa merebut sobekan wol yang dipeluknya erat.',
          actionLabel: '🧣 Selimuti Tubuhnya dengan Lembut'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Menguji Hangat Lentera',
          narrative: 'Satu cakar mungilnya terjulur menyentuh sinar lentera pelan-pelan, takut kehangatan itu sekadar khayalan yang sebentar lagi padam.',
          missionTitle: 'Misi: Dekatkan Lentera Hangat & Sajikan Susu',
          missionHint: 'Hangatkan tangannya di dekat lentera lembut serta beri sajian hangat.',
          actionLabel: '🍮 Hangatkan dengan Lentera & Sajian Hangat'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Menjaga Wol Lama Tetap Dekat',
          narrative: 'Syma meletakkan potongan wol tuanya di atas bantal hangat taman sehingga ia tak merasa kehilangan masa lalunya saat menikmati rumah baru.',
          missionTitle: 'Misi: Gabungkan Wol Lama ke Bantal Baru',
          missionHint: 'Susun keranjang hangat berisi kain wol kesayangannya dan jaga cahaya taman tetap hidup.',
          actionLabel: '🕯️ Jaga Cahaya Tetap Menyala & Tata Wol'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Bara yang Tak Lagi Padam',
          narrative: 'Ia meletakkan sobekan wol tuanya rapi di tepi bantal Cat Garden lalu menyandarkan punggungnya penuh ke tangan Syma yang hangat.',
          missionTitle: 'Misi: Resmikan Kehangatan Rumah Baru',
          missionHint: 'Resmikan dirinya di Cat Garden tempat lentera selalu menyala.',
          actionLabel: '🏡 Sambut Hangat ke Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Nama Hangat di Cahaya Lentera',
          narrative: 'Musim dingin sudah berlalu dari hidupnya. Syma memberinya nama baru di bawah hangat cahaya sakura.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Simpan nama pilihan Syma untuk membuka kisah Kucing #7.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Mew... makanan hangat terasa seperti pagi di depan tungku dulu 🍮',
      thirsty: 'Airnya hangat dan lembut di tenggorokan... 💧',
      sleepy: 'Lampu lenteranya masih tetap menyala kan selama aku tidur? 🕯️',
      dirty: 'Sisir bulu awanku pelan-pelan ya, rasanya hangat sekali ✨',
      happy: 'Tanganku tak lagi dingin! Terima kasih sudah menjaga nyalanya, Syma 💖',
      idle: 'Menjulurkan satu cakar lembut ke arah pendar lentera hangat taman.'
    }
  },
  {
    id: 7,
    chapterLabel: 'Bab 7',
    storyTitle: 'A Friend Left Behind',
    epithet: 'Yang Merindukan Separuh Bayangannya',
    breedName: 'Scottish Fold Lavender Mist',
    localBreed: 'Kucing Telinga Lipat Embun',
    furTheme: 'Lavender Mist & Soft Charcoal',
    icon: '🍂',
    colorHex: '#cbd5e1',
    accentHex: '#a855f7',
    eyeColor: '#e11d48',
    personality: 'Setia Kawan, Sensitif & Penyimpan Ruang Kosong',
    personalityDesc: 'Sangat peduli dan selalu menyisakan sedikit porsi makanan di sisi mangkuknya serta tidur di separuh bantal seolah menyisakan tempat bagi sahabat anjing tuanya yang terpisah di balik pagar.',
    favoriteActivity: 'pet',
    favoriteToy: 'Boneka Pendamping Tidur 🧸',
    favoriteFood: 'Biskuit Ikan Bentuk Bulan 🌙',
    story: {
      background: 'Sejak bayi ia tak pernah hidup sendirian—ia selalu berjalan berdua dengan sahabat terbaiknya, seekor anjing kampung tua bertelinga satu yang berbagi makanan dan melindunginya tiap malam. Suatu hari keluarga baik hati datang mengadopsi sang anjing tua, tetapi salah satu penghuni rumah mereka alergi berat terhadap bulu kucing sehingga hanya sang anjing yang bisa melewati pagar baru. Mereka terpisah tanpa sempat memahami sebabnya.',
      shapingEvent: 'Menunggu sendirian di depan pagar hingga suaranya serak membuat hatinya terasa hampa; ia enggan bermain karena separuh ruang di sampingnya selalu kosong.',
      habits: 'Selalu menyisihkan sebagian kecil makanannya di sebelah mangkuk dan meringkuk di setengah bagian bantal saja.',
      discoveryMoment: 'Syma menemukannya di jalan setapak dekat kebun bunga sedang menatap bayangannya di genangan air sambil menaruh sehelai daun di samping tubuhnya—menandai tempat untuk teman yang tak ada.',
      whyHomeNeeded: 'Terlalu lama murung di luar pagar membuatnya apatis dan kehilangan semangat; ia membutuhkan teman-teman baru agar belajar bahwa mencintai teman baru bukan berarti mengkhianati sahabat lama.',
      trustJourney: 'Syma tidak langsung memaksanya bersosialisasi. Syma duduk tepat di sisi bantal yang ia sisakan kosong dan memberinya boneka sahabat tidur yang lembut, hingga kucing-kucing lain di taman pun ikut duduk menemaninya perlahan.',
      adoptionScene: 'Untuk pertama kalinya saat makan bersama di Cat Garden, ia tidak menumpuk sisa makanan di luar pagar sendirian; ia mendorong sedikit mangkuknya ke tengah teman-teman barunya lalu menaruh kepalanya di lutut Syma dengan napas lega.',
      closingQuote: 'Tak ada yang bisa menggantikan jejak sahabat lamamu, tetapi kamu tidak ditakdirkan berjalan sendirian lagi; di sini, selalu ada bahu yang siap menunggumu bersandar.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Sehelai Daun di Sisi Kosong',
          narrative: 'Di tepi genangan kebun bunga, ia duduk memandangi ruang kosong di sebelah tubuhnya yang ditandai sehelai daun—seakan menjaga tempat untuk sahabat yang hilang.',
          missionTitle: 'Misi: Isi Ruang Kosong di Sisinya',
          missionHint: 'Duduklah tepat di sisi tempat ia menandai daun tersebut agar ia tidak merasa sendirian.',
          actionLabel: '🍂 Duduk Menemani di Ruang Kosongnya'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Mangkuk yang Disisihkan',
          narrative: 'Setiap diberi makan, ia selalu mendorong sebagian kecil keluar sisi mangkuknya seperti menunggu sahabat bertelinga satu untuk ikut mencicipi.',
          missionTitle: 'Misi: Temani Ia Saat Makan',
          missionHint: 'Duduklah di sisinya saat jam makan agar kesunyiannya mulai terobati.',
          actionLabel: '🌙 Temani Makan di Sisi Mangkuknya'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Bantal Berdua & Teman Baru',
          narrative: 'Syma memberinya boneka empuk teman tidur dan membiarkan penghuni Cat Garden sebelumnya mendekat pelan tanpa memaksakan permainan.',
          missionTitle: 'Misi: Berikan Teman Tidur Hangat',
          missionHint: 'Berikan boneka lembut dan perkenalkan ia perlahan pada ketenangan taman.',
          actionLabel: '🧸 Beri Pendamping Tidur & Perkenalan Taman'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Berbagi di Lingkaran Taman',
          narrative: 'Ia mendorong mangkuknya mendekat ke tengah teman-teman taman lalu meletakkan kepalanya lama di lutut Syma, menerima persahabatan baru tanpa melupakan kenangan lama.',
          missionTitle: 'Misi: Resmikan Persahabatan Baru di Cat Garden',
          missionHint: 'Sambut ia menjadi bagian utuh dari keluarga taman kucing.',
          actionLabel: '🏡 Sambut ke Tengah Keluarga Taman'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Nama yang Tak Pernah Sendiri',
          narrative: 'Bahu taman ini kini siap menunggunya bersandar kapan saja. Syma memberikan nama pilihannya.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Tentukan nama pilihannya untuk membuka kisah Kucing #8.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Bolehkah aku makan bersama teman-teman di dekat sini hari ini? 🌙',
      thirsty: 'Minum bersebelahan terasa jauh lebih hangat daripada sendirian... 💧',
      sleepy: 'Boneka ini mengingatkanku bahwa aku tak lagi tidur di depan pagar dingin 💤',
      dirty: 'Bulu lipatku sedikit kusut karena melamun tadi, tolong sisir pelan ✨',
      happy: 'Sahabat lamaku tetap di hatiku, dan kalian semua adalah keluargaku sekarang! 🤍',
      idle: 'Tidur melingkar tenang sambil memeluk bantal lembut di sebelah penghuni lain.'
    }
  },
  {
    id: 8,
    chapterLabel: 'Bab 8',
    storyTitle: 'The Unheard Goodbye',
    epithet: 'Pembaca Surat di Tepi Angin',
    breedName: 'Pinwheel Breeze Persian',
    localBreed: 'Kucing Angin Semilir',
    furTheme: 'Frost White & Cyan Whispers',
    icon: '📜',
    colorHex: '#e2e8f0',
    accentHex: '#67e8f9',
    eyeColor: '#06b6d4',
    personality: 'Tenang, Penuh Perhatian & Pencinta Suara Cerita',
    personalityDesc: 'Sangat tertarik pada buku catatan terbuka, surat kertas, dan pena yang menulis. Kebiasaannya meletakkan dua cakar depannya di tepi halaman terbuka sambil menatap wajah pembacanya.',
    favoriteActivity: 'pet',
    favoriteToy: 'Buku Catatan & Pita Pembatas 📜',
    favoriteFood: 'Keripik Rumput Laut & Teh Hangat 🌿',
    story: {
      background: 'Bertahun-tahun ia menemani seorang penulis lansia yang tinggal sendirian di pondok kayu berjendela kaca lebar tepi danau. Setiap malam sang penulis menulis sementara si kucing tidur di samping tumpukan kertas. Suatu pagi sang penulis berpulang dengan tenang dalam tidurnya; ketika kerabat mengemasi pondok dua hari kemudian, si kucing takut orang asing dan bersembunyi di celah lemari buku hingga rumah terkunci dan ia keluar lewat ventilasi atap tanpa sempat mengerti ke mana perawatnya pergi.',
      shapingEvent: 'Kepergian tanpa perpisahan yang sempat dijelaskan membuatnya selalu mencari suara pelan manusia yang membacakan halaman buku baginya.',
      habits: 'Menahan kertas yang tertiup angin dengan cakarnya, duduk memperhatikan jari yang menulis, dan meletakkan cakarnya di tepi buku terbuka.',
      discoveryMoment: 'Dekat area Mailbox dan bangku halaman PINWHEEL, Syma menemukannya duduk diam menahan ujung kertas kosong yang diterbangkan angin ke rumput agar kertas itu tidak pergi lagi.',
      whyHomeNeeded: 'Pondok danau telah kosong dan berkeliaran mengejar lembaran kertas membuatnya kelelahan; ia membutuhkan seseorang yang mau membacakan bab baru baginya.',
      trustJourney: 'Ketika Syma duduk tenang di bangku Cat Garden membacakan sepucuk surat dan cerita dengan nada suara hangat serta lembut, ia mendekat sendiri dan menutup mata seolah akhirnya mendengar kata perpisahan yang tertunda.',
      adoptionScene: 'Syma membuka jurnal kenangan Cat Garden dan membisikkan janji sederhana. Si kucing menyentuhkan cakar depannya tepat pada halaman baru itu lalu menyentuhkan hidungnya lembut ke dagu Syma.',
      closingQuote: 'Selamat tinggal yang tak sempat kamu dengar dulu kini telah selesai; di setiap halaman baru hari esok, suaramu dan namamu akan selalu kubacakan dengan penuh cinta.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Cakar di Atas Kertas Kosong',
          narrative: 'Di dekat area Mailbox taman, ia menahan ujung sehelai kertas yang tertiup angin agar kertas itu tak pergi menghilang seperti pondoknya dahulu.',
          missionTitle: 'Misi: Ambil & Lipat Lembar Kertas Bersama',
          missionHint: 'Berlutut pelan dan ajak ia menyentuh buku catatan hangat milikmu.',
          actionLabel: '📜 Sentuh Lembaran Kertas dengan Lembut'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Menanti Suara Pembaca',
          narrative: 'Setiap kali jemari Syma membuka halaman, telinganya tegak mendengarkan penuh perhatian seakan mencari makna kata-kata.',
          missionTitle: 'Misi: Bacakan Kisah Singkat dengan Pelan',
          missionHint: 'Duduk tenang dan bacakan beberapa baris cerita hangat agar hatinya mereda.',
          actionLabel: '📖 Bacakan Cerita Hangat di Tepi Taman'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Sudut Baca Cat Garden',
          narrative: 'Syma menyiapkan bantal di dekat meja tulis Cat Garden. Perlahan ia terbiasa tidur nyenyak setiap kali mendengar suara Syma.',
          missionTitle: 'Misi: Siapkan Sudut Baca di Sisi Meja Syma',
          missionHint: 'Biarkan ia tertidur aman di samping lembaran catatan harianmu.',
          actionLabel: '🪶 Beri Bantal Sudut Baca Taman'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Halaman Pertama Masa Depan',
          narrative: 'Cakar kecilnya menyentuh halaman kosong jurnal Cat Garden, lalu ia menengadah menyentuhkan hidung ke dagu Syma—berdamai dengan perpisahan yang tak terucap.',
          missionTitle: 'Misi: Tutup Bab Lama & Buka Halaman Baru',
          missionHint: 'Resmikan bab barunya bersama keluarga Cat Garden.',
          actionLabel: '🏡 Resmikan Bab Baru di Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Judul di Halaman Pertama',
          narrative: 'Setiap cerita indah membutuhkan nama di sampul pertamanya. Syma menuliskan nama pilihannya di jurnal Cat Garden.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Simpan nama barunya untuk membuka kisah Kucing #9.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Bolehkah aku makan camilan renyah sambil mendengarkanmu membaca? 🌿',
      thirsty: 'Seteguk air dingin di sebelah meja tulis terasa begitu damai... 💧',
      sleepy: 'Suara ceritamu bagaikan lagu pengantar tidur terbaik... 😴',
      dirty: 'Debu halaman lama masih menempel di kumisku, bantu lap ya ✨',
      happy: 'Bab baruku dimulai di sini bersamamu, Syma. 🌀',
      idle: 'Meletakkan dua cakar lembut di tepi lembaran jurnal sambil memandangmu.'
    }
  },
  {
    id: 9,
    chapterLabel: 'Bab 9',
    storyTitle: 'A Small Brave Heart',
    epithet: 'Ksatria Cilik dengan Perisai Galak',
    breedName: 'Sakura Tuxedo Dapper',
    localBreed: 'Kucing Tuksedo Berbunga',
    furTheme: 'Midnight Charcoal & Pure White Chest',
    icon: '🛡️',
    colorHex: '#0f172a',
    accentHex: '#f43f5e',
    eyeColor: '#eab308',
    personality: 'Terlihat Galak Padahal Penuh Keberanian & Mudah Tersipu',
    personalityDesc: 'Memasang punggung melengkung dan desisan keras demi menutupi rasa takut, namun langsung menutup mata pasrah bila diusap lembut. Gemar bertengger di batu tertinggi untuk menjaga teman-temannya.',
    favoriteActivity: 'play',
    favoriteToy: 'Tongkat Mainan Berjarak Aman ⚔️',
    favoriteFood: 'Sup Ikan Herbal Hangat 🍲',
    story: {
      background: 'Anak kucing bertubuh mungil dengan sedikit goresan kecil di ujung telinga kiri ini lahir di gang batu sempit dekat pelabuhan niaga. Sejak usia sangat dini ia harus mempertahankan sudut tidurnya sendirian dari gagak besar dan kucing teritori lain—kaki kecilnya sering gemetar di balik punggung yang ia busungkan setinggi mungkin agar terlihat menakutkan.',
      shapingEvent: 'Bertahan hidup seorang diri membuatnya membentuk perisai galak yang tebal karena takut disakiti jika terlihat lemah sedetik pun.',
      habits: 'Mendesis satu detik saat pertama disentuh lalu memejamkan mata lembut jika usapan tidak kasar, serta suka berdiri di tempat tertinggi di Cat Garden seolah berpatroli.',
      discoveryMoment: 'Di balik gerbang batu samping taman belakang PINWHEEL, si kecil berdiri di atas pot batu tinggi mendesis menghadapi ranting bergoyang dengan ekor terselip ketat di sela kaki gemetar.',
      whyHomeNeeded: 'Terlalu kecil untuk terus berkelahi menjaga diri di jalanan; ia lelah menjadi penjaga bagi dirinya sendiri dan berhak menikmati hidup tanpa harus siaga terus-menerus.',
      trustJourney: 'Syma tidak mundur atau menertawakan sikap galaknya, dan juga tidak memaksa menyentuh. Syma menghormati jaraknya, memuji keberaniannya, serta mengajak bermain dengan tongkat pancingan hingga ia sendiri menyandarkan pipinya pada jari Syma.',
      adoptionScene: 'Dari atas batu tertinggi Cat Garden ia melihat seluruh taman begitu damai tanpa ancaman apa pun. Ia berlari kecil turun ke pangkuan Syma, menjatuhkan kepalanya di telapak tangan dengan dengkur bergetar pelan—akhirnya meletakkan perisai kecilnya.',
      closingQuote: 'Kamu sudah berjuang cukup keras sendirian dengan hati kecilmu yang pemberani; sekarang letakkan perisaimu di sini, biarlah aku yang berjaga sementara kamu beristirahat dengan tenang.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Penjaga Kecil di Atas Pot Batu',
          narrative: 'Bertelinga kiri sedikit tergores, ia membusungkan dada mungilnya di atas pot batu gerbang belakang sambil gemetar menghadapi ranting angin.',
          missionTitle: 'Misi: Hormati Jaraknya & Puji Keberaniannya',
          missionHint: 'Berdirilah tenang tanpa gerakan mendadak dan letakkan makanan di jarak yang membuatnya merasa aman.',
          actionLabel: '🛡️ Letakkan Makanan & Puji Keberaniannya'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Energi yang Terkurung',
          narrative: 'Desisannya perlahan memendek ketika sadar Syma tidak berteriak atau mengusirnya pergi.',
          missionTitle: 'Misi: Ajak Bermain dengan Mainan Bertangkai',
          missionHint: 'Salurkan ketegangannya menjadi permainan kejar-kejaran aman dari jarak yang nyaman.',
          actionLabel: '⚔️ Ajak Bermain Tongkat Bulu Taman'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Saat Perisai Mulai Turun',
          narrative: 'Syma menjulurkan satu jari perlahan sejajar matanya. Si kecil mendesis pelan sekali, lalu menempelkan pipinya erat pada jari tersebut sambil pura-pura masih galak.',
          missionTitle: 'Misi: Berikan Usapan Pertama di Puncak Kepala',
          missionHint: 'Buktikan bahwa sentuhan manusia bisa sangat lembut dan melindungi.',
          actionLabel: '🤍 Beri Usapan Lembut di Puncak Kepala'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Beristirahat di Pangkuan Penjaga',
          narrative: 'Turun dari batu penjaga tertinggi Cat Garden, ia menjatuhkan kepalanya pasrah di telapak tangan Syma karena tahu tak ada bahaya lagi di taman ini.',
          missionTitle: 'Misi: Sambut Ksatria Kecil ke Cat Garden',
          missionHint: 'Resmikan rumah damai agar ia boleh beristirahat dari segala ketakutan.',
          actionLabel: '🏡 Sambut Sang Pemberani ke Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Nama Sang Hati Pemberani',
          narrative: 'Perisai tuanya telah diletakkan. Kini Syma memilihkan nama yang mengabadikan keberanian sekaligus kelembutan hatinya.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Simpan nama pilihan Syma untuk membuka bab terakhir: Kucing #10.',
          actionLabel: '🏷️ Beri Nama Pilihan Syma'
        }
      ]
    },
    dialogue: {
      hungry: 'Hmph! Ksatria butuh sup ikan bergizi tinggi, terima kasih Syma 🍲',
      thirsty: 'Air ini segar... ehem, maksudku cukup memuaskan! 💧',
      sleepy: 'Aku... hanya memejamkan mata sebentar kok, bukan takut apa-apa! 🛡️',
      dirty: 'Kalau mau menyisir tuksedoku... pelan-pelan ya... jangan bilang aku manja! ✨',
      happy: 'Biar aku yang bantu menjaga adik-adik kucing di taman bersamamu, Syma! 🌸',
      idle: 'Duduk tegap di batu tinggi taman lalu sesekali melirik memastikan semua aman.'
    }
  },
  {
    id: 10,
    chapterLabel: 'Bab 10 · Penutup',
    storyTitle: 'Where All Roads Lead Home',
    epithet: 'Sang Pengelana Mata Senja',
    breedName: 'Starlight Nine-Tailed Cosmic Guardian',
    localBreed: 'Kucing Suci Bintang Ekor Sembilan',
    furTheme: 'Ethereal Aurora Lilac & Radiant Gold Halo',
    icon: '🌌',
    colorHex: '#fae8ff',
    accentHex: '#fbbf24',
    eyeColor: '#8b5cf6',
    personality: 'Bijaksana, Lembut & Penyatuan Seluruh Penghuni Taman',
    personalityDesc: 'Membawa ketenangan seorang pengelana yang akhirnya berani berhenti melangkah. Setiap pagi menyapa sembilan kucing lainnya satu per satu sebelum duduk tenang di bawah kincir angin di kaki Syma.',
    favoriteActivity: 'all',
    favoriteToy: 'Kincir Angin Sanctuary & Lentera Bintang 🔮',
    favoriteFood: 'Nektar Bunga Bintang & Hidangan Bersama 🌸',
    story: {
      background: 'Kucing kesepuluh ini bukan berasal dari satu rumah yang runtuh. Sejak muda ia adalah pengembara lembut bermata berkilau senja yang menumpang gerobak pengelana dan karavan pemusik keliling dari lembah ke lembah, menolong kucing-kucing kecil jalanan di persinggahan namun tak pernah berhenti berjalan agar hatinya tak terikat. Di balik langkahnya tersimpan kelelahan mendalam mencari satu tempat yang layak disebut rumah.',
      shapingEvent: 'Ribuan mil perjalanan mengajarinya membedakan antara tempat yang hanya sekadar ramah untuk sementara dengan rumah tempat semua jiwa yang patah boleh menetap bersama selamanya.',
      habits: 'Setiap pagi berkeliling menyapa kesembilan kucing sebelumnya—menjilati kening si tamu hujan, duduk di samping si penunggu dermaga, menyandarkan bahu di sebelah sahabat yang kesepian—lalu kembali duduk tenang di sisi Syma.',
      discoveryMoment: 'Suatu malam berbintang penuh ketika sembilan kucing sebelumnya telah tertidur damai di taman, alunan kincir angin dan lonceng angin PINWHEEL memanggil langkahnya dari kejauhan hingga berhenti tepat di gerbang terbuka Cat Garden.',
      whyHomeNeeded: 'Kakinya telah lelah menempuh perjalanan tanpa tujuan; untuk pertama kalinya ia melihat sebuah taman tempat tak seorang pun dibiarkan menangis sendirian, dan ia memilih menjadikannya pemberhentian terakhir selamanya.',
      trustJourney: 'Ia mengamati Syma bukan dari satu pertemuan, melainkan dari kasih sayang sabar Syma pada sembilan penghuni taman sebelumnya. Saat Syma membasuh debu perjalanan dari keempat kakinya tanpa menuntut apa-apa, pengelana ini akhirnya melepas kebiasaan siap berangkatnya.',
      adoptionScene: 'Ketika handuk hangat selesai membasuh kakinya, sembilan kucing sebelumnya bangun membentuk lingkaran hangat mengelilingi gazebo taman. Si pengelana menatap teman-temannya satu per satu lalu melangkah mantap meletakkan dahinya lama di atas tangan Syma—sepuluh jalan yang berliku akhirnya berakhir di satu rumah yang sama.',
      closingQuote: 'Aku telah melewati banyak kota, hujan, dan persimpangan sepanjang hidupku—tetapi baru di tanganmu dan di taman ini aku mengerti, bahwa seluruh perjalanan panjang itu ternyata hanya cara semesta menuntunku pulang kepada kalian semua.',
      stages: [
        {
          step: 1,
          key: 'discovery',
          title: 'Tahap 1 · Discovery — Berhenti di Gerbang Bulan Penuh',
          narrative: 'Di malam sunyi setelah kesembilan jiwa lainnya terlelap, seekor pengembara berdebu jalanan berdiri terpaku di gerbang Cat Garden mengikuti suara kincir angin PINWHEEL.',
          missionTitle: 'Misi: Bukakan Gerbang & Sambut Pengelana',
          missionHint: 'Sambut kedatangannya di bawah cahaya bulan tanpa mendesaknya melangkah masuk.',
          actionLabel: '🌌 Sambut Pengelana di Gerbang Terbuka'
        },
        {
          step: 2,
          key: 'getting_to_know',
          title: 'Tahap 2 · Getting to Know Each Other — Basuhan Debu Perjalanan',
          narrative: 'Keempat kakinya dipenuhi jejak ribuan langkah melintasi hujan, salju, dan persimpangan jalan.',
          missionTitle: 'Misi: Basuh Debu Jalanan & Sajikan Embun Segar',
          missionHint: 'Gunakan air jernih dan handuk hangat untuk membersihkan kaki lelah sang pengembara.',
          actionLabel: '💧 Basuh Debu Jalanan dari Kakinya'
        },
        {
          step: 3,
          key: 'building_trust',
          title: 'Tahap 3 · Building Trust — Menyapa Kesembilan Saudara',
          narrative: 'Ia berkeliling pelan menyentuh kening si tamu hujan, si penunggu senja, hingga si hati kecil yang berani—mengakui taman ini sebagai tempat penyembuhan sejati.',
          missionTitle: 'Misi: Temani Berkeliling Menemui 9 Kucing Taman',
          missionHint: 'Ajak ia berjalan santai menyapa seluruh penghuni Cat Garden di bawah sinar lentera.',
          actionLabel: '🐾 Ajak Mengelilingi Taman & Menyapa Semua'
        },
        {
          step: 4,
          key: 'adoption',
          title: 'Tahap 4 · Adoption — Sepuluh Jiwa, Satu Rumah',
          narrative: 'Kesembilan kucing berkumpul melingkar di sekitar gazebo sementara si pengelana meletakkan dahinya lama di tangan Syma—mengakhiri pengembaraannya selamanya.',
          missionTitle: 'Misi: Satukan Kesepuluh Kucing di Cat Garden',
          missionHint: 'Resmikan momen paling bermakna penutup perjalanan Cat Garden PINWHEEL.',
          actionLabel: '🏡 Resmikan Lingkaran Rumah Cat Garden'
        },
        {
          step: 5,
          key: 'naming',
          title: 'Tahap 5 · Naming Moment — Nama Penjaga Terakhir',
          narrative: 'Sepuluh perjalanan yang berliku akhirnya bermuara di satu titik bernama rumah. Syma memberikan nama kesepuluh sebagai penutup bab terindah taman ini.',
          missionTitle: 'Misi: Berikan Nama Pilihan Syma',
          missionHint: 'Torehkan nama kesepuluh untuk menggenapkan seluruh cerita Cat Garden.',
          actionLabel: '🏷️ Beri Nama Penjaga Terakhir'
        }
      ]
    },
    dialogue: {
      hungry: 'Hidangan hangat di tengah sembilan saudara terasa bagai anugerah terbaik... ✨',
      thirsty: 'Debu jalanan jauh telah hilang, tinggal damai di setiap tegukan embun 💧',
      sleepy: 'Untuk pertama kalinya setelah ribuan mil, aku tidur tanpa bermimpi harus berangkat esok 🌌',
      dirty: 'Bulu berkilau indah di bawah naungan sakura abadi taman ini ✨',
      happy: 'Sepuluh jiwa yang dulu tersesat kini akhirnya memiliki satu nama yang sama: Rumah. 💖🌟',
      idle: 'Mengamati kesembilan kucing lain bermain tenang di bawah putaran kincir angin.'
    }
  }
];

// Growth Stages Configuration (4 Care Growth Stages preserved)
export const GROWTH_STAGES = [
  { stage: 1, name: 'BABY KITTEN', badge: '🍼', label: 'Bayi Kucing', expThreshold: 100, scale: 0.72 },
  { stage: 2, name: 'LITTLE KITTEN', badge: '🐾', label: 'Anak Kucing', expThreshold: 250, scale: 0.88 },
  { stage: 3, name: 'GROWING CAT', badge: '🌸', label: 'Kucing Remaja', expThreshold: 450, scale: 1.05 },
  { stage: 4, name: 'ADULT CAT', badge: '👑', label: 'Kucing Dewasa', expThreshold: 450, scale: 1.25 }
];

export function getStorageKey(uid) {
  return `olu_catcare_v1_${uid || SYMA_UID}`;
}

function getMissionProgressDefaults() {
  return {
    discoveryDone: false,
    gettingToKnowDone: false,
    buildingTrustDone: false,
    adoptionDone: false,
    namingDone: false
  };
}

/**
 * Normalizes / migrates a state snapshot cleanly while preserving legacy progress.
 */
export function normalizeCatCareState(rawState) {
  const base = createDefaultState();
  if (!rawState || typeof rawState !== 'object') return base;

  const sourceCats = Array.isArray(rawState.cats) ? rawState.cats : [];
  let prevCompleted = true;

  const normalizedCats = CAT_ROSTER_DEFS.map((def, idx) => {
    const src = sourceCats.find(c => Number(c?.id) === def.id) || {};
    const hasCustomName = typeof src.name === 'string' && src.name.trim().length > 0;
    const isLegacyAdopted = Boolean(src.adopted || src.adoptedAt || hasCustomName || Number(src.careCount) > 0);
    const isUnlocked = idx === 0 ? true : Boolean(src.unlocked || prevCompleted);

    let journeyStep = Number(src.journeyStep);
    if (!Number.isFinite(journeyStep) || journeyStep < 1) {
      if (isLegacyAdopted && hasCustomName) journeyStep = 6;
      else if (isLegacyAdopted) journeyStep = 5;
      else journeyStep = 1;
    }

    const adopted = Boolean(src.adopted || isLegacyAdopted || journeyStep >= 5);
    const journeyCompleted = Boolean(src.journeyCompleted || (adopted && hasCustomName && journeyStep >= 6));

    const needsSrc = (src.needs && typeof src.needs === 'object') ? src.needs : {};
    const needs = {
      hunger: clampNeed(needsSrc.hunger ?? 80),
      thirst: clampNeed(needsSrc.thirst ?? 85),
      energy: clampNeed(needsSrc.energy ?? 90),
      happiness: clampNeed(needsSrc.happiness ?? 85),
      cleanliness: clampNeed(needsSrc.cleanliness ?? 90),
      affection: clampNeed(needsSrc.affection ?? 65)
    };

    const memories = Array.isArray(src.memories) ? src.memories.slice(-24) : [];

    prevCompleted = journeyCompleted;

    return {
      id: def.id,
      unlocked: isUnlocked,
      adopted,
      journeyStep: Math.min(6, Math.max(1, journeyStep)),
      journeyCompleted,
      name: hasCustomName ? src.name.trim().slice(0, 32) : '',
      stage: Math.min(4, Math.max(1, Number(src.stage) || 1)),
      growthExp: Math.max(0, Number(src.growthExp) || 0),
      needs,
      adoptedAt: src.adoptedAt || (adopted ? Date.now() : null),
      memories,
      careCount: Math.max(0, Number(src.careCount) || 0),
      missionProgress: {
        ...getMissionProgressDefaults(),
        ...(src.missionProgress || {}),
        discoveryDone: Boolean(src.missionProgress?.discoveryDone || journeyStep >= 2),
        gettingToKnowDone: Boolean(src.missionProgress?.gettingToKnowDone || journeyStep >= 3),
        buildingTrustDone: Boolean(src.missionProgress?.buildingTrustDone || journeyStep >= 4),
        adoptionDone: Boolean(src.missionProgress?.adoptionDone || adopted),
        namingDone: Boolean(src.missionProgress?.namingDone || journeyCompleted)
      }
    };
  });

  // Ensure sequential integrity: unlock next cat if previous cat is completed
  for (let i = 1; i < normalizedCats.length; i++) {
    if (normalizedCats[i - 1].journeyCompleted && !normalizedCats[i].unlocked) {
      normalizedCats[i].unlocked = true;
    }
  }

  let activeCatId = Number(rawState.activeCatId) || 1;
  const activeCandidate = normalizedCats.find(c => c.id === activeCatId);
  if (!activeCandidate || !activeCandidate.unlocked) {
    const firstUnlocked = normalizedCats.find(c => c.unlocked) || normalizedCats[0];
    activeCatId = firstUnlocked.id;
  }

  const dq = (rawState.dailyQuests && typeof rawState.dailyQuests === 'object') ? rawState.dailyQuests : {};
  const today = new Date().toDateString();
  const dailyQuests = (dq.date === today)
    ? {
        date: today,
        feed: Number(dq.feed) || 0,
        play: Number(dq.play) || 0,
        brush: Number(dq.brush) || 0,
        pet: Number(dq.pet) || 0,
        claimed: Boolean(dq.claimed)
      }
    : { date: today, feed: 0, play: 0, brush: 0, pet: 0, claimed: false };

  return {
    activeCatId,
    cats: normalizedCats,
    dailyQuests,
    version: 2,
    updatedAt: Number(rawState.updatedAt) || Date.now()
  };
}

function clampNeed(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 80;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * Creates default initial state:
 * Only Cat #1 is unlocked at Stage 1 (Discovery); Cat #2-#10 are strictly locked!
 */
export function createDefaultState() {
  const cats = CAT_ROSTER_DEFS.map((def, idx) => ({
    id: def.id,
    unlocked: idx === 0,
    adopted: false,
    journeyStep: 1, // 1: Discovery -> 2: Getting to Know -> 3: Building Trust -> 4: Adoption -> 5: Naming -> 6: Completed
    journeyCompleted: false,
    name: '', // Strictly chosen by Syma during Naming Moment!
    stage: 1,
    growthExp: 0,
    needs: {
      hunger: 75,
      thirst: 80,
      energy: 85,
      happiness: 75,
      cleanliness: 85,
      affection: 55
    },
    adoptedAt: null,
    memories: [],
    careCount: 0,
    missionProgress: getMissionProgressDefaults()
  }));

  return {
    activeCatId: 1,
    cats,
    dailyQuests: {
      date: new Date().toDateString(),
      feed: 0,
      play: 0,
      brush: 0,
      pet: 0,
      claimed: false
    },
    version: 2,
    updatedAt: Date.now()
  };
}

/**
 * Load state from localStorage (canonical Syma key fallback)
 */
export function loadCatCareState(uid = SYMA_UID) {
  const targetUid = uid || SYMA_UID;
  try {
    const raw = localStorage.getItem(getStorageKey(targetUid)) || localStorage.getItem(getStorageKey(SYMA_UID));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.cats) && parsed.cats.length === 10) {
        return normalizeCatCareState(parsed);
      }
    }
  } catch (e) {
    console.warn('Failed to load cat care state, generating defaults:', e);
  }
  return createDefaultState();
}

/**
 * Save state to localStorage (only safe mirror cache)
 */
export function saveCatCareState(state, uid = SYMA_UID) {
  try {
    localStorage.setItem(getStorageKey(uid || SYMA_UID), JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save cat care state:', e);
  }
}

/**
 * Helper to compute stage details from growthExp
 */
export function getCatGrowthStage(growthExp) {
  if (growthExp >= 450) return GROWTH_STAGES[3];
  if (growthExp >= 250) return GROWTH_STAGES[2];
  if (growthExp >= 100) return GROWTH_STAGES[1];
  return GROWTH_STAGES[0];
}

/**
 * Helper to verify whether a user object is authentically Syma (abil).
 */
export function isVerifiedSymaUser(user) {
  if (!user || !user.uid) return false;
  if (user.uid !== SYMA_UID) return false;
  if (typeof getVerifiedCharacterKey === 'function') {
    const charKey = getVerifiedCharacterKey(user);
    return charKey === 'abil' || charKey === 'syma';
  }
  return true;
}

/**
 * Initialize Controller for Syma's Cat Garden
 */
export function initCatGardenController(options = {}) {
  const {
    onShowToast,
    onTriggerSparkle,
    getAudioCtx,
    activeUid = SYMA_UID,
    getAuthUser = null
  } = options;

  let currentOwnerUid = activeUid || SYMA_UID;
  let state = loadCatCareState(SYMA_UID);
  let audioCtx = null;
  let activeTab = 'story'; // Default open to 'story' so player sees 10 stories & journey immediately!
  let isActionPlaying = false;
  let unsubUniverseState = null;

  function resolveCurrentAuthUser() {
    if (typeof getAuthUser === 'function') {
      const u = getAuthUser();
      if (u) return u;
    }
    return auth?.currentUser || null;
  }

  function isOwnerSyma() {
    const u = resolveCurrentAuthUser();
    return isVerifiedSymaUser(u);
  }

  function assertSymaOwner(actionDesc = 'mengubah Cat Garden') {
    if (!isOwnerSyma()) {
      if (onShowToast) {
        onShowToast(`🔒 Mode Pengunjung: Hanya Syma yang dapat ${actionDesc}.`);
      }
      return false;
    }
    return true;
  }

  function playSynth(freq, duration = 0.4, type = 'sine', gainVal = 0.12) {
    try {
      if (!audioCtx) {
        audioCtx = getAudioCtx ? getAudioCtx() : new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function playFanfare() {
    playSynth(523.25, 0.25, 'sine', 0.15);
    setTimeout(() => playSynth(659.25, 0.25, 'sine', 0.15), 120);
    setTimeout(() => playSynth(783.99, 0.35, 'triangle', 0.18), 240);
    setTimeout(() => playSynth(1046.5, 0.55, 'triangle', 0.2), 380);
  }

  function playPurr() {
    playSynth(220, 0.4, 'triangle', 0.12);
    setTimeout(() => playSynth(261.63, 0.5, 'sine', 0.12), 150);
  }

  function getActiveCat() {
    return state.cats.find(c => c.id === state.activeCatId) || state.cats[0];
  }

  function getCatDef(id) {
    return CAT_ROSTER_DEFS.find(d => d.id === id) || CAT_ROSTER_DEFS[0];
  }

  function getDisplayCatTitle(cat, def) {
    if (cat.name && cat.name.trim()) return cat.name.trim();
    return `${def.chapterLabel} · ${def.epithet}`;
  }

  function syncFromSharedUniverseState(univState) {
    if (!univState) return;
    const cKey = String(univState.characterKey || '').toLowerCase();
    if (cKey !== 'abil' && cKey !== 'syma' && cKey !== 'pinwheel') return;
    const cloudCatData = univState.elements?.cat_garden;
    if (cloudCatData && Array.isArray(cloudCatData.cats) && cloudCatData.cats.length === 10) {
      const normalized = normalizeCatCareState(cloudCatData);
      // Merge only if cloud is newer or local has no journey progress yet
      const cloudTime = Number(normalized.updatedAt) || 0;
      const localTime = Number(state.updatedAt) || 0;
      if (cloudTime >= localTime || !state.cats.some(c => c.journeyStep > 1 || c.adopted)) {
        state = normalized;
        saveCatCareState(state, SYMA_UID);
        renderAllViews();
      }
    }
  }

  async function saveCurrentState(immediateCloud = false) {
    if (!isOwnerSyma()) return false;
    state.updatedAt = Date.now();
    saveCatCareState(state, SYMA_UID);

    const payloadCopy = {
      activeCatId: state.activeCatId,
      cats: state.cats,
      dailyQuests: state.dailyQuests,
      version: state.version,
      updatedAt: state.updatedAt
    };

    try {
      const curUniv = typeof getCurrentUniverseState === 'function' ? getCurrentUniverseState() : null;
      const cKey = String(curUniv?.characterKey || '').toLowerCase();
      if (curUniv && (cKey === 'abil' || cKey === 'syma' || cKey === 'pinwheel')) {
        updateElementState('cat_garden', payloadCopy);
        if (immediateCloud && typeof flushPendingUniverseSave === 'function') {
          await flushPendingUniverseSave();
        }
      } else {
        const authUser = resolveCurrentAuthUser();
        if (isVerifiedSymaUser(authUser)) {
          const existing = await dbFetchUniverseState(SYMA_UID, authUser).catch(() => null);
          const nextElements = { ...(existing?.elements || {}), cat_garden: payloadCopy };
          await dbSaveUniverseState({
            decorations: existing?.decorations || [],
            elements: nextElements,
            version: existing?.version || 1
          }, authUser);
        }
      }
    } catch (err) {
      console.warn('[CatGarden] Cloud persistence notice (fallback cached):', err);
    }
    return true;
  }

  async function hydrateCloudState() {
    try {
      const curUniv = typeof getCurrentUniverseState === 'function' ? getCurrentUniverseState() : null;
      if (curUniv) {
        syncFromSharedUniverseState(curUniv);
      }
      const authUser = resolveCurrentAuthUser();
      if (authUser) {
        const fetched = await dbFetchUniverseState(SYMA_UID, authUser).catch(() => null);
        if (fetched) syncFromSharedUniverseState(fetched);
      }
    } catch (_) {}
  }

  function showNamingModal(catId) {
    if (!assertSymaOwner('memberi atau mengubah nama kucing')) return false;
    const cat = state.cats.find(c => c.id === catId);
    const def = getCatDef(catId);
    if (!cat || !cat.unlocked) return false;
    if (!cat.adopted && cat.journeyStep < 5) {
      if (onShowToast) onShowToast('🌱 Selesaikan tahap Adoption terlebih dahulu sebelum Naming Moment!');
      return false;
    }

    const namingModal = document.getElementById('cat-naming-modal');
    if (!namingModal) return false;

    const breedEl = document.getElementById('cat-naming-breed-title');
    const descEl = document.getElementById('cat-naming-breed-desc');
    const inputEl = document.getElementById('cat-naming-input');
    const avatarEl = document.getElementById('cat-naming-avatar');
    const traitEl = document.getElementById('cat-naming-trait');

    if (breedEl) breedEl.textContent = `${def.icon} ${def.storyTitle} — ${def.epithet}`;
    if (descEl) descEl.textContent = def.story.adoptionScene;
    if (avatarEl) {
      avatarEl.innerHTML = renderCatSvg(def, cat.stage || 1, 110);
    }
    if (traitEl) {
      traitEl.textContent = `${def.localBreed} • Favorit: ${def.favoriteFood}`;
    }
    if (inputEl) {
      // Strictly never pre-fill a pre-written permanent name before adoption naming!
      inputEl.value = cat.name || '';
      inputEl.placeholder = 'Ketik nama pilihan Syma sendiri...';
      setTimeout(() => inputEl.focus(), 60);
    }

    namingModal.dataset.targetCatId = String(catId);
    namingModal.classList.add('active');
    namingModal.setAttribute('aria-hidden', 'false');
    playSynth(659.25, 0.4, 'sine', 0.15);
    return true;
  }

  async function completeNaming(catId, chosenName) {
    if (!assertSymaOwner('memberi atau menyimpan nama kucing')) return false;
    const cat = state.cats.find(c => c.id === catId);
    if (!cat || !cat.unlocked) return false;
    if (!cat.adopted && cat.journeyStep < 5) {
      if (onShowToast) onShowToast('⚠️ Kucing harus melalui tahap Adopsi sebelum diberi nama.');
      return false;
    }

    const trimmed = (chosenName || '').trim().slice(0, 32);
    if (!trimmed) {
      if (onShowToast) onShowToast('⚠️ Mohon tulis nama pilihan Syma terlebih dahulu!');
      return false;
    }

    const def = getCatDef(catId);
    const wasFirstNaming = !cat.name;
    cat.name = trimmed;
    cat.adopted = true;
    cat.adoptedAt = cat.adoptedAt || Date.now();
    cat.journeyStep = 6;
    cat.journeyCompleted = true;
    cat.missionProgress = {
      ...getMissionProgressDefaults(),
      ...(cat.missionProgress || {}),
      discoveryDone: true,
      gettingToKnowDone: true,
      buildingTrustDone: true,
      adoptionDone: true,
      namingDone: true
    };

    if (wasFirstNaming) {
      cat.memories.push({
        id: 'mem_named_' + Date.now(),
        type: 'adopted',
        stage: cat.stage,
        title: `🏷️ Naming Moment: "${trimmed}"`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        desc: `${def.story.closingQuote}`
      });
    }

    // Unlock the NEXT cat story sequentially once this cat's 5-stage journey finishes!
    let nextUnlockedCat = null;
    const nextIdx = state.cats.findIndex(c => c.id === cat.id + 1);
    if (nextIdx !== -1 && !state.cats[nextIdx].unlocked) {
      state.cats[nextIdx].unlocked = true;
      state.cats[nextIdx].journeyStep = 1;
      nextUnlockedCat = state.cats[nextIdx];
    }

    await saveCurrentState(true);

    const namingModal = document.getElementById('cat-naming-modal');
    if (namingModal) {
      namingModal.classList.remove('active');
      namingModal.setAttribute('aria-hidden', 'true');
    }

    playFanfare();
    if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight / 2);

    if (onShowToast) {
      if (nextUnlockedCat) {
        const nextDef = getCatDef(nextUnlockedCat.id);
        onShowToast(`✨ Nama "${trimmed}" tersimpan! Bab ${nextUnlockedCat.id}: "${nextDef.storyTitle}" kini terbuka di Cat Garden!`);
      } else {
        onShowToast(`✨ Nama "${trimmed}" tersimpan! Semua 10 jiwa telah menemukan rumah bersama Syma 🌌`);
      }
    }

    renderAllViews();
    return true;
  }

  /**
   * Advances the 5-stage sequential journey for the active unlocked cat.
   */
  async function advanceJourneyStep(catId = state.activeCatId) {
    if (!assertSymaOwner('menjalankan misi perjalanan kucing')) return false;
    const cat = state.cats.find(c => c.id === catId);
    if (!cat || !cat.unlocked) return false;
    if (cat.journeyCompleted || cat.journeyStep >= 6) return false;

    const def = getCatDef(cat.id);
    const step = cat.journeyStep;

    if (step === 1) {
      cat.missionProgress.discoveryDone = true;
      cat.journeyStep = 2;
      cat.needs.affection = clampNeed(cat.needs.affection + 8);
      cat.memories.push({
        id: 'mem_step1_' + Date.now(),
        type: 'discovery',
        stage: cat.stage,
        title: `🌿 Discovery: ${def.storyTitle}`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        desc: def.story.discoveryMoment
      });
      playSynth(523.25, 0.35, 'sine', 0.14);
      if (onShowToast) onShowToast(`🌿 Tahap Discovery selesai! Mulai mengenal kebiasaannya di Tahap 2.`);
    } else if (step === 2) {
      cat.missionProgress.gettingToKnowDone = true;
      cat.journeyStep = 3;
      cat.needs.hunger = clampNeed(cat.needs.hunger + 10);
      cat.needs.affection = clampNeed(cat.needs.affection + 10);
      cat.memories.push({
        id: 'mem_step2_' + Date.now(),
        type: 'getting_to_know',
        stage: cat.stage,
        title: `🐾 Mengenal Kebiasaan Khas`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        desc: def.story.habits
      });
      playSynth(587.33, 0.35, 'sine', 0.14);
      if (onShowToast) onShowToast(`🐾 Kamu makin mengenalnya! Lanjutkan ke Tahap 3: Building Trust.`);
    } else if (step === 3) {
      cat.missionProgress.buildingTrustDone = true;
      cat.journeyStep = 4;
      cat.needs.happiness = clampNeed(cat.needs.happiness + 12);
      cat.needs.affection = clampNeed(cat.needs.affection + 12);
      cat.memories.push({
        id: 'mem_step3_' + Date.now(),
        type: 'building_trust',
        stage: cat.stage,
        title: `💫 Kepercayaan Mulai Tumbuh`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        desc: def.story.trustJourney
      });
      playSynth(659.25, 0.4, 'triangle', 0.15);
      if (onShowToast) onShowToast(`💫 Kepercayaannya padamu telah tumbuh! Saatnya Tahap 4: Adoption.`);
    } else if (step === 4) {
      cat.missionProgress.adoptionDone = true;
      cat.adopted = true;
      cat.adoptedAt = cat.adoptedAt || Date.now();
      cat.journeyStep = 5;
      cat.needs.happiness = 95;
      cat.needs.affection = 90;
      cat.memories.push({
        id: 'mem_step4_' + Date.now(),
        type: 'adoption_scene',
        stage: cat.stage,
        title: `🏡 Momen Adopsi di Cat Garden`,
        date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
        desc: def.story.adoptionScene
      });
      playFanfare();
      if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight * 0.4);
      await saveCurrentState(true);
      renderAllViews();
      if (onShowToast) onShowToast(`🏡 Resmi diadopsi ke Cat Garden! Kini lanjut ke Tahap 5: Naming Moment.`);
      setTimeout(() => showNamingModal(cat.id), 320);
      return true;
    } else if (step === 5) {
      showNamingModal(cat.id);
      return true;
    }

    await saveCurrentState(true);
    renderAllViews();
    return true;
  }

  /**
   * Performs one of the 8 care activities (ONLY after Adoption + Naming by Syma).
   */
  function performCareActivity(activityType) {
    if (!assertSymaOwner('melakukan aktivitas perawatan kucing')) return false;
    const cat = getActiveCat();
    if (!cat.adopted || !cat.name) {
      if (cat.journeyStep === 5) {
        showNamingModal(cat.id);
      } else {
        if (onShowToast) onShowToast('🌱 Selesaikan tahap Adopsi & Naming Moment di tab Cerita terlebih dahulu!');
        switchTab('story');
      }
      return false;
    }
    if (isActionPlaying) return false;

    const def = getCatDef(cat.id);
    isActionPlaying = true;

    let toastText = '';
    let expGain = 15;
    let particleIcon = '✨';

    switch (activityType) {
      case 'feed':
        cat.needs.hunger = Math.min(100, cat.needs.hunger + 35);
        cat.needs.energy = Math.min(100, cat.needs.energy + 10);
        cat.needs.happiness = Math.min(100, cat.needs.happiness + 15);
        expGain = 18;
        particleIcon = '🐟';
        playSynth(440, 0.2, 'sine', 0.12);
        setTimeout(() => playSynth(587.33, 0.25, 'triangle', 0.15), 120);
        toastText = `🐟 ${cat.name} menikmati ${def.favoriteFood}! (+35 Kenyang)`;
        triggerGardenAnimation('nomnom');
        state.dailyQuests.feed++;
        break;

      case 'drink':
        cat.needs.thirst = Math.min(100, cat.needs.thirst + 40);
        cat.needs.cleanliness = Math.min(100, cat.needs.cleanliness + 5);
        cat.needs.energy = Math.min(100, cat.needs.energy + 5);
        expGain = 14;
        particleIcon = '💧';
        playSynth(659.25, 0.25, 'sine', 0.12);
        setTimeout(() => playSynth(783.99, 0.3, 'sine', 0.1), 100);
        toastText = `💧 ${cat.name} meminum air embun segar PINWHEEL. (+40 Segar)`;
        triggerGardenAnimation('drink');
        break;

      case 'bath':
        cat.needs.cleanliness = Math.min(100, cat.needs.cleanliness + 45);
        cat.needs.thirst = Math.min(100, cat.needs.thirst + 10);
        cat.needs.happiness = (cat.id === 6 || cat.id === 1)
          ? Math.min(100, cat.needs.happiness + 18)
          : Math.min(100, cat.needs.happiness + 5);
        expGain = 20;
        particleIcon = '🫧';
        playSynth(523.25, 0.3, 'triangle', 0.15);
        setTimeout(() => playSynth(880, 0.3, 'sine', 0.15), 180);
        toastText = `🛁 Mandi busa lembut membersihkan bulu ${cat.name}! (+45 Bersih)`;
        triggerGardenAnimation('bubbles');
        break;

      case 'brush':
        cat.needs.cleanliness = Math.min(100, cat.needs.cleanliness + 30);
        cat.needs.happiness = Math.min(100, cat.needs.happiness + 20);
        cat.needs.affection = Math.min(100, cat.needs.affection + 15);
        expGain = 16;
        particleIcon = '🪮';
        playSynth(587.33, 0.35, 'sine', 0.14);
        setTimeout(() => playSynth(783.99, 0.35, 'sine', 0.12), 150);
        toastText = `🪮 Menyisir lembut bulu ${cat.name}! (+30 Bersih, +15 Kasih)`;
        triggerGardenAnimation('brush');
        state.dailyQuests.brush++;
        break;

      case 'play':
        cat.needs.happiness = Math.min(100, cat.needs.happiness + 40);
        cat.needs.affection = Math.min(100, cat.needs.affection + 20);
        cat.needs.energy = Math.max(10, cat.needs.energy - 15);
        cat.needs.thirst = Math.max(10, cat.needs.thirst - 12);
        cat.needs.hunger = Math.max(10, cat.needs.hunger - 10);
        expGain = 22;
        particleIcon = '🧶';
        playSynth(659.25, 0.15, 'triangle', 0.18);
        setTimeout(() => playSynth(880, 0.2, 'triangle', 0.2), 100);
        setTimeout(() => playSynth(1046.5, 0.3, 'sine', 0.2), 200);
        toastText = `🧶 ${cat.name} bermain riang dengan ${def.favoriteToy}! (+40 Ceria)`;
        triggerGardenAnimation('play');
        state.dailyQuests.play++;
        break;

      case 'pet':
        cat.needs.affection = Math.min(100, cat.needs.affection + 25);
        cat.needs.happiness = Math.min(100, cat.needs.happiness + 15);
        expGain = 15;
        particleIcon = '🤍';
        playPurr();
        toastText = `🤍 Syma membelai hangat ${cat.name}... purrr (+25 Kasih Sayang)`;
        triggerGardenAnimation('hearts');
        state.dailyQuests.pet++;
        break;

      case 'sleep':
        cat.needs.energy = Math.min(100, cat.needs.energy + 50);
        cat.needs.hunger = Math.max(10, cat.needs.hunger - 15);
        cat.needs.thirst = Math.max(10, cat.needs.thirst - 15);
        expGain = 16;
        particleIcon = '💤';
        playSynth(329.63, 0.5, 'sine', 0.1);
        setTimeout(() => playSynth(392.00, 0.6, 'sine', 0.08), 200);
        toastText = `💤 ${cat.name} tertidur nyenyak dengan rasa aman... (+50 Energi)`;
        triggerGardenAnimation('sleep');
        break;

      case 'clean':
        cat.needs.cleanliness = Math.min(100, cat.needs.cleanliness + 35);
        cat.needs.happiness = Math.min(100, cat.needs.happiness + 10);
        expGain = 14;
        particleIcon = '🧹';
        playSynth(523.25, 0.25, 'sine', 0.12);
        setTimeout(() => playSynth(659.25, 0.3, 'sine', 0.12), 120);
        toastText = `🧹 Sudut taman dibersihkan hingga harum lavender! (+35 Bersih)`;
        triggerGardenAnimation('clean');
        break;
    }

    cat.careCount = (cat.careCount || 0) + 1;
    const prevStage = getCatGrowthStage(cat.growthExp);
    cat.growthExp += expGain;
    const newStage = getCatGrowthStage(cat.growthExp);

    spawnFloatingIndicator(`+${expGain} EXP ${particleIcon}`);

    if (newStage.stage > prevStage.stage) {
      cat.stage = newStage.stage;
      handleGrowthUp(cat, prevStage, newStage);
    } else if (onShowToast) {
      onShowToast(toastText);
    }

    saveCurrentState(false);
    renderAllViews();

    setTimeout(() => {
      isActionPlaying = false;
    }, 550);
    return true;
  }

  function handleGrowthUp(cat, prevStage, newStage) {
    playFanfare();
    if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight * 0.4);

    cat.memories.push({
      id: 'mem_' + Date.now(),
      type: newStage.stage === 4 ? 'graduation' : 'growth',
      stage: newStage.stage,
      title: `${newStage.badge} Bertumbuh: ${newStage.name}!`,
      date: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' }),
      desc: `${cat.name} bertumbuh penuh rasa aman dari ${prevStage.name} menjadi ${newStage.name} bersama Syma.`
    });

    saveCurrentState(true);
    showGrowthModal(cat, prevStage, newStage);
  }

  function showGrowthModal(cat, prevStage, newStage) {
    const modal = document.getElementById('cat-growth-modal');
    if (!modal) return;

    const titleEl = document.getElementById('cat-growth-title');
    const badgeEl = document.getElementById('cat-growth-badge');
    const descEl = document.getElementById('cat-growth-desc');
    const visualEl = document.getElementById('cat-growth-visual');
    const nextBannerEl = document.getElementById('cat-growth-next-banner');

    if (titleEl) {
      titleEl.textContent = newStage.stage === 4
        ? `👑 ${cat.name} TELAH DEWASA PENUH!`
        : `✨ SELAMAT! ${cat.name} BERTUMBUH!`;
    }
    if (badgeEl) {
      badgeEl.textContent = `${prevStage.badge} ${prevStage.name} ➔ ${newStage.badge} ${newStage.name}`;
    }
    if (descEl) {
      descEl.textContent = newStage.stage === 4
        ? `${cat.name} kini dewasa penuh dan berjalan-jalan bahagia di taman Cat Garden bersama penghuni lainnya.`
        : `${cat.name} semakin ceria dan sehat berkat perawatan Syma!`;
    }
    if (visualEl) {
      visualEl.innerHTML = renderCatSvg(getCatDef(cat.id), newStage.stage, 130);
    }
    if (nextBannerEl) {
      nextBannerEl.style.display = 'none';
    }

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
  }

  function triggerGardenAnimation(type) {
    const stageContainer = document.getElementById('cat-sanctuary-stage');
    if (!stageContainer) return;

    const fx = document.createElement('div');
    fx.className = `cat-stage-fx fx-${type}`;
    stageContainer.appendChild(fx);
    setTimeout(() => {
      try { stageContainer.removeChild(fx); } catch (_) {}
    }, 1500);
  }

  function spawnFloatingIndicator(text) {
    const stageContainer = document.getElementById('cat-sanctuary-stage');
    if (!stageContainer) return;
    const span = document.createElement('div');
    span.className = 'cat-floating-pill';
    span.textContent = text;
    span.style.left = '50%';
    span.style.top = '40%';
    stageContainer.appendChild(span);
    setTimeout(() => {
      try { stageContainer.removeChild(span); } catch (_) {}
    }, 1200);
  }

  function renderCatSvg(def, stageLevel = 1, size = 90) {
    const scale = stageLevel === 1 ? 0.72 : stageLevel === 2 ? 0.88 : stageLevel === 3 ? 1.05 : 1.25;
    const bodyColor = def.colorHex || '#ffffff';
    const accentColor = def.accentHex || '#d8b4fe';
    const eyeColor = def.eyeColor || '#a855f7';
    const isAdult = stageLevel === 4;

    return `
      <svg class="cat-chibi-svg stage-${stageLevel}" viewBox="0 0 120 120" width="${size}" height="${size}" style="transform: scale(${scale}); transform-origin: center bottom;">
        <defs>
          <radialGradient id="glow_${def.id}_${size}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.45" />
            <stop offset="100%" stop-color="${accentColor}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="42" ry="7" fill="rgba(10,5,24,0.35)" />
        <circle cx="60" cy="65" r="54" fill="url(#glow_${def.id}_${size})" />
        ${isAdult && (def.id === 1 || def.id === 10) ? `
          <g class="nine-tails-aura" opacity="0.85">
            <path d="M60 85 Q20 50 15 25 Q35 45 60 75" stroke="${accentColor}" stroke-width="6" fill="none" stroke-linecap="round" />
            <path d="M60 85 Q25 40 30 18 Q45 40 60 75" stroke="${bodyColor}" stroke-width="7" fill="none" stroke-linecap="round" />
            <path d="M60 85 Q100 50 105 25 Q85 45 60 75" stroke="${accentColor}" stroke-width="6" fill="none" stroke-linecap="round" />
            <path d="M60 85 Q95 40 90 18 Q75 40 60 75" stroke="${bodyColor}" stroke-width="7" fill="none" stroke-linecap="round" />
          </g>
        ` : `
          <path class="cat-tail-anim" d="M68 95 C88 95 105 85 98 62 C92 45 84 55 86 66 C88 77 75 88 66 88" fill="${accentColor}" stroke="${bodyColor}" stroke-width="2" />
        `}
        <ellipse cx="60" cy="85" rx="30" ry="24" fill="${bodyColor}" stroke="${accentColor}" stroke-width="2.5" />
        <ellipse cx="60" cy="87" rx="18" ry="14" fill="${accentColor}" opacity="0.35" />
        <ellipse cx="46" cy="103" rx="8" ry="6" fill="${bodyColor}" stroke="${accentColor}" stroke-width="1.5" />
        <ellipse cx="74" cy="103" rx="8" ry="6" fill="${bodyColor}" stroke="${accentColor}" stroke-width="1.5" />
        <circle cx="60" cy="50" r="28" fill="${bodyColor}" stroke="${accentColor}" stroke-width="2.5" />
        <polygon points="36,36 44,12 55,28" fill="${bodyColor}" stroke="${accentColor}" stroke-width="2" />
        <polygon points="39,32 45,18 52,28" fill="${accentColor}" opacity="0.6" />
        <polygon points="84,36 76,12 65,28" fill="${bodyColor}" stroke="${accentColor}" stroke-width="2" />
        <polygon points="81,32 75,18 68,28" fill="${accentColor}" opacity="0.6" />
        ${isAdult ? `
          <polygon points="60,25 62,31 68,31 63,35 65,41 60,37 55,41 57,35 52,31 58,31" fill="#fbbf24" stroke="#f59e0b" stroke-width="1" />
        ` : stageLevel === 1 ? `
          <circle cx="60" cy="30" r="3" fill="#fb7185" />
        ` : `
          <path d="M57 32 Q60 28 63 32" stroke="${accentColor}" stroke-width="2" fill="none" />
        `}
        <ellipse cx="48" cy="50" rx="5.5" ry="7" fill="${eyeColor}" />
        <circle cx="46.5" cy="48" r="2.2" fill="#ffffff" />
        <circle cx="50" cy="53" r="1" fill="#ffffff" />
        <ellipse cx="72" cy="50" rx="5.5" ry="7" fill="${eyeColor}" />
        <circle cx="70.5" cy="48" r="2.2" fill="#ffffff" />
        <circle cx="74" cy="53" r="1" fill="#ffffff" />
        <ellipse cx="41" cy="57" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.4" />
        <ellipse cx="79" cy="57" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.4" />
        <polygon points="60,56 57.5,53 62.5,53" fill="#f43f5e" />
        <path d="M56 58 Q60 62 60 58 Q60 62 64 58" fill="none" stroke="#475569" stroke-width="1.8" stroke-linecap="round" />
        <line x1="33" y1="53" x2="20" y2="50" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" />
        <line x1="33" y1="57" x2="18" y2="58" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" />
        <line x1="87" y1="53" x2="100" y2="50" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" />
        <line x1="87" y1="57" x2="102" y2="58" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" />
        <path d="M43 72 Q60 78 77 72" stroke="#e11d48" stroke-width="3" fill="none" />
        <circle cx="60" cy="76" r="3.5" fill="#fbbf24" stroke="#d97706" stroke-width="1" />
      </svg>
    `;
  }

  function renderAccessBanner() {
    const banner = document.getElementById('cat-garden-access-banner');
    if (!banner) return;
    if (isOwnerSyma()) {
      banner.className = 'cat-access-banner owner-mode';
      banner.innerHTML = `✨ <strong>Mode Pemilik (Syma)</strong> — Jalankan misi cerita, adopsi, beri nama, dan rawat kesepuluh kucing PINWHEEL.`;
    } else {
      banner.className = 'cat-access-banner visitor-mode';
      banner.innerHTML = `👁️ <strong>Mode Pengunjung</strong> — Kamu dapat melihat kucing yang telah diadopsi & membaca cerita yang sudah terbuka. Hanya <strong>Syma</strong> yang dapat menjalankan misi, adopsi, penamaan, dan perawatan.`;
    }
  }

  /**
   * Render Tab: Cerita & Perjalanan 5 Tahap
   */
  function renderStoryView() {
    const activeCat = getActiveCat();
    const def = getCatDef(activeCat.id);
    const owner = isOwnerSyma();

    const catNameEl = document.getElementById('cat-garden-active-name');
    if (catNameEl) catNameEl.textContent = getDisplayCatTitle(activeCat, def);

    const chapterEl = document.getElementById('cat-story-chapter-tag');
    const titleEl = document.getElementById('cat-story-main-title');
    const epithetEl = document.getElementById('cat-story-epithet');
    const avatarEl = document.getElementById('cat-story-avatar-box');
    const stepperEl = document.getElementById('cat-story-stepper');
    const missionBoxEl = document.getElementById('cat-story-mission-box');
    const narrativeBodyEl = document.getElementById('cat-story-full-narrative');

    if (chapterEl) chapterEl.textContent = `${def.chapterLabel} dari 10 · ${activeCat.adopted ? (activeCat.name ? `Diadopsi (${activeCat.name})` : 'Menunggu Penamaan Syma') : 'Dalam Perjalanan Penyelamatan'}`;
    if (titleEl) titleEl.textContent = `${def.icon} ${def.storyTitle}`;
    if (epithetEl) epithetEl.textContent = activeCat.name ? `Nama Pilihan Syma: ${activeCat.name} (${def.localBreed})` : `Belum Bernama · ${def.epithet}`;
    if (avatarEl) avatarEl.innerHTML = renderCatSvg(def, activeCat.stage || 1, 96);

    if (stepperEl) {
      stepperEl.innerHTML = JOURNEY_STAGE_DEFS.map(st => {
        const isDone = activeCat.journeyStep > st.step || activeCat.journeyCompleted;
        const isCurrent = !activeCat.journeyCompleted && activeCat.journeyStep === st.step;
        return `
          <div class="cat-journey-step-pill ${isDone ? 'done' : isCurrent ? 'current' : 'upcoming'}">
            <span>${isDone ? '✓' : st.badge}</span>
            <span>${st.step}. ${st.label}</span>
          </div>
        `;
      }).join('');
    }

    if (missionBoxEl) {
      if (activeCat.journeyCompleted) {
        const nextCat = state.cats.find(c => c.id === activeCat.id + 1);
        const nextDef = nextCat ? getCatDef(nextCat.id) : null;
        missionBoxEl.innerHTML = `
          <div class="cat-story-completed-card">
            <div class="cat-story-closing-quote">“${def.story.closingQuote}”</div>
            <div class="cat-story-completed-actions">
              <button type="button" class="pinwheel-action-btn primary" id="btn-cat-goto-care-after-story">
                🐾 Rawat ${activeCat.name} di Taman
              </button>
              ${owner ? `
                <button type="button" class="pinwheel-action-btn" id="btn-cat-rename-from-story">
                  ✏️ Ganti Nama
                </button>
              ` : ''}
              ${nextCat && nextCat.unlocked ? `
                <button type="button" class="pinwheel-action-btn primary" id="btn-cat-open-next-chapter">
                  📖 Lanjut ke ${nextDef.chapterLabel}: ${nextDef.storyTitle} →
                </button>
              ` : ''}
            </div>
          </div>
        `;
        document.getElementById('btn-cat-goto-care-after-story')?.addEventListener('click', () => switchTab('care'));
        document.getElementById('btn-cat-rename-from-story')?.addEventListener('click', () => showNamingModal(activeCat.id));
        document.getElementById('btn-cat-open-next-chapter')?.addEventListener('click', () => selectCat(nextCat.id, 'story'));
      } else {
        const stageInfo = def.story.stages.find(s => s.step === activeCat.journeyStep) || def.story.stages[0];
        missionBoxEl.innerHTML = `
          <div class="cat-story-mission-card">
            <div class="cat-mission-kicker">${stageInfo.title}</div>
            <p class="cat-mission-narrative">${stageInfo.narrative}</p>
            <div class="cat-mission-task-box">
              <strong>${stageInfo.missionTitle}</strong>
              <span>${stageInfo.missionHint}</span>
            </div>
            <button type="button" class="pinwheel-action-btn primary cat-mission-action-btn" id="btn-cat-advance-journey" ${owner ? '' : 'disabled'}>
              ${owner ? stageInfo.actionLabel : '🔒 Hanya Syma yang dapat menjalankan misi ini'}
            </button>
          </div>
        `;
        document.getElementById('btn-cat-advance-journey')?.addEventListener('click', () => {
          advanceJourneyStep(activeCat.id);
        });
      }
    }

    if (narrativeBodyEl) {
      const s = def.story;
      const step = activeCat.journeyStep;
      narrativeBodyEl.innerHTML = `
        <div class="cat-story-chapter-section">
          <h5>🌙 Latar Belakang Kehidupan</h5>
          <p>${s.background}</p>
        </div>
        <div class="cat-story-chapter-section">
          <h5>🌧️ Peristiwa Pembentuk Hati</h5>
          <p>${s.shapingEvent}</p>
        </div>
        <div class="cat-story-chapter-section">
          <h5>🐾 Kepribadian & Kebiasaan Unik</h5>
          <p>${s.habits}</p>
        </div>
        <div class="cat-story-chapter-section">
          <h5>🔍 Momen Pertama Ditemukan Syma & Alasan Butuh Rumah</h5>
          <p>${s.discoveryMoment}</p>
          <p style="margin-top:6px;">${s.whyHomeNeeded}</p>
        </div>
        ${(step >= 3 || activeCat.journeyCompleted) ? `
          <div class="cat-story-chapter-section revealed">
            <h5>💫 Perjalanan Membangun Kepercayaan</h5>
            <p>${s.trustJourney}</p>
          </div>
        ` : `<div class="cat-story-chapter-locked">🔒 Selesaikan Tahap 2 untuk membuka lanjutan kisah kepercayaan...</div>`}
        ${(step >= 4 || activeCat.adopted || activeCat.journeyCompleted) ? `
          <div class="cat-story-chapter-section revealed">
            <h5>🏡 Adegan Momen Adopsi</h5>
            <p>${s.adoptionScene}</p>
          </div>
        ` : `<div class="cat-story-chapter-locked">🔒 Adegan adopsi terbuka saat mencapai Tahap 4 (Adoption)...</div>`}
      `;
    }
  }

  /**
   * Render Main Sanctuary Interactive View (Taman Perawatan)
   */
  function renderCareView() {
    const activeCat = getActiveCat();
    const def = getCatDef(activeCat.id);
    const growth = getCatGrowthStage(activeCat.growthExp);
    const owner = isOwnerSyma();
    const canCare = owner && activeCat.adopted && Boolean(activeCat.name);

    const catNameEl = document.getElementById('cat-garden-active-name');
    const stageBadgeEl = document.getElementById('cat-garden-stage-badge');
    const breedTagEl = document.getElementById('cat-garden-breed-tag');
    if (catNameEl) catNameEl.textContent = getDisplayCatTitle(activeCat, def);
    if (stageBadgeEl) stageBadgeEl.textContent = `${growth.badge} ${growth.name}`;
    if (breedTagEl) breedTagEl.textContent = `${def.icon} ${def.storyTitle} · ${def.localBreed}`;

    // Story quick banner inside Care tab
    const careStoryHint = document.getElementById('cat-care-story-banner');
    if (careStoryHint) {
      if (!activeCat.adopted || !activeCat.name) {
        const curStageDef = JOURNEY_STAGE_DEFS.find(s => s.step === activeCat.journeyStep) || JOURNEY_STAGE_DEFS[0];
        careStoryHint.style.display = 'flex';
        careStoryHint.innerHTML = `
          <div>
            <strong>📖 Perjalanan ${def.chapterLabel} (${def.storyTitle}) — Tahap ${curStageDef.step}/5: ${curStageDef.label}</strong>
            <div style="font-size:0.78rem; color:#e2e8f0; margin-top:2px;">
              Selesaikan perjalanan hingga Adopsi & Naming Moment sebelum perawatan penuh dimulai.
            </div>
          </div>
          <button type="button" class="pinwheel-action-btn primary" id="btn-care-banner-open-story">Buka Cerita & Misi</button>
        `;
        document.getElementById('btn-care-banner-open-story')?.addEventListener('click', () => switchTab('story'));
      } else {
        careStoryHint.style.display = 'none';
      }
    }

    // Toggle care buttons interactivity based on Syma ownership & adoption completion
    ['feed', 'drink', 'bath', 'brush', 'play', 'pet', 'sleep', 'clean'].forEach(act => {
      const btn = document.getElementById(`btn-cat-act-${act}`);
      if (btn) btn.disabled = !canCare;
    });

    // Growth EXP Bar
    const expFill = document.getElementById('cat-growth-progress-fill');
    const expText = document.getElementById('cat-growth-progress-text');
    const maxExp = growth.stage < 4 ? GROWTH_STAGES[growth.stage].expThreshold : 450;
    const minExp = growth.stage === 1 ? 0 : GROWTH_STAGES[growth.stage - 1].expThreshold;
    const currentInStage = activeCat.growthExp - minExp;
    const neededInStage = maxExp - minExp;
    const pct = growth.stage === 4 ? 100 : Math.min(100, Math.max(0, Math.round((currentInStage / neededInStage) * 100)));

    if (expFill) expFill.style.width = `${pct}%`;
    if (expText) {
      expText.textContent = growth.stage === 4
        ? `👑 Dewasa Penuh (Maksimal • 450+ EXP)`
        : `${activeCat.growthExp} / ${maxExp} EXP (${pct}%) Menuju ${GROWTH_STAGES[growth.stage].name}`;
    }

    // Needs Bars
    [
      { id: 'hunger', val: activeCat.needs.hunger },
      { id: 'thirst', val: activeCat.needs.thirst },
      { id: 'energy', val: activeCat.needs.energy },
      { id: 'happiness', val: activeCat.needs.happiness },
      { id: 'cleanliness', val: activeCat.needs.cleanliness },
      { id: 'affection', val: activeCat.needs.affection }
    ].forEach(m => {
      const fill = document.getElementById(`cat-need-${m.id}-fill`);
      const valText = document.getElementById(`cat-need-${m.id}-val`);
      if (fill) fill.style.width = `${m.val}%`;
      if (valText) valText.textContent = `${m.val}%`;
    });

    const stageCatEl = document.getElementById('cat-sanctuary-center-cat');
    if (stageCatEl) {
      stageCatEl.innerHTML = renderCatSvg(def, activeCat.stage, 120);
    }

    const speechEl = document.getElementById('cat-sanctuary-speech');
    if (speechEl) {
      let dialogue = def.dialogue.idle;
      if (!activeCat.adopted) dialogue = `(${def.epithet}) ${def.story.discoveryMoment.slice(0, 95)}...`;
      else if (activeCat.needs.hunger < 35) dialogue = def.dialogue.hungry;
      else if (activeCat.needs.thirst < 35) dialogue = def.dialogue.thirsty;
      else if (activeCat.needs.energy < 30) dialogue = def.dialogue.sleepy;
      else if (activeCat.needs.cleanliness < 40) dialogue = def.dialogue.dirty;
      else if (activeCat.needs.happiness > 75 && activeCat.needs.affection > 75) dialogue = def.dialogue.happy;
      speechEl.textContent = `"${dialogue}"`;
    }

    // Resident Adopted/Named Cats roaming the garden
    const gardenResidents = state.cats.filter(c => c.unlocked && c.adopted && c.name && c.id !== activeCat.id);
    const residentsContainer = document.getElementById('cat-garden-residents-layer');
    if (residentsContainer) {
      residentsContainer.innerHTML = '';
      gardenResidents.forEach((c, idx) => {
        const cDef = getCatDef(c.id);
        const el = document.createElement('div');
        el.className = 'cat-resident-bubble';
        el.style.left = `${14 + ((idx * 22) % 76)}%`;
        el.style.bottom = `${18 + ((idx * 13) % 34)}%`;
        el.title = `${c.name} (${cDef.storyTitle})`;
        el.innerHTML = `
          ${renderCatSvg(cDef, c.stage || 1, 52)}
          <span class="resident-tag">${c.name}</span>
        `;
        el.addEventListener('click', () => {
          playPurr();
          if (onShowToast) onShowToast(`🤍 ${c.name} (${cDef.storyTitle}) mendengkur hangat di Cat Garden!`);
        });
        residentsContainer.appendChild(el);
      });
    }
  }

  /**
   * Render Profile, Full Story & Memories View
   */
  function renderProfileView() {
    const activeCat = getActiveCat();
    const def = getCatDef(activeCat.id);
    const growth = getCatGrowthStage(activeCat.growthExp);
    const owner = isOwnerSyma();

    const profAvatar = document.getElementById('cat-prof-avatar-box');
    const profName = document.getElementById('cat-prof-title');
    const profBreed = document.getElementById('cat-prof-breed');
    const profStage = document.getElementById('cat-prof-stage');
    const profTrait = document.getElementById('cat-prof-trait');
    const profFavToy = document.getElementById('cat-prof-favtoy');
    const profFavFood = document.getElementById('cat-prof-favfood');
    const profTotalCare = document.getElementById('cat-prof-totalcare');
    const profMemoryList = document.getElementById('cat-prof-memory-timeline');
    const profStoryBox = document.getElementById('cat-prof-story-summary');
    const btnRename = document.getElementById('btn-cat-prof-rename');

    if (profAvatar) profAvatar.innerHTML = renderCatSvg(def, activeCat.stage, 110);
    if (profName) profName.textContent = getDisplayCatTitle(activeCat, def);
    if (profBreed) profBreed.textContent = `${def.icon} ${def.storyTitle} · ${def.localBreed}`;
    if (profStage) profStage.textContent = activeCat.journeyCompleted ? `🏡 Diadopsi • ${growth.badge} ${growth.name}` : `📖 Perjalanan Tahap ${activeCat.journeyStep}/5`;
    if (profTrait) profTrait.textContent = def.personality;
    if (profFavToy) profFavToy.textContent = def.favoriteToy;
    if (profFavFood) profFavFood.textContent = def.favoriteFood;
    if (profTotalCare) profTotalCare.textContent = `${activeCat.careCount || 0} Kali Aktivitas`;

    if (btnRename) {
      btnRename.style.display = (owner && activeCat.adopted) ? 'inline-flex' : 'none';
      btnRename.onclick = () => showNamingModal(activeCat.id);
    }

    if (profStoryBox) {
      const s = def.story;
      profStoryBox.innerHTML = `
        <div class="cat-prof-story-inner">
          <div style="font-weight:700; color:#fde68a; margin-bottom:6px;">📖 ${def.chapterLabel}: ${def.storyTitle}</div>
          <p style="font-size:0.84rem; line-height:1.6; color:#e2e8f0; margin:0 0 8px;">${s.background}</p>
          <p style="font-size:0.82rem; line-height:1.55; color:#cbd5e1; margin:0 0 8px;"><strong>Kebiasaan Unik:</strong> ${s.habits}</p>
          ${activeCat.journeyCompleted ? `<blockquote class="cat-story-closing-quote" style="margin:8px 0 0;">“${s.closingQuote}”</blockquote>` : ''}
        </div>
      `;
    }

    if (profMemoryList) {
      profMemoryList.innerHTML = '';
      if (!activeCat.memories || activeCat.memories.length === 0) {
        profMemoryList.innerHTML = '<div style="color: #94a3b8; font-size: 0.82rem; padding: 12px;">Belum ada kenangan tercatat. Jalankan tahap cerita & perawatan untuk mencatat momen baru.</div>';
      } else {
        activeCat.memories.slice().reverse().forEach(mem => {
          const item = document.createElement('div');
          item.className = 'cat-memory-timeline-item';
          item.innerHTML = `
            <div class="cat-memory-dot">✧</div>
            <div class="cat-memory-content">
              <div class="cat-memory-header">
                <span class="cat-memory-title">${mem.title}</span>
                <span class="cat-memory-date">${mem.date}</span>
              </div>
              <p class="cat-memory-desc">${mem.desc}</p>
            </div>
          `;
          profMemoryList.appendChild(item);
        });
      }
    }
  }

  /**
   * Render 10 Cats Sequential Chapters Collection View
   */
  function renderCollectionView() {
    const grid = document.getElementById('cat-collection-10-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const completedCount = state.cats.filter(c => c.unlocked && c.journeyCompleted).length;
    const headerCount = document.getElementById('cat-collection-adult-count');
    if (headerCount) headerCount.textContent = `${completedCount} / 10 Terbuka & Diadopsi`;

    state.cats.forEach((cat) => {
      const def = getCatDef(cat.id);
      const isCurrent = cat.id === state.activeCatId;
      const isCompleted = cat.journeyCompleted;
      const card = document.createElement('div');
      card.className = `cat-card-slot ${cat.unlocked ? (isCompleted ? 'completed' : 'active') : 'locked'} ${isCurrent ? 'selected-cat' : ''}`;

      if (cat.unlocked) {
        const curStage = JOURNEY_STAGE_DEFS.find(s => s.step === cat.journeyStep) || JOURNEY_STAGE_DEFS[0];
        card.innerHTML = `
          <div class="cat-slot-status-badge ${isCompleted ? 'badge-completed' : 'badge-active'}">
            ${isCompleted ? '🏡 Resmi di Taman' : `📖 Tahap ${curStage.step}/5`}
          </div>
          <div class="cat-slot-avatar">
            ${renderCatSvg(def, cat.stage, 70)}
          </div>
          <div class="cat-slot-info">
            <h4 class="cat-slot-name">${cat.name || def.storyTitle}</h4>
            <span class="cat-slot-breed">${def.chapterLabel} · ${cat.name ? def.storyTitle : def.epithet}</span>
            <div class="cat-slot-exp-mini">
              <span>${cat.adopted ? 'Diadopsi ✓' : curStage.label}</span>
              <span>Kasih: ${cat.needs.affection}%</span>
            </div>
          </div>
        `;

        card.addEventListener('click', () => {
          selectCat(cat.id, 'story');
        });
      } else {
        card.innerHTML = `
          <div class="cat-slot-status-badge badge-locked">🔒 Bab ${cat.id} Terkunci</div>
          <div class="cat-slot-avatar locked-silhouette">
            <span style="font-size: 2.2rem; filter: grayscale(1) opacity(0.35);">🐱</span>
          </div>
          <div class="cat-slot-info">
            <h4 class="cat-slot-name" style="color: #94a3b8;">${def.chapterLabel} · ${def.storyTitle}</h4>
            <span class="cat-slot-breed" style="color: #64748b;">Kisah Menunggu di Balik Gerbang</span>
            <span class="cat-slot-unlock-req">Terbuka setelah Kucing #${cat.id - 1} diadopsi & dinamai Syma</span>
          </div>
        `;
      }

      grid.appendChild(card);
    });
  }

  /**
   * Render Daily Care Checklist
   */
  function renderDailyView() {
    const list = document.getElementById('cat-daily-quest-list');
    if (!list) return;
    const owner = isOwnerSyma();

    const quests = [
      { id: 'feed', title: 'Beri Makan Lezat 🐟', target: 2, current: state.dailyQuests.feed || 0 },
      { id: 'play', title: 'Ajak Bermain Mainan Taman 🧶', target: 1, current: state.dailyQuests.play || 0 },
      { id: 'brush', title: 'Sisir Bulu Sampai Berkilau 🪮', target: 1, current: state.dailyQuests.brush || 0 },
      { id: 'pet', title: 'Beri Elusan Penuh Kasih 🤍', target: 3, current: state.dailyQuests.pet || 0 }
    ];

    list.innerHTML = '';
    let allDone = true;

    quests.forEach(q => {
      const isDone = q.current >= q.target;
      if (!isDone) allDone = false;
      const row = document.createElement('div');
      row.className = `cat-daily-quest-row ${isDone ? 'done' : ''}`;
      row.innerHTML = `
        <div class="quest-checkbox">${isDone ? '✓' : '○'}</div>
        <div class="quest-content">
          <div class="quest-title">${q.title}</div>
          <div class="quest-progress">${Math.min(q.target, q.current)} / ${q.target} Selesai</div>
        </div>
        <div class="quest-reward">+15 Kasih Sayang</div>
      `;
      list.appendChild(row);
    });

    const bonusBtn = document.getElementById('btn-claim-daily-bonus');
    if (bonusBtn) {
      if (!owner) {
        bonusBtn.disabled = true;
        bonusBtn.textContent = '🔒 Mode Pengunjung (Khusus Syma)';
        bonusBtn.onclick = null;
      } else if (allDone && !state.dailyQuests.claimed) {
        bonusBtn.disabled = false;
        bonusBtn.textContent = '🎁 Klaim Berkah Harian Sanctuary (+50 EXP)!';
        bonusBtn.onclick = async () => {
          if (!assertSymaOwner('mengklaim berkah harian')) return;
          state.dailyQuests.claimed = true;
          const activeCat = getActiveCat();
          activeCat.growthExp += 50;
          activeCat.needs.affection = Math.min(100, activeCat.needs.affection + 25);
          await saveCurrentState(true);
          playFanfare();
          if (onShowToast) onShowToast('🎉 Berkah harian diklaim! +50 EXP & +25 Kasih Sayang.');
          renderAllViews();
        };
      } else if (state.dailyQuests.claimed) {
        bonusBtn.disabled = true;
        bonusBtn.textContent = '✓ Berkah Harian Sudah Diklaim Hari Ini';
        bonusBtn.onclick = null;
      } else {
        bonusBtn.disabled = true;
        bonusBtn.textContent = 'Selesaikan Seluruh Rutinitas untuk Membuka Bonus';
        bonusBtn.onclick = null;
      }
    }
  }

  function selectCat(catId, nextTab = null) {
    const cat = state.cats.find(c => c.id === catId);
    if (!cat || !cat.unlocked) {
      if (onShowToast) onShowToast(`🔒 Kucing #${catId} baru terbuka setelah perjalanan Kucing #${catId - 1} selesai.`);
      return false;
    }
    state.activeCatId = cat.id;
    if (isOwnerSyma()) {
      saveCurrentState(false);
    }
    playSynth(587.33, 0.25, 'sine', 0.12);
    if (nextTab) switchTab(nextTab);
    else renderAllViews();
    return true;
  }

  function switchTab(tabKey) {
    activeTab = tabKey;
    ['story', 'care', 'profile', 'collection', 'daily'].forEach(t => {
      const btn = document.getElementById(`cat-tab-btn-${t}`);
      const panel = document.getElementById(`cat-panel-${t}`);
      if (btn) btn.classList.toggle('active', t === tabKey);
      if (panel) {
        if (t === tabKey) {
          panel.style.display = 'block';
          panel.classList.add('active');
        } else {
          panel.style.display = 'none';
          panel.classList.remove('active');
        }
      }
    });

    playSynth(523.25, 0.15, 'sine', 0.08);
    renderAllViews();
  }

  function renderAllViews() {
    renderAccessBanner();
    renderCareView();
    if (activeTab === 'story') renderStoryView();
    if (activeTab === 'profile') renderProfileView();
    if (activeTab === 'collection') renderCollectionView();
    if (activeTab === 'daily') renderDailyView();

    try {
      const fishIconEl = document.getElementById('cat-garden-aquarium-fish-icon');
      const fishStateRaw = localStorage.getItem(`olu_fishing_v2_${currentOwnerUid}`) || localStorage.getItem('olu_fishing_v2_abil');
      if (fishStateRaw && fishIconEl) {
        const fishState = JSON.parse(fishStateRaw);
        const curFishId = fishState.selectedAquariumFish || 'koi';
        const icons = {
          koi: '🎏', goldfish: '🐟', minnow: '🐟', moonfin: '🌙', silvertail: '✨',
          bluebell_fish: '🔔', stardust_koi: '🌌', twilight_fish: '🌅',
          celestial_fish: '🌟', aurora_koi: '🏮'
        };
        fishIconEl.textContent = icons[curFishId] || '🐟';
      }
    } catch (_) {}
  }

  async function openCatGarden(uidOverride = null) {
    if (uidOverride) currentOwnerUid = uidOverride;
    const overlay = document.getElementById('pinwheel-catgarden-overlay');
    if (overlay) {
      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
    }

    await hydrateCloudState();

    playSynth(523.25, 0.4, 'sine', 0.14);
    setTimeout(() => playSynth(659.25, 0.4, 'triangle', 0.14), 140);
    if (onTriggerSparkle) onTriggerSparkle(window.innerWidth / 2, window.innerHeight * 0.35);
    if (onShowToast) {
      onShowToast(
        isOwnerSyma()
          ? '🐱 Selamat datang di Cat Garden Syma — 10 Jiwa, 10 Cerita ✨'
          : '🐱 Mengunjungi Cat Garden Syma (Mode Baca Pengunjung) ✨'
      );
    }

    switchTab(activeTab || 'story');
    renderAllViews();
  }

  function closeCatGarden() {
    const overlay = document.getElementById('pinwheel-catgarden-overlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.setAttribute('aria-hidden', 'true');
    }
    const namingModal = document.getElementById('cat-naming-modal');
    if (namingModal) {
      namingModal.classList.remove('active');
      namingModal.setAttribute('aria-hidden', 'true');
    }
    playSynth(440, 0.25, 'sine', 0.08);
  }

  function bindEvents() {
    ['story', 'care', 'profile', 'collection', 'daily'].forEach(t => {
      const btn = document.getElementById(`cat-tab-btn-${t}`);
      if (btn) btn.addEventListener('click', () => switchTab(t));
    });

    const btnClose = document.getElementById('btn-close-catgarden-overlay');
    if (btnClose) btnClose.addEventListener('click', closeCatGarden);

    ['feed', 'drink', 'bath', 'brush', 'play', 'pet', 'sleep', 'clean'].forEach(act => {
      const btn = document.getElementById(`btn-cat-act-${act}`);
      if (btn) btn.addEventListener('click', () => performCareActivity(act));
    });

    const centerCatEl = document.getElementById('cat-sanctuary-center-cat');
    if (centerCatEl) {
      centerCatEl.addEventListener('click', () => {
        if (isOwnerSyma()) {
          const cat = getActiveCat();
          if (cat.adopted && cat.name) performCareActivity('pet');
          else advanceJourneyStep(cat.id);
        } else {
          playPurr();
          if (onShowToast) onShowToast('🤍 Mode Pengunjung: Kucing tersenyum hangat padamu.');
        }
      });
    }

    const btnConfirmNaming = document.getElementById('btn-cat-confirm-naming');
    if (btnConfirmNaming) {
      btnConfirmNaming.addEventListener('click', () => {
        const modal = document.getElementById('cat-naming-modal');
        const targetId = Number(modal?.dataset?.targetCatId) || state.activeCatId;
        const inputEl = document.getElementById('cat-naming-input');
        completeNaming(targetId, inputEl?.value);
      });
    }

    const btnCancelNaming = document.getElementById('btn-cat-cancel-naming');
    if (btnCancelNaming) {
      btnCancelNaming.addEventListener('click', () => {
        const modal = document.getElementById('cat-naming-modal');
        if (modal) {
          modal.classList.remove('active');
          modal.setAttribute('aria-hidden', 'true');
        }
      });
    }

    const aquariumProp = document.getElementById('cat-garden-aquarium-prop');
    if (aquariumProp) {
      aquariumProp.addEventListener('click', () => {
        playSynth(659.25, 0.25, 'sine', 0.12);
        const speechEl = document.getElementById('cat-sanctuary-speech');
        if (speechEl) {
          speechEl.textContent = `"Mew~ ikan di akuarium ini berasal dari The Whispering Pond! Berenang begitu tenang... 🫧🐟"`;
        }
        if (onShowToast) onShowToast('🫧 Akuarium terhubung dengan hasil tangkapan The Whispering Pond!');
      });
    }

    const btnCloseGrowth = document.getElementById('btn-close-growth-modal');
    if (btnCloseGrowth) {
      btnCloseGrowth.addEventListener('click', () => {
        const modal = document.getElementById('cat-growth-modal');
        if (modal) {
          modal.classList.remove('active');
          modal.setAttribute('aria-hidden', 'true');
        }
      });
    }

    if (typeof onUniverseStateChange === 'function') {
      unsubUniverseState = onUniverseStateChange((univState) => {
        syncFromSharedUniverseState(univState);
      });
    }
  }

  bindEvents();

  return {
    openCatGarden,
    closeCatGarden,
    advanceJourneyStep,
    performCareActivity,
    completeNaming,
    showNamingModal,
    selectCat,
    switchTab,
    isOwnerSyma,
    hydrateCloudState,
    getState: () => state,
    resetProgress: async () => {
      if (!assertSymaOwner('mengatur ulang progres Cat Garden')) return false;
      state = createDefaultState();
      await saveCurrentState(true);
      renderAllViews();
      return true;
    },
    destroy: () => {
      if (typeof unsubUniverseState === 'function') unsubUniverseState();
    }
  };
}
