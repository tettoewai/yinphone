import 'dotenv/config';
import { hash, argon2id } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client.js';
import type { OrderStatus, ProductSize } from '@/generated/prisma/enums.js';
import { DAY_MS, startOfYangonDay } from '@/admin/yangon-time.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// ---------- Channels ----------
// Placeholder handles: replace with the real shop accounts before go-live.
const channels = [
  {
    slug: 'messenger',
    nameMy: 'Messenger',
    nameEn: 'Messenger',
    url: 'https://m.me/burmeseaura',
    sortOrder: 1,
  },
  {
    slug: 'viber',
    nameMy: 'Viber',
    nameEn: 'Viber',
    url: 'viber://chat?number=%2B95XXXXXXXXX',
    sortOrder: 2,
  },
  {
    slug: 'telegram',
    nameMy: 'Telegram',
    nameEn: 'Telegram',
    url: 'https://t.me/burmeseaura',
    sortOrder: 3,
  },
];

// ---------- Categories ----------
// The product lines the shop actually sells, taken from its Facebook page
// (https://www.facebook.com/dresstoslay.chaton). Product names stay in the
// brand's own English so the storefront, the admin console and the page all
// agree.
const categories = [
  { slug: 'tops', nameMy: 'အင်္ကျီများ', nameEn: 'Tops', sortOrder: 1 },
  { slug: 'dresses', nameMy: 'ဂါဝန်', nameEn: 'Dresses', sortOrder: 2 },
  {
    slug: 'bottoms',
    nameMy: 'ဘောင်းဘီနှင့် စကတ်',
    nameEn: 'Pants & Skirts',
    sortOrder: 3,
  },
  {
    slug: 'outerwear',
    nameMy: 'အင်္ကျီအပေါ်',
    nameEn: 'Jackets & Coats',
    sortOrder: 4,
  },
  {
    slug: 'menswear',
    nameMy: 'အမျိုးသား',
    nameEn: "Men's Wear",
    sortOrder: 5,
  },
  {
    slug: 'one-set',
    nameMy: 'One Set',
    nameEn: 'One Set',
    sortOrder: 6,
  },
];

// ---------- Products ----------
// Names, prices, colours and size ranges come from the launch posts on the
// shop's Facebook page. Only pieces the page has really photographed are kept:
// products it has only shown in video are left out until real photos exist.
// The page sells XS–2XL while the storefront enum stops at XL, so those ends are
// folded into S/M/L/XL here. Pieces the shop has retired stay in the list with
// `isActive: false` so past orders keep resolving, while the storefront hides
// them.
type SeedProduct = {
  slug: string;
  category: string;
  nameMy: string;
  nameEn: string;
  descriptionMy: string;
  descriptionEn: string;
  priceMmk: number;
  stock: number;
  /** Empty means one size fits all (free-size pieces), not out of stock. */
  sizes: ProductSize[];
  /** Omitted means active (`true`); retired products stay but are hidden. */
  isActive?: boolean;
};

