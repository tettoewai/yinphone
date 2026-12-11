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
    slug: 'boat-neck-top',
    category: 'tops',
    nameMy: 'Boat Neck Top',
    nameEn: 'Boat Neck Top',
    descriptionMy:
      'ချည်ဆွဲသားဖြင့် ချုပ်ထားပြီး လည်ပင်းဖြတ်ပုံ ရိုးရှင်းလှပသည့် Boat Neck Top။ Grey နှင့် Black နှစ်ရောင် ရရှိသည်။',
    descriptionEn:
      'Soft cotton-knit boat-neck top with a clean neckline. The grey colourway joins the original black; easy with tailoring or denim.',
    priceMmk: 29500,
    stock: 18,
    sizes: ['S', 'M', 'L'],
    isActive: false,
  },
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
    slug: 'capri-pants',
    category: 'bottoms',
    nameMy: 'Capri Pants',
    nameEn: 'Capri Pants',
    descriptionMy:
      'Cotton အထည်ဖြင့် ချုပ်ထားပြီး ဒူးနားတွင် ငွေရောင်ကြယ်သီးအသေးစိတ်ပါသော Capri Pants။',
    descriptionEn:
      'Cotton capri pants with a zip front and silver buttons at the knee, cut to flatter every body type.',
    priceMmk: 68500,
    stock: 16,
    sizes: ['S', 'M', 'L', 'XL'],
    isActive: false,
  },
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
// Stills published by the shop on its Facebook page. Every product in this
// catalogue has at least one. These are signed scontent URLs: they render while
// the links are fresh, but they are not permanent, so copy the shop's own
// originals into storage before go-live.
type SeedImage = { url: string; altText?: string | null };

