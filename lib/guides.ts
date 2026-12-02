import type { Category } from "./retailers";

/**
 * Shopping guides: one indexable page per category at /best/<slug>.
 * The advice here is general buying know-how written for India. Price bands
 * are rough market ranges, not quotes; live prices always come from the store.
 */
export interface Guide {
  slug: string;
  category: Category;
  /** Plural display name, e.g. "Electric kettles". */
  name: string;
  /** Query the picks and "search all" link run. */
  query: string;
  /** <title>, kept under ~60 characters. */
  title: string;
  /** Meta description, ~150 characters. */
  description: string;
  intro: string;
  lookFor: { title: string; body: string }[];
  /** Rough price bands per tier, in words. */
  priceBands: { premium: string; everyday: string; budget: string };
  faqs: { q: string; a: string }[];
  /** Popular searches people run in this category (each links to /search). */
  popular: string[];
}

export const GUIDES: Guide[] = [
  {
    slug: "electric-kettles",
    category: "kettle",
    name: "Electric kettles",
    query: "kettle",
    title: "Best electric kettles in India: compare stores",
    description:
      "Compare electric kettles from Smeg and KitchenAid to Pigeon and Prestige across Amazon, Croma, Flipkart and more. What to look for and what to pay.",
    intro:
      "An electric kettle is the quietest workhorse in an Indian kitchen: chai, instant noodles, a hot-water bottle on a cold night. Below are picks from luxury, everyday and budget stores side by side, plus a short guide to choosing one that lasts.",
    lookFor: [
      {
        title: "Capacity",
        body: "1 to 1.2 litres suits one or two people. A family that makes chai for four or more is happier with 1.5 to 1.8 litres.",
      },
      {
        title: "Inside material",
        body: "Look for food-grade stainless steel (often sold as SS 304) on the inside. Plastic bodies are cheaper and stay cool, but the water should touch steel or glass.",
      },
      {
        title: "Safety",
        body: "Auto shut-off when the water boils and boil-dry protection are must-haves. A cool-touch handle and a lid that locks help with small children around.",
      },
      {
        title: "Wattage",
        body: "1500 W boils a litre in about four minutes. Higher wattage is faster but check that your socket and wiring can take it.",
      },
      {
        title: "Warranty and service",
        body: "Brands with service centres in your city (Prestige, Havells, Philips, Bajaj) make a one or two year warranty worth more.",
      },
    ],
    priceBands: {
      budget: "roughly ₹600 to ₹1,500 for a reliable 1.5 litre steel kettle",
      everyday: "roughly ₹1,500 to ₹4,000 for better finishes, glass bodies or temperature control",
      premium: "₹8,000 and up for design pieces like Smeg, KitchenAid or De’Longhi",
    },
    faqs: [
      {
        q: "Is a steel or glass kettle better?",
        a: "Both are fine for health. Steel is tougher and hides scale; glass lets you see the water and looks lovely but needs gentler handling.",
      },
      {
        q: "How do I remove white scale from a kettle?",
        a: "Boil a mix of water and a spoon of citric acid or white vinegar, leave it for 20 minutes, then rinse well. Hard-water cities need this every few weeks.",
      },
      {
        q: "Can I make tea or milk directly in an electric kettle?",
        a: "Most kettles are made only for water. Boiling milk can burn onto the heating plate and void the warranty, so check the manual or pick a multi-cook kettle.",
      },
    ],
    popular: ["electric kettle 1.5 litre", "glass kettle", "smeg kettle", "travel kettle"],
  },
  {
    slug: "sneakers",
    category: "sneakers",
    name: "Sneakers",
    query: "sneakers",
    title: "Best sneakers in India: luxury to budget, compared",
    description:
      "Compare sneakers from Nike, Puma, Skechers, Hugo Boss and more across Myntra, Amazon, AJIO Luxe and Flipkart. Sizing tips, materials and what to pay.",
    intro:
      "White leather for the office, mesh for long walks, a statement pair for the weekend. Here are sneakers from India’s luxury, everyday and budget stores in one place, with a quick guide to getting the fit and the material right.",
    lookFor: [
      {
        title: "Fit and size",
        body: "Indian and UK sizes match on most brands; US sizes run one bigger. Read each brand’s chart, and if you are between sizes, go up half for walking shoes.",
      },
      {
        title: "Upper material",
        body: "Leather lasts and wipes clean but runs warm in summer. Mesh and knit breathe better and are lighter. Suede looks rich but hates the monsoon.",
      },
      {
        title: "Sole and cushioning",
        body: "For all-day walking, look for a cushioned midsole (EVA or a brand foam) and a rubber outsole with some grip. Flat cupsoles are for style more than distance.",
      },
      {
        title: "Returns",
        body: "Fit is personal. Prefer listings with an easy size exchange, which Myntra, AJIO and Amazon usually offer on fashion.",
      },
    ],
    priceBands: {
      budget: "under about ₹2,000 for everyday canvas and casual pairs",
      everyday: "roughly ₹3,000 to ₹8,000 for Nike, Puma, Adidas and Skechers",
      premium: "₹10,000 and up for designer and premium leather sneakers",
    },
    faqs: [
      {
        q: "How do I keep white sneakers clean?",
        a: "Wipe them after wear, use a soft brush with mild soap for the sole, and let them air-dry away from direct sun. Avoid the washing machine for leather.",
      },
      {
        q: "Are running shoes good for everyday wear?",
        a: "Yes, they are comfortable, but they wear out faster on rough roads. A casual sneaker with a rubber cupsole usually lasts longer for daily errands.",
      },
    ],
    popular: ["white sneakers", "running shoes", "sneakers for women", "leather sneakers men"],
  },
  {
    slug: "perfumes",
    category: "perfume",
    name: "Perfumes",
    query: "perfume",
    title: "Best perfumes in India: designer to affordable",
    description:
      "Compare perfumes from Versace, Montblanc, Lattafa, Ajmal and more across Nykaa Luxe, Myntra and Amazon. EDP vs EDT, longevity in Indian weather and what to pay.",
    intro:
      "Indian heat changes how a perfume wears: bright citrus fades fast, warm ouds and ambers can feel heavy at noon. Here are designer, everyday and budget fragrances side by side, and a short guide to choosing one that suits the weather and you.",
    lookFor: [
      {
        title: "Concentration",
        body: "Eau de Parfum (EDP) usually lasts longer than Eau de Toilette (EDT). Attars and extraits are the strongest. In humid weather an EDP is often worth the extra.",
      },
      {
        title: "Notes for the season",
        body: "Citrus, aquatic and green notes feel fresh in summer and monsoon. Oud, amber, vanilla and spice shine in winter evenings.",
      },
      {
        title: "Authenticity",
        body: "Buy designer bottles from the brand, an authorised store or a marketplace listing sold by the brand. Very large discounts on new launches are a warning sign.",
      },
      {
        title: "Try before a big bottle",
        body: "Skin changes a scent. Many brands sell 10 ml or 30 ml sizes, which are a cheaper way to be sure.",
      },
    ],
    priceBands: {
      budget: "under about ₹1,000 for body mists, deos and small attars",
      everyday: "roughly ₹1,500 to ₹4,000 for Indian and Middle Eastern houses",
      premium: "₹6,000 and up for designer EDPs and niche houses",
    },
    faqs: [
      {
        q: "How can I make perfume last longer?",
        a: "Apply right after a shower on moisturised skin, on pulse points and clothes. Don’t rub your wrists together, and keep the bottle away from heat and sunlight.",
      },
      {
        q: "What is the difference between EDP and EDT?",
        a: "EDP has more perfume oil (about 15 to 20 percent) than EDT (about 5 to 15 percent), so it usually lasts longer and projects more.",
      },
    ],
    popular: ["perfume for men", "perfume for women", "oud perfume", "long lasting perfume"],
  },
  {
    slug: "table-lamps",
    category: "table-lamp",
    name: "Table lamps",
    query: "table lamp",
    title: "Best table lamps in India: designer to budget",
    description:
      "Compare table lamps for bedside, study and living room across Pepperfry, Amazon, Flipkart and luxury stores. Light colour, bulb types and what to pay.",
    intro:
      "A good table lamp makes a room feel finished: a warm glow by the bed, focused light on a study desk, a sculptural piece on a console. Here are lamps from designer, everyday and budget stores together, with a guide to the light you actually need.",
    lookFor: [
      {
        title: "Purpose",
        body: "Bedside and living-room lamps should glow softly through a fabric shade. A study lamp needs a directional head and steady, flicker-free light.",
      },
      {
        title: "Light colour",
        body: "Warm white (2700 to 3000 K) feels cosy for evenings. Cool white (5000 to 6500 K) is crisp for reading and work. Some smart lamps let you switch.",
      },
      {
        title: "Bulb and base",
        body: "Check whether the bulb is included and its holder type (B22 pin or E27 screw are most common in India) so replacements are easy to find.",
      },
      {
        title: "Size and stability",
        body: "Lamp plus shade should sit around eye level when you are seated. A heavier base is safer with pets and children.",
      },
    ],
    priceBands: {
      budget: "roughly ₹500 to ₹1,500 for simple bedside and study lamps",
      everyday: "roughly ₹1,500 to ₹5,000 for ceramic, wooden and smart lamps",
      premium: "₹8,000 and up for designer and statement lamps",
    },
    faqs: [
      {
        q: "Which lamp is best for studying?",
        a: "An LED desk lamp with an adjustable arm, neutral to cool white light and no visible flicker. Place it on the side opposite your writing hand to avoid shadows.",
      },
      {
        q: "Are smart lamps worth it?",
        a: "If you like dimming from your phone or a voice assistant, yes. They usually need 2.4 GHz Wi-Fi and the brand’s app.",
      },
    ],
    popular: ["bedside lamp", "study lamp", "ceramic table lamp", "smart lamp"],
  },
  {
    slug: "headphones",
    category: "headphones",
    name: "Headphones",
    query: "headphones",
    title: "Best headphones in India: compare across stores",
    description:
      "Compare wireless headphones and earbuds from Sony, JBL, boAt, Apple and more across Croma, Amazon, Flipkart and Tata CLiQ Luxury. ANC, battery and what to pay.",
    intro:
      "Commutes, calls, workouts, long flights: the right headphones depend on where you wear them. Here are premium, everyday and budget picks from India’s electronics stores side by side, with a guide to the features that matter.",
    lookFor: [
      {
        title: "Style",
        body: "Over-ear is the most comfortable for long listening and blocks the most noise. Earbuds are pocketable and best for the gym and commutes.",
      },
      {
        title: "Noise cancellation",
        body: "Active noise cancellation (ANC) helps on metros, flights and in busy offices. Cheaper ANC can feel pressurised, so look for reviews that mention comfort.",
      },
      {
        title: "Battery and charging",
        body: "Over-ear models often last 30 hours or more. Fast charging (a few hours of play from 10 minutes) matters more than the headline number.",
      },
      {
        title: "Calls and codecs",
        body: "If you take many calls, look for multiple mics and multipoint pairing. Android users get better sound from LDAC or aptX; iPhones use AAC.",
      },
      {
        title: "Warranty",
        body: "Buy from the brand or an authorised seller so the Indian warranty is valid, especially for imported premium models.",
      },
    ],
    priceBands: {
      budget: "roughly ₹1,000 to ₹2,500 for wireless earbuds and basic over-ears",
      everyday: "roughly ₹3,000 to ₹15,000 for good ANC from JBL, Sony and others",
      premium: "₹20,000 and up for flagship noise-cancelling headphones",
    },
    faqs: [
      {
        q: "Earbuds or over-ear headphones?",
        a: "Earbuds for portability and workouts; over-ear for comfort over long sessions and the strongest noise cancellation.",
      },
      {
        q: "Is IPX rating important?",
        a: "For workouts and the monsoon, an IPX4 or higher rating means the earbuds can handle sweat and splashes.",
      },
    ],
    popular: [
      "noise cancelling headphones",
      "wireless earbuds",
      "gaming headphones",
      "headphones under 2000",
    ],
  },
  {
    slug: "linen-shirts",
    category: "linen-shirt",
    name: "Linen shirts",
    query: "linen shirt",
    title: "Best linen shirts in India: premium to budget",
    description:
      "Compare linen shirts from luxury labels to everyday brands across Myntra, AJIO, Tata CLiQ and Amazon. Pure linen vs blends, fit, care and what to pay.",
    intro:
      "Nothing handles an Indian summer like linen. It breathes, dries fast and looks better with a few creases. Here are linen shirts from luxury, everyday and budget stores together, and a guide to telling good linen from a cheap blend.",
    lookFor: [
      {
        title: "Pure linen or a blend",
        body: "100 percent linen is the coolest and softens with every wash. Linen-cotton blends wrinkle less and cost less. Check the fabric line on the listing, not just the title.",
      },
      {
        title: "Weight and weave",
        body: "Lighter linen is best for humid cities; slightly heavier linen drapes better and is less see-through in light colours.",
      },
      {
        title: "Fit",
        body: "A relaxed or regular fit lets air move, which is the point of linen. Slim fits look sharp but feel warmer.",
      },
      {
        title: "Care",
        body: "Gentle wash, dry in shade, iron while slightly damp. Expect a little shrinkage on the first wash with pure linen.",
      },
    ],
    priceBands: {
      budget: "roughly ₹700 to ₹1,500, often linen blends",
      everyday: "roughly ₹1,500 to ₹3,500 for pure linen from good brands",
      premium: "₹5,000 and up for designer and heritage labels",
    },
    faqs: [
      {
        q: "Does linen shrink?",
        a: "Pure linen can shrink a little on the first wash. Wash cold and line-dry; many brands pre-wash their linen to reduce this.",
      },
      {
        q: "Can I wear linen to the office?",
        a: "Yes. Solid colours in a regular fit with a neat collar work well; pair with chinos or tailored trousers.",
      },
    ],
    popular: ["linen shirt men", "linen shirt women", "white linen shirt", "pure linen shirt"],
  },
  {
    slug: "handbags",
    category: "handbag",
    name: "Handbags",
    query: "handbag",
    title: "Best handbags in India: luxury to affordable",
    description:
      "Compare handbags, totes and shoulder bags from Michael Kors, Coach, Lavie, Caprese and more across Tata CLiQ Luxury, Myntra, AJIO and Amazon.",
    intro:
      "A handbag carries your whole day, so it should fit your life as well as your outfit. Here are luxury, everyday and budget bags side by side, with a guide to sizes, materials and spotting quality.",
    lookFor: [
      {
        title: "Size and shape",
        body: "Totes carry a laptop and lunch, shoulder bags suit daily errands, and crossbody or sling bags keep hands free while travelling. Check the dimensions against what you carry.",
      },
      {
        title: "Material",
        body: "Genuine leather ages well and costs more. Good vegan (PU) leather is lighter and easier to wipe clean. Canvas is casual and sturdy.",
      },
      {
        title: "Hardware and stitching",
        body: "Smooth zips, even stitching and sturdy metal fittings are signs of a bag that will last. Look at close-up photos before you buy.",
      },
      {
        title: "Authenticity",
        body: "For luxury labels, buy from the brand or authorised luxury stores like Tata CLiQ Luxury or AJIO Luxe.",
      },
    ],
    priceBands: {
      budget: "roughly ₹800 to ₹2,000 for everyday totes and slings",
      everyday: "roughly ₹2,000 to ₹6,000 for Indian brands like Lavie, Caprese and Baggit",
      premium: "₹10,000 and up for designer leather bags",
    },
    faqs: [
      {
        q: "How do I care for a leather handbag?",
        a: "Keep it stuffed and in its dust bag, away from damp. Wipe with a dry cloth, and condition the leather a few times a year.",
      },
      {
        q: "What size bag fits a laptop?",
        a: "A tote around 38 to 40 cm wide fits most 13 to 14 inch laptops; check the listing for a padded sleeve.",
      },
    ],
    popular: ["tote bag", "sling bag for women", "leather handbag", "office bag women"],
  },
  {
    slug: "coffee-makers",
    category: "coffee-maker",
    name: "Coffee makers",
    query: "coffee maker",
    title: "Best coffee makers in India: espresso, drip, press",
    description:
      "Compare espresso machines, drip coffee makers and French presses from De’Longhi, Philips, Morphy Richards and more across Croma, Amazon and Flipkart.",
    intro:
      "From a French press on a slow Sunday to a proper espresso machine for flat whites, there is a coffee maker for every kitchen and budget. Here are premium, everyday and budget picks together, and a guide to which type suits how you drink coffee.",
    lookFor: [
      {
        title: "Type",
        body: "French press and South Indian filters are simple and cheap. Drip machines make a pot for many people. Espresso machines make cafe-style drinks but need practice and fresh beans.",
      },
      {
        title: "Milk frothing",
        body: "If you love cappuccinos, look for a steam wand or an automatic milk frother. Many entry machines have a basic wand that still does a good job.",
      },
      {
        title: "Grinder",
        body: "Freshly ground beans make the biggest difference. Bean-to-cup machines include one; otherwise budget for a separate burr grinder or buy fresh ground coffee.",
      },
      {
        title: "Cleaning and service",
        body: "Removable drip trays and brew groups make cleaning easy. Hard water scales machines quickly, so descale regularly and check service availability in your city.",
      },
    ],
    priceBands: {
      budget: "roughly ₹800 to ₹2,500 for French presses, moka pots and filters",
      everyday: "roughly ₹2,500 to ₹10,000 for drip machines and entry espresso makers",
      premium: "₹15,000 and up for semi-automatic and bean-to-cup espresso machines",
    },
    faqs: [
      {
        q: "Which coffee maker is best for beginners?",
        a: "A French press or a drip machine is forgiving and cheap. Move to espresso when you want milk drinks and are happy to tinker.",
      },
      {
        q: "Can I use South Indian filter coffee powder in a machine?",
        a: "Filter powder often has chicory and a fine grind meant for the steel filter. It works in a drip machine; espresso machines do better with pure coffee ground for espresso.",
      },
    ],
    popular: ["espresso machine", "french press", "drip coffee maker", "coffee grinder"],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}

/** Guide for a category id (used to link the category bar's topics to their guides). */
export function guideForCategory(category: string): Guide | undefined {
  return GUIDES.find((g) => g.category === category);
}