const products: SeedProduct[] = [
  // Tops
  {
    slug: 'shoulder-off-top',
    category: 'tops',
    nameMy: 'Shoulder Off Top',
    nameEn: 'Shoulder Off Top',
    descriptionMy:
      'ပခုံးပေါ်ဖြတ် Shoulder Off ဒီဇိုင်းနှင့် Premium Soft T-Shirt ဆွဲသားဖြင့် ချုပ်ထားသော အင်္ကျီ။ Dark Blue နှင့် Grey နှစ်ရောင် ရရှိသည်။',
    descriptionEn:
      'Off-shoulder top in a premium soft t-shirt fabric, with a minimalist cut that shows off the shoulder line. Dark blue and grey.',
    priceMmk: 39500,
    stock: 11,
    sizes: ['S', 'M', 'L'],
    isActive: false,
  },
  {
    slug: 'ribbon-tops',
    category: 'tops',
    nameMy: 'Ribbon Tops',
    nameEn: 'Ribbon Tops',
    descriptionMy:
      'ပခုံးကြိုးချည် Ribbon ဒီဇိုင်းပါသော နွေရာသီအင်္ကျီ။ Baby Blue၊ Sunny Yellow နှင့် Candy Pink အရောင်များ ရရှိသည်။',
    descriptionEn:
      'Tie-shoulder ribbon top in soft pastel shades — baby blue, sunny yellow and candy pink.',
    priceMmk: 28500,
    stock: 13,
    sizes: ['S', 'M', 'L', 'XL'],
    isActive: false,
  },
  {
    slug: 'a-cheik-vest',
    category: 'tops',
    nameMy: 'A Cheik Vest',
    nameEn: 'A Cheik Vest',
    descriptionMy:
      'နေ့စဉ်ဘဝမှာ Stylish ဖြစ်ပြီး သက်တောင့်သက်သာရှိစေမယ့် Essential Set လေးတွေရှာနေတယ်ဆိုရင်တော့ char ရဲ့ ELORA Top, A Cheik Vest & The Everyday Tailored Skort လေးတွေက အဖြေပါပဲ။ 🫶🏻❤️\nသေသပ်လှပတဲ့ Tailoring အချိုးအစားလေးတွေကြောင့် ဝတ်လိုက်တာနဲ့ ပုံကျပြီး Blouse လေးတွေကElegance ဖြစ်စေမယ့်အပြင်၊ Shorts ပါဝင်တာမို့ တစ်နေ့လုံး ဘာပဲလုပ်လုပ် လွတ်လပ်စွာ နဲ့ သွားလာလှုပ်ရှားနိုင်မှာပါ။',
    descriptionEn:
      "If you're looking for an essential set that keeps you stylish and comfortable in everyday life, char's ELORA Top, A Cheik Vest & The Everyday Tailored Skort are the answer. 🫶🏻❤️\n\nThanks to their neat, flattering tailored proportions, they drape nicely the moment you put them on—while the blouse brings an elegant touch, and the built-in shorts let you move around freely all day no matter what you're doing.",
    priceMmk: 45500,
    stock: 8,
    sizes: ['S', 'M', 'L', 'XL'],
  },

  // Dresses
  {
    slug: 'the-lotus-dress',
    category: 'dresses',
    nameMy: 'The Lotus Dress',
    nameEn: 'The Lotus Dress',
    descriptionMy:
      'Mandarin Collar လည်ပင်းနှင့် ရှေ့ကြယ်သီးဒီဇိုင်း၊ Korea Twill အထည်ဖြင့် ချုပ်ထားသော The Lotus Dress။ Oatmeal နှင့် Maroon။',
    descriptionEn:
      'Mandarin-collar dress in Korea twill with a buttoned front and a waist-defining cut, in oatmeal and maroon.',
    priceMmk: 68500,
    stock: 10,
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    slug: 'contour-dress',
    category: 'dresses',
    nameMy: 'Contour Dress',
    nameEn: 'Contour Dress',
    descriptionMy:
      'Char ရဲ့ ဒီဇိုင်းအသစ်စက်စက် "Contour Dress" ကို ဒီနေ့မှာပဲ New Arrival အဖြစ် စတင်မိတ်ဆက်ပေးလိုက်ပါပြီ။ ခန္ဓာကိုယ်ကောက်ကြောင်းကို လှလှပပ Shape ထွက်စေတဲ့အပြင် Premium ဖြစ်တဲ့ Korea Twill (Hugo) Fabric ကို အသုံးပြုထားလို့ ကိုယ်ကြပ်ဒီဇိုင်းဆိုပေမယ့် ဝတ်လိုက်ရင် သက်တောင့်သက်သာရှိမှုကို အပြည့်အဝ ပေးစွမ်းနိုင်မယ့် design အသစ်လေးပါ။ 😘\nအရောင်အနေနဲ့လည်း Classy ဖြစ်တဲ့ Beige နဲ့ Burgundy ဆိုပြီး (၂) ရောင်လုံး စိတ်ကြိုက်ရွေးချယ်နိုင်ပါတယ်။',
    descriptionEn:
      'Today, Char is officially launching its brand-new design, the “Contour Dress,” as a New Arrival. Not only does it beautifully accentuate your silhouette, it is also crafted from premium Korea Twill (Hugo) fabric—so even with a body-hugging cut, this new design delivers complete comfort when worn. 😘\n\nFor colors, you can take your pick between two classy shades: Beige and Burgundy.',
    priceMmk: 62500,
    stock: 12,
    sizes: ['S', 'L', 'XL'],
  },
  {
    slug: 'vintage-floral-dress',
    category: 'dresses',
    nameMy: 'Vintage Floral Dress',
    nameEn: 'Vintage Floral Dress',
    descriptionMy:
      'Floral Dress လေးတွေက အမြဲတမ်း Classic ဖြစ်နေမှာပဲလားဆိုတဲ့ မေးခွန်းအတွက် Char ရဲ့ Vintage Floral Dress လေးကအဖြေပေးပါလိမ့်မယ်။ 😍\nမိန်းကလေးဆန်ဆန် နူးညံ့တဲ့ Look ကို အပြည့်အဝပေးစွမ်းနိုင်ရုံတင်မကဘဲ အထာကျကျနဲ့ ဓာတ်ဖမ်းချင်တဲ့သူတွေအတွက်လည်း အကောင်းဆုံး Outfit ဖြစ်မှာ အသေအချာပါပဲ။ Cutting ပိုင်းမှာလည်း သေသပ်ပြီး summer အတွက် သင့်တော်တဲ့အပြင် Colorful ဖြစ်တဲ့ ဒီပန်းပွင့်လေးတွေက ကောင်မလေးတွေ ကို အလှဆုံးဖြစ်အောင် ပံ့ပိုးပေးမှာမို့ အခုပဲ order တင်လိုက်တော့နော်။',
    descriptionEn:
      "For anyone wondering whether floral dresses will always remain a classic, Char’s Vintage Floral Dress is the answer. 😍\n\nNot only does it give you a soft, feminine look, it’s also guaranteed to be the ultimate outfit for anyone wanting to take stylish, aesthetic photos. With neat tailoring that's perfect for summer, these colorful floral prints will bring out the prettiest in every girl—so place your order now!",
    priceMmk: 26000,
    stock: 13,
    sizes: ['S', 'L', 'XL'],
  },

  // Pants & skirts
  {
    slug: 'everyday-tailored-skort',
    category: 'bottoms',
    nameMy: 'Everyday Tailored Skort',
    nameEn: 'Everyday Tailored Skort',
    descriptionMy:
      'Korea Twill ဖြင့် ချုပ်ထားသော Everyday Tailored Skort။ Maroon၊ Black၊ Dusty Pink၊ Sand၊ Hazel Brown နှင့် Chambray အရောင်များ ရရှိသည်။',
    descriptionEn:
      'Tailored Korea-twill skort in maroon, black, dusty pink, sand, hazel brown and chambray. Larger sizes are priced a little higher on the page.',
    priceMmk: 34500,
    stock: 12,
    sizes: ['S', 'M', 'L', 'XL'],
    isActive: false,
  },
  {
    slug: 'front-slit-skirt',
    category: 'bottoms',
    nameMy: 'Front Slit Skirt',
    nameEn: 'Front Slit Skirt',
    descriptionMy:
      'ရှေ့ခွဲဒီဇိုင်းပါသော ရုံးတက်ဝတ်ရန် သင့်တော်သည့် Front Slit Skirt။ Black၊ Taupe နှင့် Blue Gray အရောင်များ ရရှိသည်။',
    descriptionEn:
      'Office-friendly front-slit skirt with a clean tailored line, in black, taupe and blue grey.',
    priceMmk: 32500,
    stock: 10,
    sizes: ['S', 'M', 'L'],
  },

  // Outerwear
  {
    slug: 'denim-tweed-jacket',
    category: 'outerwear',
    nameMy: 'Denim Tweed Jacket',
    nameEn: 'Denim Tweed Jacket',
    descriptionMy:
      'Denim နှင့် Tweed ကို ပေါင်းစပ်ထားသော Oversized Jacket၊ Black၊ White နှင့် Dark Red အရောင်များ ရရှိသည်။',
    descriptionEn:
      'Oversized jacket that pairs vintage denim with tweed, in black, white and dark red. Restocked after selling out.',
    priceMmk: 78500,
    stock: 9,
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    slug: 'gold-culture-coat',
    category: 'outerwear',
    nameMy: 'Gold Culture Coat',
    nameEn: 'Gold Culture Coat',
    descriptionMy:
      'Gold Culture Coat တစ်ထည် ဖြစ်လာဖို့ ရွေးချယ်ထားတဲ့ High Quality Fabric နဲ့ သေသပ်လွန်းတဲ့ Detail Cutting တွေကို ဒီနေ့မှာ အနီးကပ် မြင်တွေ့ရမှာပါ။ Best Seller တစ်ခုအဖြစ် ရပ်တည်နိုင်ခဲ့တာက ဒီလို Detail အသေးစိတ်ကအစ စိတ်တိုင်းကျအောင် ဖန်တီးထားလို့ပဲ ဖြစ်ပါတယ်။',
    descriptionEn:
      'Today, you will get an up-close look at the high-quality fabric and meticulous, detailed cutting chosen to create a Gold Culture Coat. The reason it has been able to stand as a bestseller is because every single detail—down to the smallest touch—has been crafted to perfection.',
    priceMmk: 68000,
    stock: 6,
    sizes: ['S', 'M', 'L', 'XL'],
  },

  // Men's wear
  {
    slug: 'mens-denim-taikpon',
    category: 'menswear',
    nameMy: 'ဂျင်းတိုက်ပုံ',
    nameEn: 'Denim Taikpon',
    descriptionMy:
      'သျှာကအမျိုးသားတွေအတွက်ရော မထုတ်ဘူးလားလို့ မေးကြလွန်းလို့ အမျိုးသားတွေလည်း သျှာက Modern Traditional Clothing Fashion လေးထုတ်ပေးလိုက်ပြီနော်။  \nတိုက်ပုံဆိုတာ မြန်မာအမျိုးသားတို့ရဲ့ ယဥ်ကျေးမှုအဆင်တန်ဆာဖြစ်သလို ဂျင်းဆိုတာလည်း အမျိုးသားတို့ရဲ့ မရှိမဖြစ် ဖက်ရှင် Style တစ်မျိုးပါပဲ။ 💙\nဒီနေ့မှာတော့ သျှာကို ခေတ်မီပြီး ဖက်ရှင်ကျတဲ့ အမျိုးသားထုကြီးအတွက် ဂျင်းနဲ့ တိုက်ပုံ ပေါင်းစပ်ဖန်တီးထားတဲ့ ဂျင်းတိုက်ပုံကို မိတ်ဆက်ပေးလိုက်ပါပြီ။',
    descriptionEn:
      "Because so many people kept asking if Shar releases items for men too, Shar has now launched a Modern Traditional Clothing Fashion piece for men as well!\nJust as the taikpon (traditional Burmese men's jacket) is a cultural garment for Burmese men, jeans are also an essential fashion style for men. 💙\nToday, for all the modern and stylish men out there, Shar is introducing the Jeans Taikpon—created by combining jeans and the taikpon.",
    priceMmk: 66500,
    stock: 6,
    sizes: ['M', 'L', 'XL'],
  },

  // One set
  {
    slug: 'the-aura-set',
    category: 'one-set',
    nameMy: 'The Aura Set',
    nameEn: 'The Aura Set',
    descriptionMy:
      'တစ်ခါတလေကျရင် ရှုပ်ထွေးစွာ ဝတ်ဆင်ထားတာထပ် ရိုးရှင်းပြီး သပ်ရပ်နေတဲ့ Look မျိုးက ပိုပြီး ဆွဲဆောင်မှုရှိတတ်ပါတယ်။ 🥰\nDubai Shimmer Organza အသားလေးက ဝတ်လိုက်ရင် ပေါ့ပါးပြီး ရိုးရိုးရှင်းရှင်းလေးနဲ့ တည်ငြိမ်ပြီး ဆန်းသစ်တဲ့ အလှကို ရရှိစေတာပါ။\nHeels လေးနဲ့ တွဲဖက်လိုက်ရင် Evening Dinner အတွက် အဆင်ပြေသွားသလို၊ Minimal Accessories လေးတွေနဲ့တင် ဘယ်အချိန်မဆို ငြိမ်ငြိမ်လေးနဲ့ ပွဲတိုးနေစေမှာပါ။',
    descriptionEn:
      "Sometimes, a simple and neat look is far more captivating than an overly elaborate outfit. 🥰\n\nThe Dubai Shimmer Organza fabric feels light when worn, effortlessly giving you a poised, fresh beauty in its simplicity.\n\nPair it with heels and you're ready for an evening dinner, or style it with just minimal accessories for a quiet, understated elegance that shines at any occasion.",
    priceMmk: 48500,
    stock: 10,
    sizes: ['S', 'M', 'L', 'XL'],
  },
];

