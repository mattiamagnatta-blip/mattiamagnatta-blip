import type { ModelOutput } from "./kit";
import type { Agent, Facts } from "./listing";

/** A fictional home. The output below was written in advance and makes no API call. */
export const SAMPLE_FACTS: Facts = {
  address: "418 Larkmoor Lane, Fairhollow, Oregon",
  price: 725000,
  beds: 3,
  baths: 2.5,
  sqft: 1940,
  features: [
    "Kitchen renovated in 2022 with quartz countertops and a gas range",
    "Oak hardwood floors on the main level",
    "Gas fireplace in the living room",
    "Primary bedroom with walk-in closet",
    "Fenced backyard with cedar deck",
    "Attached two-car garage",
    "Roof replaced in 2021",
  ].join("\n"),
  photoLabels: [],
  openHouse: { date: "2027-03-13", start: "13:00", end: "16:00" },
};

export const SAMPLE_AGENT: Agent = {
  name: "Jordan Avery",
  brokerage: "Example Realty",
  phone: "(555) 555-0142",
  email: "jordan@example.com",
};

export const SAMPLE_OUTPUT: ModelOutput = {
  mls: {
    short:
      "Three-bedroom, 2.5-bath home with 1,940 sq ft. The kitchen was renovated in 2022 with quartz countertops and a gas range. Oak hardwood floors, gas fireplace, fenced backyard with cedar deck and attached two-car garage.",
    medium:
      "The kitchen at 418 Larkmoor Lane was renovated in 2022 and has quartz countertops and a gas range. Oak hardwood floors run through the main level, and the living room has a gas fireplace. The primary bedroom includes a walk-in closet. Outside, a cedar deck overlooks the fenced backyard. This home offers 3 bedrooms, 2.5 baths and 1,940 sq ft, with an attached two-car garage and a roof replaced in 2021.",
    long:
      "Start in the kitchen, renovated in 2022 with quartz countertops and a gas range. Oak hardwood floors cover the main level, where a gas fireplace anchors the living room.\n\nThe home has 3 bedrooms and 2.5 baths across 1,940 sq ft. The primary bedroom includes a walk-in closet.\n\nOut back, a cedar deck opens onto a fenced backyard, giving you a place to set a table outdoors. An attached two-car garage handles parking and storage.\n\nThe roof was replaced in 2021. Offered at $725,000. Schedule a showing to see 418 Larkmoor Lane in person.",
  },
  instagram: {
    caption_1:
      "Just listed: 418 Larkmoor Lane 🏡\n\n3 beds, 2.5 baths and 1,940 sq ft, with a kitchen renovated in 2022, a gas fireplace and a cedar deck out back. Offered at $725,000.\n\nMessage me for details.\n\n#JustListed #Fairhollow #OregonRealEstate #HomeForSale",
    caption_2:
      "Let's talk about this kitchen. Renovated in 2022, with quartz countertops and a gas range ready for Sunday breakfast.\n\nSee it at 418 Larkmoor Lane, Fairhollow.\n\n#KitchenInspo #QuartzCountertops #Fairhollow #JustListed",
    caption_3:
      "By the numbers:\n\n3 bedrooms\n2.5 baths\n1,940 sq ft\n2-car attached garage\n2022 kitchen renovation\n2021 roof\n$725,000\n\n418 Larkmoor Lane, Fairhollow. Send me a message to book a showing.\n\n#HomeForSale #Fairhollow #RealEstate",
    caption_4:
      "Evening plans: gas fireplace in the living room, or out on the cedar deck? 🔥\n\n418 Larkmoor Lane has both. Which would you pick?\n\n#Fairhollow #CedarDeck #Fireplace #HouseHunting",
    caption_5:
      "Open house at 418 Larkmoor Lane!\n\nSaturday, March 13, 1 PM to 4 PM\n\nCome see the oak hardwood floors, the 2022 kitchen and the fenced backyard for yourself.\n\n#OpenHouse #Fairhollow #OregonRealEstate",
  },
  email: {
    subject: "Just listed: 418 Larkmoor Lane, Fairhollow",
    body:
      "Hello,\n\nI have a new listing to share: 418 Larkmoor Lane in Fairhollow, offered at $725,000.\n\nThe kitchen was renovated in 2022 and has quartz countertops and a gas range. Oak hardwood floors run through the main level, and there is a gas fireplace in the living room. The primary bedroom has a walk-in closet.\n\nOutside, you'll find a cedar deck and a fenced backyard. The home also has an attached two-car garage, and the roof was replaced in 2021. In all, it has 3 bedrooms, 2.5 baths and 1,940 sq ft.\n\nI'm hosting an open house on Saturday, March 13, 1 PM to 4 PM. Stop by at any point, look around and ask me anything about the home.\n\nIf you'd like more details or another time to visit, just reply to this email. And if you know someone who is looking in Fairhollow, please pass this along.",
  },
  flyer: {
    headline: "A 2022 kitchen and a cedar deck out back",
    blurb: "Cook in the renovated kitchen, settle in by the gas fireplace, or take dinner out to the cedar deck.",
    bullets: [
      "Kitchen renovated in 2022, quartz countertops",
      "Oak hardwood floors on the main level",
      "Gas fireplace in the living room",
      "Primary bedroom with walk-in closet",
      "Fenced backyard with cedar deck",
      "Attached two-car garage, roof replaced in 2021",
    ],
  },
  video: {
    scene_1: { shot: "Slow push toward the front of the home", voiceover: "Welcome to 418 Larkmoor Lane, a new listing here in Fairhollow, Oregon.", on_screen_text: "418 Larkmoor Lane" },
    scene_2: { shot: "Pan across the quartz countertops to the gas range", voiceover: "The kitchen was renovated in 2022, with quartz countertops and a gas range.", on_screen_text: "Kitchen renovated in 2022" },
    scene_3: { shot: "Low angle along the oak floors to the fireplace", voiceover: "Oak hardwood floors lead you through to the living room's gas fireplace.", on_screen_text: "Oak floors, gas fireplace" },
    scene_4: { shot: "Walk into the primary bedroom, then the closet", voiceover: "There are three bedrooms, including a primary bedroom with a walk-in closet.", on_screen_text: "3 beds | 2.5 baths" },
    scene_5: { shot: "Step onto the cedar deck, then show the backyard", voiceover: "Step outside to a cedar deck and a backyard that's already fenced.", on_screen_text: "Cedar deck, fenced backyard" },
    scene_6: { shot: "Return to the front of the home", voiceover: "It's offered at $725,000. Join us at the open house on Saturday, March 13.", on_screen_text: "Open house: Sat, March 13" },
  },
  left_out: [],
};