const PRODUCT_IMAGES: Record<string, SeedImage | SeedImage[]> = {
  'boat-neck-top': {
    url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/916113152_1836575087597273_8148666149802202195_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s552x414&_nc_cat=105&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=50ad20&_nc_ohc=S1m9pJJOtRcQ7kNvwGapVHU&_nc_oc=AdpkNNKlPHyN0vvt6SFWpiKJhCTNNmGMJbao8uDSV6tOlGrBHpsx7pekspxtun5FFZw&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=rI23lON7KGnrUSk-TjFcjQ&_nc_ss=7b3a8&oh=00_AQVAlNzdhX1sOxbVmrPQwJgrhDdU7kSOOoB1bkxV6isg4w&oe=6B1ED851',
    altText: 'Cotton Boat Neck Top in the new grey colourway',
  },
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
      url: 'https://scontent-sin2-1.xx.fbcdn.net/v/t39.30808-6/757431982_1730483574873092_2857858861102993076_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=106&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=nkmqsauwvCcQ7kNvwEmTBRi&_nc_oc=AdpPmF8LPsRV9m_oWAto_q_FPetllrCbuOt2HOMAKDsYyIAe_YZ9QW1WFolzrkoPHwU&_nc_zt=23&_nc_ht=scontent-sin2-1.xx&_nc_gid=LWrp-Og6E0o08xesgvRV3g&_nc_ss=7b3a8&oh=00_AQUhXDW25sQ--rDbNzdFCP7zINzYsP6xxP8OwVjx1qqb7g&oe=6B1F0988',
    },
    {
      url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/668758179_1635537711034346_4908705608515847003_n.jpg?stp=cp6_dst-jpg_tt6&cstp=mx938x938&ctp=s938x938&_nc_cat=101&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=YYeI9PC57noQ7kNvwHSedQ9&_nc_oc=AdoItWAyf-NUEVNthIfkwrDVUJ8tln2v50KtnPI_uPGyhXrD67TGc37fCf5cUxMu0MY&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=XCDy5CnDn3bek9LFwi98EA&_nc_ss=7b3a8&oh=00_AQU68tWl7YSM0S5_iaJ9gKdmHs7-DDvrRZwCnadmSEBn7A&oe=6B1F2E11',
    },
    {
      url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/626167742_1584039842850800_3208288082392123276_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=111&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=Rr5bV67deGgQ7kNvwHjW8c2&_nc_oc=AdpBUaEXieQX7ZEqs37V50sI7dYmC00wjL8CJrwvlQtZpcgRHf22AxZ2Lm0SGZpkmHQ&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=imtMUzvCY6-XmS8iPJDxkA&_nc_ss=7b3a8&oh=00_AQVxP5E6vEb72Ave4iDrla0wbj9B8UCtjHCeKglb6ys9FA&oe=6B1F1CA2',
    },
  ],
  'the-lotus-dress': [
    {
      url: 'https://scontent-sin2-3.xx.fbcdn.net/v/t39.30808-6/861827016_1813461676575281_1766480564874253430_n.jpg?stp=dst-jpg_tt6&cstp=mx1024x2048&ctp=s1024x2048&_nc_cat=110&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=Jb6LXZbC6mkQ7kNvwEoB4WI&_nc_oc=AdpLgkVEcfa0IAC_heIFeL-t4z6p2kVBaaATNbgXqqlVltxD-ENGpTbiOKv_pTUW_dU&_nc_zt=23&_nc_ht=scontent-sin2-3.xx&_nc_gid=sm5wgjigjiE_-LSIQN5hAw&_nc_ss=7b3a8&oh=00_AQW-_fbPtxzZfL8858TBCReirxmOFXIUh2uHTdAoGazxBg&oe=6B1EEAEC',
      altText: 'The Lotus Dress in Korea twill',
    },
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/875645461_1813461666575282_3415298376289392490_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=101&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=U_SKzi6xUOEQ7kNvwE5P2r4&_nc_oc=AdpxMuQdQUCmuLoFxbKXHimHrfU-IMRWoLTZhJ6BZzuUpTQD0ASQQNLkyD_dccjE78I&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=A2j6kvNRq59LaMRuFvS6Ww&_nc_ss=7b3a8&oh=00_AQV7_TjHgXVaHvkH9EjG5EOKyA9Cd-rHPhnhJGNPsJbu8Q&oe=6B1F1BC1',
    },
    {
      url: 'https://scontent-sin6-2.xx.fbcdn.net/v/t39.30808-6/870394165_1813462379908544_3245369548949979073_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=103&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=a7Ceal4HzSIQ7kNvwEEpdTR&_nc_oc=AdqWeuYCxYqBsC7SzybKHBpXUMGJpGbGFuNgOkMazDSZsgwIcFsWJhmq3YU6nzuIlog&_nc_zt=23&_nc_ht=scontent-sin6-2.xx&_nc_gid=YvsjEY8cqNMdcOK_5XJyOQ&_nc_ss=7b3a8&oh=00_AQUWsjRh5PPL_jvUlG99mGDdJqLA-U3Zg0gk-fV2BTUDYQ&oe=6B1F268B',
    },
  ],
  'contour-dress': [
    {
      url: 'https://scontent-sin2-3.xx.fbcdn.net/v/t39.30808-6/714243687_1684288572825926_6828687740084490724_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=109&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=qO8VNrVIsL4Q7kNvwHrWQTt&_nc_oc=AdoOJPfHmiHvcHGkXPbSt0k1aFwEiOCmfUgopSDIYUOH_ZvWvCLiBqJV1VUuN8vC-9o&_nc_zt=23&_nc_ht=scontent-sin2-3.xx&_nc_gid=efD4JoJFkYQUsZdrUGK4rw&_nc_ss=7b3a8&oh=00_AQWk0hFnOmkCYJYWA_C45_SffKefjyiRKFDAinnPH1txJA&oe=6B1F365A',
    },
    {
      url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/715398078_1684288632825920_3351530458387766844_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=104&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=LuYQq4WF7l4Q7kNvwGBcGSa&_nc_oc=Adq1v4dBzc8RhCKxpuprRh2hRpJSTiRTrleD3vjjQd86-1siLreWGoC0D4bSOZOfwIc&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=hDzd9wtbvqESnercWhnP-w&_nc_ss=7b3a8&oh=00_AQXpr9_EotjCgyoztDaQCPdENqNmlvOKg5mhmYq3udX8YA&oe=6B1F2D44',
    },
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/714722842_1682579069663543_5128317290491345779_n.jpg?stp=cp6_dst-jpg_tt6&cstp=mx1366x2048&ctp=s1366x2048&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=4d7LZpM-Xf8Q7kNvwE17RcW&_nc_oc=AdpPNEvtyjMtzn6Qw0oDwNkTqEodE8oGzGy_qfjLcvGaRlWpcE45OYBCLNVqEytqQjE&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=sTYRsvQKXZv0K2asF57rjA&_nc_ss=7b3a8&oh=00_AQV59TVNlPoe8qpGq76c9KS07vYQoBqKAo3yWGHq5rz6bA&oe=6B1F2FBF',
    },
  ],
  'vintage-floral-dress': [
    {
      url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/654349715_1621571935764257_8680822956978171602_n.jpg?stp=dst-jpg_tt6&cstp=mx1366x2048&ctp=s1366x2048&_nc_cat=102&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=127cfc&_nc_ohc=axZd9m5ZFXIQ7kNvwGVeer5&_nc_oc=AdpbKGET0s3dtHV03ccHG9U9mucc_tVA5-AlDXxUzjOF5L-DgC3mGYVDcTdbYXyK42g&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=eS4qc7Fx4-u0Ig5rbBxJcA&_nc_ss=7b3a8&oh=00_AQWO_Fr3WQnZGoKJH7p_hqQz47IcmBe8p_NjwqCujsq_9A&oe=6B1F418D',
    },
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/655940930_1621572042430913_5314631423482417396_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=100&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=127cfc&_nc_ohc=phv9rZzsS10Q7kNvwFkKrY5&_nc_oc=Ado1Vc1UagkSOe40EIAsY5dFNfSFBZ40_5IeXVMlPoZKhyFi1znEKPSV5yGWajyZ_CE&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=0MN1QLRbOMsQ-Fn0IY9pRQ&_nc_ss=7b3a8&oh=00_AQVf-td_NXgccN-klv4XdF6Y9IwG0Ywbfp1C3oHybHvzGw&oe=6B1F138B',
    },
    {
      url: 'https://scontent-sin11-2.xx.fbcdn.net/v/t39.30808-6/653706143_1621571965764254_1005903369463004794_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=110&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=127cfc&_nc_ohc=r2chfB988J4Q7kNvwETkZdn&_nc_oc=Adpru2TmLj5RUiPcDPe2Bu2wkTG2UMUXO2iVEh2gseWkIvEgksGuBfInbb-C-VBv8p4&_nc_zt=23&_nc_ht=scontent-sin11-2.xx&_nc_gid=Jw5tCzaFG3fpedo-j5DLRg&_nc_ss=7b3a8&oh=00_AQVPBIwzaqWTBLgB5idxkbLDndwGqgcnc-ugqQn7vPlKHg&oe=6B1F0C95',
    },
  ],
  'capri-pants': [
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/903735436_1832493411338774_2762082009292666582_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s552x414&_nc_cat=105&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=50ad20&_nc_ohc=ENyt_wx7BBgQ7kNvwHbRbvO&_nc_oc=Adr8NcverLsirnVJa30ClMIiOelr7cj-zn6oMY1p9DhIQfvRq9Le8rMsX0q4rTeDpIc&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=ogDq3b_BXUfKeduRV3isfA&_nc_ss=7b3a8&oh=00_AQV1ZoNHBwWHVf13Z9bmtIoN2kug525sfM7y-mDCJnqeAA&oe=6B1EC662',
      altText: 'Cotton Capri Pants with buttons at the knee',
    },
    {
      url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/905299553_1832493401338775_2718835840187829_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s552x414&_nc_cat=109&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=50ad20&_nc_ohc=MspRZP7HNB4Q7kNvwGvxGDO&_nc_oc=Adrj51besoOX_Hm7cLCWgvMlJiUUnP7uzpteOJII9UZUJdYDmP1Zx7OUS1fa96aAdbk&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=ogDq3b_BXUfKeduRV3isfA&_nc_ss=7b3a8&oh=00_AQXwczaf9IghHYOT-uf1iNKrNFwU0dq1B7L9Xphmz1KNrA&oe=6B1EECE8',
      altText: 'Capri Pants styled with a fitted top',
    },
    {
      url: 'https://scontent-sin2-1.xx.fbcdn.net/v/t39.30808-6/907663276_1832493308005451_7706102305646529063_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s552x414&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=50ad20&_nc_ohc=CIG6ZEvXhlUQ7kNvwEwnyH3&_nc_oc=Ado_r-ZwxTZDJ6a--cpmgWvBGO_YvK2NxikMQ_Wa9UHlbav-odX0OaSfMr2cHMGaRR4&_nc_zt=23&_nc_ht=scontent-sin2-1.xx&_nc_gid=ogDq3b_BXUfKeduRV3isfA&_nc_ss=7b3a8&oh=00_AQWxiB3izZZ-oPzCEFqXp276SaAusI2bUuGjpcKvKDyvZQ&oe=6B1ED2E0',
      altText: 'Detail of the Capri Pants waist and zip',
    },
  ],
  'everyday-tailored-skort': {
    url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/733524173_1703921550862628_9116939015241932599_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=106&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=2j0rrAs9bcUQ7kNvwHHi5FQ&_nc_oc=AdoivnDK-u2uTIBlTaQqjBd-zKK7-6ftMoeCSSp8lApfVPgWDNDvNvdSFU6xT7wOwaU&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=OsGARJrl_sqJtkqNcdj35w&_nc_ss=7b3a8&oh=00_AQVBUZbVKSJ0Zk0KVX__CZCaU7GKkZm4H5qfHCJAkzVaJg&oe=6B1F05D2',
    altText: 'Everyday Tailored Skort in chambray',
  },
  'front-slit-skirt': {
    url: 'https://scontent-sin6-2.xx.fbcdn.net/v/t39.30808-6/707912465_1676313246956792_3639934513664759623_n.jpg?stp=dst-jpg_tt6&cstp=mx1365x2048&ctp=s1365x2048&_nc_cat=104&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=QH2DD-lhAhIQ7kNvwE5hIuu&_nc_oc=Adr-JtS_bXp0QgCU90B8P-KZN33AGsbHETOj2nsunqWu60SfD0VJnLCcGU9Y0ZF7KA4&_nc_zt=23&_nc_ht=scontent-sin6-2.xx&_nc_gid=Dxllb3a4WXolrVtyRqF6Vw&_nc_ss=7b3a8&oh=00_AQUZ4envzISMhqeme7gmM377jt7tXCfzdwlQOJp5nEebpA&oe=6B1F0F2C',
    altText: 'Front Slit Skirt styled for office wear',
  },
  'denim-tweed-jacket': [
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/723361399_1693778405210276_7643191643926622763_n.jpg?stp=dst-jpg_tt6&cstp=mx1366x2048&ctp=p843x403&_nc_cat=102&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=Qy58tvWFGKkQ7kNvwFlLRGI&_nc_oc=AdpumuViw8XO2_XDryiRSKuS-xk64gS3MlYN7cELYBA90r08RaJ_SkRhBOqBDbwaP1k&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=-lUmwb3jLIcpzbc2bVxKug&_nc_ss=7b3a8&oh=00_AQU1c6IlYUpf1alSIHFU35-6oZvxpPyOanCZbtfHJrK2ow&oe=6B1F3A01',
    },
    {
      url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/678546493_1647133323208118_8920075352016097943_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=107&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=18wkkiIlihQQ7kNvwGNBTWC&_nc_oc=AdoAgsr1Zn6G6LOtXJDkSJZK3NINitzLISvfVoF-GUyS4zwWIOVvSpCqSZnOO9DroZs&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=NGU5CBxtOrwdKbxOwtllQA&_nc_ss=7b3a8&oh=00_AQU-3OahCGBMgdSt-DB7lFCB0M5wI5r49vt7p9zs5s7SLw&oe=6B1F2F14',
    },
    {
      url: 'https://scontent-sin11-2.xx.fbcdn.net/v/t39.30808-6/678921102_1647133303208120_7996040879301359388_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=105&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=sP7DM_ByIvcQ7kNvwHiDAQE&_nc_oc=AdqGNLFAiAtvTPI6bBNSWAyU6XMqHmBPcqj3FBq3G_fd99YkhD9F2PTCQxNVa2Ly-TA&_nc_zt=23&_nc_ht=scontent-sin11-2.xx&_nc_gid=geNEsGRO3wYBbTOBq6Nvdw&_nc_ss=7b3a8&oh=00_AQWHWYunZ4Fj9qAQWRCqeo6KXIvvRNItG9UXZd6tKIpp6A&oe=6B1F2A3F',
    },
    {
      url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/678983623_1647133259874791_735862513310358319_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=105&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=Fq6yTwCTIV4Q7kNvwEyu1B8&_nc_oc=Ado_4KdkCVFdLsZpKjK-3qwr35Vi0J3NYeB2phSmBDjtkD1p1ierCFy-E_Y6-vLHqOY&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=EcO3tXYC-wBOUz3dwY25Hg&_nc_ss=7b3a8&oh=00_AQVJbWBiMDWU8snJXBXri6saqYgXf6Ei-b7NKH59zkDmIQ&oe=6B1F1916',
    },
  ],
  'gold-culture-coat': [
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/683301125_1652999115954872_3517722002530901464_n.jpg?stp=cp6_dst-jpg_tt6&cstp=mx1536x2048&ctp=s1080x2048&_nc_cat=108&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=AFubMSYd3vAQ7kNvwFKp1HB&_nc_oc=AdqqbHFLJ68WOq6WsrqCoL4ksaT1wQ2JxEva9xr367XB4LhDBLjU94vhEfgmzjUpsdg&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=q8H_q9IK66cM-qsyB6j8_w&_nc_ss=7b3a8&oh=00_AQUCELJY72UqBGDCNK-2cGUW26F6W9Axe6IYsyOgihJHjg&oe=6B1F241C',
      altText: 'Gold Culture Coat with gold embroidery',
    },
    {
      url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/616041199_1568633134391471_1688163363414369383_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=111&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=TTGKgODjoVAQ7kNvwFJePi6&_nc_oc=Ado6yH1d6UUN3w5HqJoUIhmfSgm4DcTulxnKWfVE7dDZRrsbWkxfvOL1PyJcY8T1YE4&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=h9BkU1jHqgNPeumwrGIQGw&_nc_ss=7b3a8&oh=00_AQW3J2mTzrj9jGBK9tN6LWws-hwHwC-0xoh3IDATchrVqQ&oe=6B1F1001',
    },
    {
      url: 'https://scontent-sin2-1.xx.fbcdn.net/v/t39.30808-6/615064265_1568633077724810_2995669082678453626_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=107&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=AK7EUEAt6qQQ7kNvwFXhPqO&_nc_oc=AdrNjj22h2_G55lgcdHNmBxxAgTWDd1lmXyGcjz5R_AbsLkQPXKxz2TOgf0FiP391lo&_nc_zt=23&_nc_ht=scontent-sin2-1.xx&_nc_gid=jh22QkXBb7kPYuKRTE0l6w&_nc_ss=7b3a8&oh=00_AQUJEa_IJY2EvgyhmQDoxsFMMNgQg-ktKMPitbOLU4GFEw&oe=6B1F150C',
    },
  ],
  'mens-denim-taikpon': [
    {
      url: 'https://scontent-sin11-1.xx.fbcdn.net/v/t39.30808-6/501652516_1387229662531820_2024404072754987440_n.jpg?stp=dst-jpg_tt6&cstp=mx1440x1440&ctp=s640x640&_nc_cat=103&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=jJWPx6Chb40Q7kNvwET_rmg&_nc_oc=Adr_7Aoyj_cpsYYvLmNVAuwvI2e-qKeWJoYJlBH2Y9L31AJ71-J5cy2roArf1wPKR_w&_nc_zt=23&_nc_ht=scontent-sin11-1.xx&_nc_gid=leSmgXyMJYYLr5KllJftWQ&_nc_ss=7b3a8&oh=00_AQUd-M_apaZMZdzDOFVHQ78PXQuZsoySDTVy2x1pzNPx0A&oe=6B1EEC6B',
      altText: 'Denim taikpon worn open over a shirt',
    },
    {
      url: 'https://scontent-sin6-2.xx.fbcdn.net/v/t39.30808-6/501717032_1387229652531821_6789362369783966317_n.jpg?stp=dst-jpg_tt6&cstp=mx1440x1440&ctp=s640x640&_nc_cat=100&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=gipQaQ2Xp2UQ7kNvwFybHZ2&_nc_oc=AdrizkuNQVz-b70r0pf-dkt91qLDXjyU8YR-IH5ARggy_1E8oiX1KdP-BkWFIQoCYW8&_nc_zt=23&_nc_ht=scontent-sin6-2.xx&_nc_gid=leSmgXyMJYYLr5KllJftWQ&_nc_ss=7b3a8&oh=00_AQXpohAgXFo_N6sBVQHtTdrkkDngyX702CKk9ipFbwpKhg&oe=6B1EBD35',
      altText: 'Detail of the denim taikpon stitching',
    },
    {
      url: 'https://scontent-sin11-2.xx.fbcdn.net/v/t39.30808-6/502661469_1387229665865153_1037491999539446330_n.jpg?stp=dst-jpg_tt6&cstp=mx1440x1440&ctp=s640x640&_nc_cat=101&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=7Xr29SaxgOQQ7kNvwFFXhWe&_nc_oc=AdoebzYBLZYkX_VEh9ew3kr_gs0lbNExMhhzJQHaFpIGk4MaSwROvE96b3N9A3-ri7I&_nc_zt=23&_nc_ht=scontent-sin11-2.xx&_nc_gid=leSmgXyMJYYLr5KllJftWQ&_nc_ss=7b3a8&oh=00_AQWuYYZ1JjHMADCGQd5TbZOmP8Zs5DhBc5dvLXlWiXP3Ug&oe=6B1EE7C7',
      altText: 'Denim taikpon styled for modern traditional wear',
    },
  ],
  'the-aura-set': [
    {
      url: 'https://scontent-sin2-2.xx.fbcdn.net/v/t39.30808-6/746742938_1717352779519505_7655238935425095946_n.jpg?stp=dst-jpg_tt6&cstp=mx2048x2048&ctp=s2048x2048&_nc_cat=106&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=ZXP4ADocUPAQ7kNvwEoDNad&_nc_oc=AdqCWHU3yEJz3rN6mZaApEIes-IyVBIBlDUBw04JGcgj_Z4_FcpKQgHy7VprIGgXDhg&_nc_zt=23&_nc_ht=scontent-sin2-2.xx&_nc_gid=u2abEs_cmTQeuLrbV-9fGg&_nc_ss=7b3a8&oh=00_AQXzIdpsq3esl-VIvTc1dvl-D4S9tnTXqhHbr7FfOXDJDg&oe=6B1F3217',
    },
    {
      url: 'https://scontent-sin6-1.xx.fbcdn.net/v/t39.30808-6/694629476_1662019255052858_2962439889547323094_n.jpg?stp=dst-jpg_tt6&cstp=mx960x960&ctp=s960x960&_nc_cat=105&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=sjzVnuECLKAQ7kNvwEpSCrI&_nc_oc=AdqOdItZT8ar0N95MgnucnpmzOGdV0-JPnayEvRq83u-neP-kk8AXAD5_SOCC3aHRXc&_nc_zt=23&_nc_ht=scontent-sin6-1.xx&_nc_gid=t4IkrUmTcZj3kfzNWE5G7A&_nc_ss=7b3a8&oh=00_AQV2V4THHmYCPi1K_X5crZNkXPZKn9_t-t8DINCiKpIZ4w&oe=6B1F326A',
    },
    {
      url: 'https://scontent-sin6-3.xx.fbcdn.net/v/t39.30808-6/747378838_1717352742852842_8097805002665908100_n.jpg?stp=dst-jpg_tt6&cstp=mx1366x2048&ctp=s1366x2048&_nc_cat=111&_nc_map=urlgen_bucketless&ccb=1-7&_nc_sid=833d8c&_nc_ohc=3Hge4BRZjTYQ7kNvwH-FvJr&_nc_oc=AdrLhCgRBTgy5wQMPKfV36INFdVbxxe33dkF8Cnv_HdeRHCtQ0spZiS6gd5Vm9l23Ts&_nc_zt=23&_nc_ht=scontent-sin6-3.xx&_nc_gid=E9b_Ws7m9y_qb7Gn5LeXNw&_nc_ss=7b3a8&oh=00_AQUx4gjjtmVmC9RVl7xnHw6HlyEkgJwe3eTzff15CeFdxw&oe=6B1F3BAC',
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
    code: 'YP-2026-0001',
    daysAgo: 6,
    hour: 15,
    customerName: 'Ma Thida',
    customerPhone: '09-400-000-001',
    channel: 'messenger',
    status: 'DELIVERED' as const,
    note: 'Deliver before Thingyan.',
    items: [
      { slug: 'boat-neck-top', quantity: 1 },
      { slug: 'capri-pants', quantity: 1 },
    ],
  },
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
    items: [{ slug: 'boat-neck-top', quantity: 2 }],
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
    { slug: 'boat-neck-top', rank: 1 },
    { slug: 'the-lotus-dress', rank: 3 },
    { slug: 'capri-pants', rank: 3 },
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