// ---------- Product images ----------
// Images synced from the live database (Cloudinary). Reseeding re-creates them
// so the seed script stays authoritative for what the catalogue shows.
type SeedImage = { url: string; altText?: string | null };

const PRODUCT_IMAGES: Record<string, SeedImage | SeedImage[]> = {
  'shoulder-off-top': {
    url: 'https://scontent-sin6-2.xx.fbcdn.net/v/t39.30808-6/764833039_1733895257865257_3653575497399094755_n.jpg?stp=dst-jpg_tt6&cstp=mx1024x2048&ctp=s1024x2048&_nc_cat=107&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=ISepJkVh8GcQ7kNvwEIWOlQ&_nc_oc=AdofANF4BVyD-nPcNEkxvxYYMk7MTFxwtBnYx1VH8vjGtnm63X7xdl2ypOKoT46sm40&_nc_zt=23&_nc_ht=scontent-sin6-2.xx&_nc_gid=itUu-trkkhSG6MPtCqQKWw&_nc_ss=7b3a8&oh=00_AQXdG0G8TvKJ97ChLnbRnpDYIdulC-plgwSa8Myr7WN6jg&oe=6B1F0489',
    altText: 'Shoulder Off Top in the dark blue colourway',
  },
  'ribbon-tops': {
    url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/682724281_1650420199546097_8960046324612087143_n.jpg?stp=dst-jpg_tt6&cstp=mx1366x2048&ctp=s1366x2048&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=127cfc&_nc_ohc=-zLRCTZzRL0Q7kNvwHc381T&_nc_oc=Adr5YwWlRLuXfEbWcaEYq8X6vgtWKSeGPaOeQYnyLxfNKM3zPQa_ccGXciUfTQy1T2U&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=YqN19EHYJgswmURbl6_Vzw&_nc_ss=7b3a8&oh=00_AQVTQ0wwBLw1qQm0LgizQyv7OJpJT4VgQQ9Ap0fB2jAkng&oe=6B1F22C9',
    altText: 'Ribbon Tops in the pastel colourways',
  },
  'a-cheik-vest': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797659296/burmese-aura/757431982_1730483574873092_2857858861102993076_n_krzidi.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797659288/burmese-aura/668758179_1635537711034346_4908705608515847003_n_hgwiib.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797659294/burmese-aura/759664034_1730483638206419_7251038059096831602_n_qnwntl.jpg',
    },
  ],
  'the-lotus-dress': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658412/burmese-aura/861827016_1813461676575281_1766480564874253430_n_io5i6h.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658414/burmese-aura/875645461_1813461666575282_3415298376289392490_n_m0o8qu.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658414/burmese-aura/870394165_1813462379908544_3245369548949979073_n_lit7pz.jpg',
    },
  ],
  'contour-dress': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658261/burmese-aura/714243687_1684288572825926_6828687740084490724_n_kscgq5.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658270/burmese-aura/715398078_1684288632825920_3351530458387766844_n_knygjy.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658269/burmese-aura/714722842_1682579069663543_5128317290491345779_n_w7kges.jpg',
    },
  ],
  'vintage-floral-dress': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658129/burmese-aura/604831960_1551263909461727_7639722182663962347_n_vzvwhl.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658127/burmese-aura/605226186_1551263979461720_1856935366743648373_n_lb2u85.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658130/burmese-aura/602330703_1551263896128395_8015639646731326057_n_f5ovmu.jpg',
    },
  ],
  'everyday-tailored-skort': {
    url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/733524173_1703921550862628_9116939015241932599_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=106&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=2j0rrAs9bcUQ7kNvwHHi5FQ&_nc_oc=AdoivnDK-u2uTIBlTaQqjBd-zKK7-6ftMoeCSSp8lApfVPgWDNDvNvdSFU6xT7wOwaU&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=OsGARJrl_sqJtkqNcdj35w&_nc_ss=7b3a8&oh=00_AQVBUZbVKSJ0Zk0KVX__CZCaU7GKkZm4H5qfHCJAkzVaJg&oe=6B1F05D2',
    altText: 'Everyday Tailored Skort in chambray',
  },
  'front-slit-skirt': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658011/burmese-aura/686164502_1657132465541537_6098835191968169091_n_iyjlgl.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658011/burmese-aura/686544659_1657132415541542_3128279257738171413_n_c4vccv.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797658011/burmese-aura/687038101_1657132472208203_7809090791220411972_n_rncl8p.jpg',
    },
  ],
  'denim-tweed-jacket': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657738/burmese-aura/723361399_1693778405210276_7643191643926622763_n_pqgbw6.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657737/burmese-aura/678546493_1647133323208118_8920075352016097943_n_yiqfxe.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657737/burmese-aura/678921102_1647133303208120_7996040879301359388_n_eoq8ye.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657738/burmese-aura/678983623_1647133259874791_735862513310358319_n_l2sroe.jpg',
    },
  ],
  'gold-culture-coat': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797656891/burmese-aura/image_1_liuvp8.webp',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657116/burmese-aura/616041199_1568633134391471_1688163363414369383_n_1_p0hrfh.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657147/burmese-aura/615064265_1568633077724810_2995669082678453626_n_ajnaan.jpg',
    },
  ],
  'mens-denim-taikpon': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657308/burmese-aura/501652516_1387229662531820_2024404072754987440_n_lenxgp.jpg',
      altText: 'Denim taikpon worn open over a shirt',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657371/burmese-aura/501717032_1387229652531821_6789362369783966317_n_z7gkx4.jpg',
      altText: 'Detail of the denim taikpon stitching',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657370/burmese-aura/502661469_1387229665865153_1037491999539446330_n_gpheuj.jpg',
      altText: 'Denim taikpon styled for modern traditional wear',
    },
  ],
  'the-aura-set': [
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657528/burmese-aura/746742938_1717352779519505_7655238935425095946_n_e1odhy.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657529/burmese-aura/747378838_1717352742852842_8097805002665908100_n_guj63r.jpg',
    },
    {
      url: 'https://res.cloudinary.com/tettoewai/image/upload/v1797657528/burmese-aura/744858407_1717352736186176_7346065608705463706_n_azczeg.jpg',
    },
  ],
};

function imagesFor(slug: string): { url: string; altText: string | null }[] {
  const entry = PRODUCT_IMAGES[slug];
  if (!entry) return [];

  return (Array.isArray(entry) ? entry : [entry]).map((image) => ({
    url: image.url,
    altText: image.altText ?? null,
  }));
}

// ---------- Order timestamps ----------
const HOUR_MS = 3_600_000;

/**
 * The Asia/Yangon instant `daysAgo` days back at `hour:minute`, never in the
 * future: a seed run before that hour pulls the order behind `now`, but no
 * earlier than the start of its own day.
 */
function seededAt(
  now: Date,
  {
    daysAgo,
    hour,
    minute = 0,
    behindMinutes = 1,
  }: { daysAgo: number; hour: number; minute?: number; behindMinutes?: number },
) {
  const dayStart = startOfYangonDay(now).getTime() - daysAgo * DAY_MS;
  const scheduled = dayStart + hour * HOUR_MS + minute * 60_000;
  const latest = now.getTime() - behindMinutes * 60_000;

  return new Date(Math.max(dayStart, Math.min(scheduled, latest)));
}

// ---------- Orders (sample data for the dashboard) ----------
// `daysAgo` places each order in the seven-day window the dashboard charts; it
// only applies when the row is first created, so an existing order keeps the
// timestamp it was seeded with.
const sampleOrders = [
  {
    code: 'YP-2026-0002',
    daysAgo: 3,
    hour: 11,
    customerName: 'Daw Khin',
    customerPhone: '09-400-000-002',
    channel: 'viber',
    status: 'CONFIRMED' as const,
    note: null,
    items: [{ slug: 'the-lotus-dress', quantity: 1 }],
  },
  {
    code: 'YP-2026-0003',
    daysAgo: 0,
    hour: 10,
    customerName: 'Ko Aung',
    customerPhone: '09-400-000-003',
    channel: 'telegram',
    status: 'NEW' as const,
    note: 'Gift wrap please.',
    items: [{ slug: 'the-lotus-dress', quantity: 2 }],
  },
];

// ---------- Demo history (so the chart is never empty) ----------
// The overview charts the last seven Asia/Yangon days. A seed run is a snapshot
// of one moment, so orders created "now" would leave every earlier column empty
// and slide out of the window within a week. These orders are dated relative to
// the run and keyed by a reserved `YP-DEMO-*` code, so reseeding moves the same
// rows into the current window instead of piling up duplicates. Real orders keep
// the `YP-<year>-<nnnn>` series, so the two ranges never collide.

/** Orders per day, index 0 being today. Weekends are busier. */
const DEMO_ORDERS_PER_DAY = [2, 3, 1, 3, 2, 3, 2] as const;

const DEMO_CHANNELS = ['messenger', 'viber', 'telegram'] as const;

const DEMO_CUSTOMERS = [
  { name: 'Ma Thida', phone: '09-400-000-101' },
  { name: 'Daw Khin Myo', phone: '09-400-000-102' },
  { name: 'Ko Aung Kyaw', phone: '09-400-000-103' },
  { name: 'Ma Su Hlaing', phone: '09-400-000-104' },
  { name: 'Ko Min Khant', phone: '09-400-000-105' },
  { name: 'Daw Nu Nu', phone: '09-400-000-106' },
  { name: 'Ma Ei Phyu', phone: '09-400-000-107' },
  { name: 'Ko Zaw Lin', phone: '09-400-000-108' },
];

const DEMO_NOTES = [
  null,
  'Gift wrap please.',
  'Call before delivery.',
  'Deliver after 5pm.',
  'Customer asked for the navy colourway.',
];

/**
 * Older days are settled and only occasionally torn down; today stays
 * unconfirmed so the KPI cards and the nav chip have something to count.
 */
function demoStatus(daysAgo: number, seq: number): OrderStatus {
  if (daysAgo === 0) return seq === 1 ? 'NEW' : 'CONFIRMED';
  if (daysAgo === 1) return 'CONFIRMED';
  if (daysAgo >= 4 && seq === 2) return 'CANCELLED';
  return 'DELIVERED';
}

type CatalogueEntry = { id: string; priceMmk: number; sizes: ProductSize[] };

/**
 * One or two lines per order, picked from the catalogue by day and position, so
 * every run produces the same takings.
 */
function demoLines(daysAgo: number, seq: number) {
  const lineCount = (daysAgo + seq) % 3 === 0 ? 2 : 1;

  return Array.from({ length: lineCount }, (_, index) => {
    const product =
      products[(daysAgo * 5 + seq * 3 + index * 7) % products.length];

    return {
      slug: product.slug,
      quantity: (daysAgo + seq + index) % 3 === 0 ? 2 : 1,
    };
  });
}

function demoOrders(now: Date, catalogue: Record<string, CatalogueEntry>) {
  return DEMO_ORDERS_PER_DAY.flatMap((count, daysAgo) =>
    Array.from({ length: count }, (_, index) => {
      const seq = index + 1;
      const customer =
        DEMO_CUSTOMERS[(daysAgo * 3 + seq) % DEMO_CUSTOMERS.length];
      const channelSlug = DEMO_CHANNELS[(daysAgo + seq) % DEMO_CHANNELS.length];

      const items = demoLines(daysAgo, seq).map((line) => {
        const entry = catalogue[line.slug];
        if (!entry) throw new Error(`Unknown demo product "${line.slug}".`);

        return {
          productId: entry.id,
          quantity: line.quantity,
          unitPriceMmk: entry.priceMmk,
          size: entry.sizes.length
            ? entry.sizes[(daysAgo + seq) % entry.sizes.length]
            : null,
        };
      });

      return {
        code: `YP-DEMO-${daysAgo}-${seq}`,
        createdAt: seededAt(now, {
          daysAgo,
          // Spread through the working day, 09:00–19:00 Asia/Yangon.
          hour: 9 + ((daysAgo * 2 + seq * 3) % 11),
          minute: (daysAgo * 7 + seq * 17) % 60,
          behindMinutes: 5 + seq * 5,
        }),
        status: demoStatus(daysAgo, seq),
        channelSlug,
        customerName: customer.name,
        customerPhone: customer.phone,
        note: DEMO_NOTES[(daysAgo + seq) % DEMO_NOTES.length],
        totalMmk: items.reduce(
          (sum, item) => sum + item.quantity * item.unitPriceMmk,
          0,
        ),
        items,
      };
    }),
  );
}

async function main() {
  const now = new Date();

  console.log('Seeding channels...');
  for (const c of channels) {
    await prisma.channel.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
  }

  console.log('Seeding categories...');
  for (const c of categories) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
  }

  console.log('Seeding products and images...');
  const productIds: Record<string, CatalogueEntry> = {};
  for (const p of products) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { slug: p.category },
    });
    const { category: _unused, ...data } = p;
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      // `isActive` is written on update too, so a reseed reproduces this list
      // exactly rather than keeping whatever the console last set.
      update: {
        ...data,
        isActive: p.isActive ?? true,
        categoryId: category.id,
      },
      create: { ...data, categoryId: category.id },
    });
    productIds[p.slug] = {
      id: product.id,
      priceMmk: product.priceMmk,
      sizes: product.sizes,
    };

    // Re-create images so reruns don't duplicate them
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    const images = imagesFor(p.slug);
    if (images.length) {
      await prisma.productImage.createMany({
        data: images.map(({ url, altText }, i) => ({
          url,
          altText,
          sortOrder: i,
          productId: product.id,
        })),
      });
    }
  }

  // The homepage "New arrivals" rail, exactly as the console curates it today:
  // `featuredRank` 1 shows first, and 0 marks a pick with no explicit position,
  // which sorts after the numbered ones. Reseeding is authoritative here — it
  // clears the flag first, so a piece unflagged in this list stops showing on a
  // database that still has it flagged.
  const featuredSeed: { slug: string; rank: number }[] = [
    { slug: 'the-lotus-dress', rank: 3 },
    { slug: 'denim-tweed-jacket', rank: 4 },
    { slug: 'a-cheik-vest', rank: 0 },
    { slug: 'gold-culture-coat', rank: 0 },
    { slug: 'mens-denim-taikpon', rank: 0 },
    { slug: 'the-aura-set', rank: 0 },
  ];

  await prisma.product.updateMany({
    where: { isFeatured: true },
    data: { isFeatured: false, featuredRank: 0 },
  });
  for (const { slug, rank } of featuredSeed) {
    await prisma.product.updateMany({
      where: { slug },
      data: { isFeatured: true, featuredRank: rank },
    });
  }

  console.log('Seeding admin user...');
  const email = process.env.SEED_ADMIN_EMAIL ?? 'owner@burmeseaura.example';
  const password = process.env.SEED_ADMIN_PASSWORD;
  // A deploy reseeds a database that already has an owner, and the build machine
  // has no SEED_ADMIN_PASSWORD unless it was set there on purpose. Only the
  // first run needs one, and no run ever overwrites an existing hash.
  const owner = await prisma.adminUser.findUnique({ where: { email } });

  if (owner) {
    // Never overwrite an existing password on reseed, but do restore the role:
    // a demo visitor must not be able to demote the shop's owner permanently.
    await prisma.adminUser.update({
      where: { email },
      data: { role: 'OWNER' },
    });
  } else if (password) {
    await prisma.adminUser.create({
      data: {
        email,
        name: 'Burmese Aura Owner',
        role: 'OWNER',
        passwordHash: await hash(password, {
          type: argon2id,
          memoryCost: 19456, // 19 MiB, OWASP minimum for argon2id
          timeCost: 2,
          parallelism: 1,
        }),
        mustChangePassword: true,
      },
    });
  } else {
    throw new Error('Set SEED_ADMIN_PASSWORD in your .env before seeding.');
  }

  // The demo account the admin sign-in screen advertises. It is seeded by
  // default in development because `apps/admin`'s demo card signs in with
  // exactly this pair; anywhere else it needs `SEED_STAFF_PASSWORD`, so a
  // production database never ends up with a published credential.
  //
  // It is an OWNER like the shop's own account: a reviewer gets the whole
  // console, Settings and Channels included, rather than a read-only tour with
  // access-denied screens. Reseeding is the reset button — see the role restore
  // above.

  /** Mirrors the default in `apps/admin/src/lib/demo-account.ts`. */
  const DEMO_STAFF_PASSWORD = 'lumi1234';
  const DEMO_STAFF_EMAIL = 'staff@burmeseaura.shop';
  /** The address this demo account had before the shop was rebranded. */
  const LEGACY_DEMO_STAFF_EMAIL = 'staff@yinphone.shop';
  const demoEmail = process.env.SEED_STAFF_EMAIL ?? DEMO_STAFF_EMAIL;
  const demoPassword =
    process.env.SEED_STAFF_PASSWORD ??
    (process.env.NODE_ENV === 'production' ? undefined : DEMO_STAFF_PASSWORD);

  if (demoPassword) {
    console.log('Seeding the demo admin...');
    // Upserting by email alone would strand the pre-rebrand row and leave two
    // demo OWNERs behind, so carry the legacy address over to the new one. Only
    // for the built-in demo: an operator who set SEED_STAFF_EMAIL itself is
    // pointing at an account of their own, which this must not rename.
    if (demoEmail === DEMO_STAFF_EMAIL) {
      const [legacyDemo, currentDemo] = await Promise.all([
        prisma.adminUser.findUnique({
          where: { email: LEGACY_DEMO_STAFF_EMAIL },
          select: { id: true },
        }),
        prisma.adminUser.findUnique({
          where: { email: demoEmail },
          select: { id: true },
        }),
      ]);

      if (legacyDemo && !currentDemo) {
        await prisma.adminUser.update({
          where: { id: legacyDemo.id },
          data: { email: demoEmail },
        });
      }
    }

    await prisma.adminUser.upsert({
      where: { email: demoEmail },
      // Keep an existing password, but restore the demo's full access and name.
      update: { role: 'OWNER', name: 'Burmese Aura Demo' },
      create: {
        email: demoEmail,
        name: 'Burmese Aura Demo',
        role: 'OWNER',
        passwordHash: await hash(demoPassword, {
          type: argon2id,
          memoryCost: 19456,
          timeCost: 2,
          parallelism: 1,
        }),
        mustChangePassword: false,
      },
    });
  } else {
    console.log('Skipping the demo admin (set SEED_STAFF_PASSWORD).');
  }

  console.log('Seeding sample orders...');
  for (const o of sampleOrders) {
    const channel = await prisma.channel.findUniqueOrThrow({
      where: { slug: o.channel },
    });

    // Totals are computed from database prices, the same way the API will
    const itemsData = o.items.map((i) => ({
      productId: productIds[i.slug].id,
      quantity: i.quantity,
      unitPriceMmk: productIds[i.slug].priceMmk,
    }));
    const totalMmk = itemsData.reduce(
      (sum, i) => sum + i.quantity * i.unitPriceMmk,
      0,
    );

    await prisma.order.upsert({
      where: { code: o.code },
      update: {}, // idempotent: don't change existing orders on reseed
      create: {
        code: o.code,
        createdAt: seededAt(now, { daysAgo: o.daysAgo, hour: o.hour }),
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        channelId: channel.id,
        status: o.status,
        note: o.note,
        totalMmk,
        items: { create: itemsData },
      },
    });
  }

  console.log('Seeding the last seven days of demo orders...');
  const channelIdBySlug = new Map<string, string>();
  for (const channel of await prisma.channel.findMany({
    select: { slug: true, id: true },
  })) {
    channelIdBySlug.set(channel.slug, channel.id);
  }

  for (const o of demoOrders(now, productIds)) {
    const channelId = channelIdBySlug.get(o.channelSlug);
    if (!channelId) throw new Error(`Unknown demo channel "${o.channelSlug}".`);

    const data = {
      status: o.status,
      channelId,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      note: o.note,
      totalMmk: o.totalMmk,
    };

    await prisma.order.upsert({
      where: { code: o.code },
      // Unlike the sample orders, reseeding re-dates these rows and re-prices
      // their lines, so the chart always covers the current week.
      update: {
        ...data,
        createdAt: o.createdAt,
        items: { deleteMany: {}, create: o.items },
      },
      create: {
        ...data,
        code: o.code,
        createdAt: o.createdAt,
        items: { create: o.items },
      },
    });
  }

  console.log('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
