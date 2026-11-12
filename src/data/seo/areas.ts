import type { Area } from './types';

// Facts here are limited to things that are plainly true of the place. DevForge ICT works remotely with every
// area, so each page says so honestly rather than implying an office or a visit.

export const AREAS: Area[] = [
  {
    slug: 'wichita',
    name: 'Wichita',
    county: 'Sedgwick County',
    lat: 37.6872,
    lon: -97.3301,
    title: 'Web Developer in Wichita, KS for Small Businesses',
    description:
      'A Wichita-based web developer building fast websites and custom software for Wichita small businesses: salons, shops, trades, restaurants and more. Free first call.',
    h1: 'Web developer and software studio in Wichita, Kansas',
    lede: 'DevForge ICT is a small studio based in Wichita. We build websites, booking tools and custom software for the independent businesses that make this city run.',
    local: [
      'Wichita is Kansas\'s largest city and long known as the Air Capital of the World, so many local businesses serve the aerospace workforce and their families, from diners near the plants to auto shops and salons.',
      'Neighborhoods like Old Town, Delano and College Hill each have their own mix of restaurants, boutiques and service businesses that compete for the same searches.',
      'Because we are based here, a local business owner can reach us by phone or Zoom in the same time zone, with no handoff to an agency in another state.',
    ],
    searchers:
      'People in Wichita searching for a web developer, a web designer or software help are usually comparing a few local options. We make that easy: clear scope, plain pricing talks and a free first call. Most of our work is done by Zoom and email, so meeting in person is optional.',
    industries: ['salons-and-barbershops', 'contractors-and-trades', 'coffee-shops-and-restaurants', 'auto-repair-shops'],
    faqs: [
      {
        question: 'Are you a Wichita company?',
        answer:
          'Yes. DevForge ICT is a small studio based in Wichita. We work mostly over Zoom and email, which keeps projects quick and costs down.',
      },
      {
        question: 'Do I need to meet in person?',
        answer:
          'No. Everything from the first call to launch can happen remotely. If you would rather talk by phone, that works too.',
      },
      {
        question: 'What do Wichita small businesses usually ask for?',
        answer:
          'Most start with a new or refreshed website, then add things like online booking, a Google Business Profile cleanup or a small custom tool for scheduling or tracking jobs.',
      },
    ],
    mapLabel: 'Wichita',
  },
  {
    slug: 'derby',
    name: 'Derby',
    county: 'Sedgwick County',
    lat: 37.5455,
    lon: -97.2689,
    title: 'Web Developer for Derby, KS Small Businesses',
    description:
      'Websites and custom software for Derby, Kansas small businesses, from a web developer based in nearby Wichita. Fast sites, local search setup and a free first call.',
    h1: 'Web developer for Derby, Kansas businesses',
    lede: 'Derby sits just southeast of Wichita, and its businesses draw from both a close-knit town and the wider metro. We build websites that work for both.',
    local: [
      'Derby is part of the Wichita metro in Sedgwick County, so a Derby business competes for searches that also reach Wichita customers.',
      'Locally owned shops, salons, restaurants and service companies in a town this size often grow through word of mouth, which a good website and an accurate Google listing amplify.',
      'We are a short distance away in Wichita, and we work remotely with Derby clients by default.',
    ],
    searchers:
      'Derby owners tend to search for a local web designer or "website for my business" and want someone who will answer the phone. We offer a free first call and handle the rest by Zoom and email.',
    industries: ['salons-and-barbershops', 'coffee-shops-and-restaurants', 'contractors-and-trades'],
    faqs: [
      {
        question: 'Do you work with businesses in Derby?',
        answer:
          'Yes. Derby is part of the Wichita area we serve, and we work with clients there regularly by Zoom and email.',
      },
      {
        question: 'Can my Derby business show up for Wichita searches too?',
        answer:
          'Often, yes. We set up your pages and Google Business Profile to name both Derby and the surrounding metro area where it is true for your business.',
      },
    ],
    group: 'wichita',
  },
  {
    slug: 'andover',
    name: 'Andover',
    county: 'Butler County',
    lat: 37.7136,
    lon: -97.137,
    title: 'Web Developer for Andover, KS Small Businesses',
    description:
      'Websites, booking tools and local search setup for Andover, Kansas small businesses, built by a web developer based in nearby Wichita. Free first call.',
    h1: 'Web developer for Andover, Kansas businesses',
    lede: 'Andover is a growing community on the east side of the Wichita metro. Local businesses here need a site that shows they are both neighborhood and professional.',
    local: [
      'Andover lies east of Wichita along US-54, mostly in Butler County, and many residents shop and work in both Andover and Wichita.',
      'A growing community means a steady flow of new residents searching online for local providers they have not used before.',
      'We are based in Wichita and work with Andover businesses remotely.',
    ],
    searchers:
      'New residents search for services by name and category, such as a salon, a landscaper or a dentist. A clear website with your services, hours and service area helps those searches land on you.',
    industries: ['contractors-and-trades', 'salons-and-barbershops', 'health-and-wellness-practices'],
    faqs: [
      {
        question: 'Do you serve Andover businesses?',
        answer:
          'Yes. We work with Andover and the surrounding Butler and Sedgwick County area by Zoom and email.',
      },
      {
        question: 'How long does a small business website take?',
        answer:
          'A straightforward site can be live in about a week once we have your photos, services and hours. Larger projects take longer and we say so up front.',
      },
    ],
    group: 'wichita',
  },
  {
    slug: 'haysville',
    name: 'Haysville',
    county: 'Sedgwick County',
    lat: 37.5653,
    lon: -97.3509,
    title: 'Web Developer for Haysville, KS Small Businesses',
    description:
      'Websites and software for Haysville, Kansas small businesses from a Wichita-based web developer. Fast, affordable sites set up for local search. Free first call.',
    h1: 'Web developer for Haysville, Kansas businesses',
    lede: 'Haysville is a close neighbor on Wichita\'s south side. Its small businesses do best with a simple, honest website and a Google listing that matches.',
    local: [
      'Haysville borders Wichita to the south in Sedgwick County, so customers move easily between the two.',
      'Many local businesses here are owner-operated, with little time for marketing, so a low-maintenance site matters.',
      'We work with Haysville clients remotely from our Wichita base.',
    ],
    searchers:
      'People in Haysville often search for a nearby shop, repair service or contractor first. We make sure your site and listing answer those searches clearly and keep upkeep small.',
    industries: ['auto-repair-shops', 'contractors-and-trades', 'retail-and-boutique-shops'],
    faqs: [
      {
        question: 'Do you work with Haysville businesses?',
        answer: 'Yes. We serve Haysville as part of the Wichita area, working by Zoom and email.',
      },
      {
        question: 'Can you keep the site updated for me?',
        answer:
          'Yes. Our optional care plan covers small monthly updates, security and hosting, so you can stay focused on your customers.',
      },
    ],
    group: 'wichita',
  },
  {
    slug: 'newton',
    name: 'Newton',
    county: 'Harvey County',
    lat: 38.0467,
    lon: -97.345,
    title: 'Web Developer for Newton, KS Small Businesses',
    description:
      'Fast websites and local search setup for Newton, Kansas small businesses, from a Wichita web developer working remotely. Free first call, plain pricing.',
    h1: 'Web developer for Newton, Kansas businesses',
    lede: 'Newton is the Harvey County seat, a railroad town with a busy downtown and a loyal local customer base. Your website should feel as established as you are.',
    local: [
      'Newton has a long railroad history and a downtown of independent shops and restaurants, plus Bethel College in neighboring North Newton.',
      'Its position on I-135 north of Wichita brings both local regulars and travelers passing through.',
      'We are about a half-hour south and work with Newton clients remotely.',
    ],
    searchers:
      'Searchers here look for a place by name, by category and by "near me" while traveling. Accurate hours, a clear menu or service list and directions turn travelers into customers.',
    industries: ['coffee-shops-and-restaurants', 'retail-and-boutique-shops', 'nonprofits-and-community-groups'],
    faqs: [
      {
        question: 'Do you work with Newton businesses?',
        answer: 'Yes. We work with Newton and the rest of Harvey County by Zoom and email.',
      },
      {
        question: 'Can you help travelers find my shop on I-135?',
        answer:
          'We set up your site and Google listing with accurate hours and directions, which is what travelers searching nearby rely on.',
      },
    ],
  },
  {
    slug: 'hutchinson',
    name: 'Hutchinson',
    county: 'Reno County',
    lat: 38.0608,
    lon: -97.9298,
    title: 'Web Developer for Hutchinson, KS Small Businesses',
    description:
      'Websites, online booking and local search setup for Hutchinson, Kansas small businesses. A Wichita web developer working remotely. Free first call.',
    h1: 'Web developer for Hutchinson, Kansas businesses',
    lede: 'Hutchinson is the Reno County seat and home to the Kansas State Fair, so local businesses see big seasonal swings in visitors. A good website helps you catch them.',
    local: [
      'The Kansas State Fair each September brings a surge of visitors, and the Cosmosphere and Strataca draw tourists year-round.',
      'Local restaurants, shops and lodging can capture that traffic with clear hours, menus and directions.',
      'We work with Hutchinson clients remotely from Wichita, roughly an hour away.',
    ],
    searchers:
      'Visitors search for food, lodging and things to do, while locals search for trusted services. We tailor pages to whichever audience matters most to your business.',
    industries: ['coffee-shops-and-restaurants', 'retail-and-boutique-shops', 'contractors-and-trades'],
    faqs: [
      {
        question: 'Can a website help during State Fair week?',
        answer:
          'Yes. Event-week hours, specials and directions on your site and Google listing help visitors choose you, and we can set those up ahead of time.',
      },
      {
        question: 'Do you serve Hutchinson?',
        answer: 'Yes. We work with Hutchinson businesses by Zoom and email.',
      },
    ],
  },
  {
    slug: 'salina',
    name: 'Salina',
    county: 'Saline County',
    lat: 38.8403,
    lon: -97.6114,
    title: 'Web Developer for Salina, KS Small Businesses',
    description:
      'Websites and software for Salina, Kansas small businesses. A Wichita-based web developer working remotely, with local search setup and a free first call.',
    h1: 'Web developer for Salina, Kansas businesses',
    lede: 'Salina sits where I-70 meets I-135, so businesses here serve both a regional trade area and traffic passing through central Kansas.',
    local: [
      'The I-70 and I-135 crossroads makes Salina a hub for lodging, dining and services for a wide part of the state.',
      'Surrounding farm and ranch communities rely on Salina for supplies, equipment and professional services.',
      'We work with Salina clients remotely, with no travel needed on either end.',
    ],
    searchers:
      'Salina searches mix travelers looking for a stop and regional customers looking for a supplier. Clear service-area information helps you appear for both.',
    industries: ['farms-and-ranches', 'contractors-and-trades', 'auto-repair-shops'],
    faqs: [
      {
        question: 'Do you work with Salina businesses?',
        answer: 'Yes, by Zoom and email. Distance does not change how we work.',
      },
      {
        question: 'I serve customers across several counties. Can the site say so?',
        answer:
          'Yes. We can list the towns and counties you cover so regional customers know you reach them.',
      },
    ],
  },
  {
    slug: 'manhattan',
    name: 'Manhattan',
    county: 'Riley County',
    lat: 39.1836,
    lon: -96.5717,
    title: 'Web Developer for Manhattan, KS Small Businesses',
    description:
      'Websites and booking tools for Manhattan, Kansas small businesses, from a Wichita-based web developer working remotely. Free first call.',
    h1: 'Web developer for Manhattan, Kansas businesses',
    lede: 'Manhattan is a college town with a military neighbor: Kansas State University and nearby Fort Riley shape what local businesses need from their websites.',
    local: [
      'Kansas State University and Aggieville drive a rhythm of semesters, game days and move-in weeks that local businesses plan around.',
      'Fort Riley nearby brings families who are new to the area and searching for local providers.',
      'We work with Manhattan clients remotely from Wichita.',
    ],
    searchers:
      'Newcomers, students and parents search for places they have not been to before, so a site that shows hours, prices and how to book quickly does well here.',
    industries: ['coffee-shops-and-restaurants', 'salons-and-barbershops', 'retail-and-boutique-shops'],
    faqs: [
      {
        question: 'Can you build a site that handles game-day or semester changes?',
        answer:
          'Yes. We build simple ways to post special hours and announcements, so changes take a minute to update.',
      },
      {
        question: 'Do you serve Manhattan?',
        answer: 'Yes. We work with Manhattan businesses by Zoom and email.',
      },
    ],
  },
  {
    slug: 'topeka',
    name: 'Topeka',
    county: 'Shawnee County',
    lat: 39.0473,
    lon: -95.6752,
    title: 'Web Developer for Topeka, KS Small Businesses',
    description:
      'Websites, local search setup and custom software for Topeka, Kansas small businesses, from a Wichita web developer working remotely. Free first call.',
    h1: 'Web developer for Topeka, Kansas businesses',
    lede: 'Topeka is the state capital, with a mix of government workers, healthcare, and independent local businesses that serve them.',
    local: [
      'As the capital, Topeka has a steady daytime population of state employees, and nearby businesses compete for lunch, services and errands.',
      'Neighborhoods such as NOTO and downtown have independent shops and restaurants that benefit from strong local search presence.',
      'We work with Topeka businesses remotely from Wichita.',
    ],
    searchers:
      'Topeka searchers compare many options, so clear differences in service, price and hours matter. We help your site make that case in a few seconds.',
    industries: ['health-and-wellness-practices', 'coffee-shops-and-restaurants', 'nonprofits-and-community-groups'],
    faqs: [
      {
        question: 'Do you work with Topeka businesses?',
        answer: 'Yes, remotely by Zoom and email.',
      },
      {
        question: 'Do you work with nonprofits in Topeka?',
        answer:
          'Yes. Tell us your needs and budget on a first call and we will say honestly what is possible.',
      },
    ],
  },
  {
    slug: 'lawrence',
    name: 'Lawrence',
    county: 'Douglas County',
    lat: 38.9717,
    lon: -95.2353,
    title: 'Web Developer for Lawrence, KS Small Businesses',
    description:
      'Websites and booking tools for Lawrence, Kansas small businesses, from a Wichita-based web developer working remotely. Free first call.',
    h1: 'Web developer for Lawrence, Kansas businesses',
    lede: 'Lawrence is home to the University of Kansas and a lively downtown on Massachusetts Street, with local businesses that thrive on being distinctive.',
    local: [
      'The University of Kansas shapes a student-driven calendar, and downtown Massachusetts Street is full of independent shops, cafes and venues.',
      'Customers here often choose local and independent on purpose, so a site with a clear point of view helps.',
      'We work with Lawrence clients remotely from Wichita.',
    ],
    searchers:
      'Locals and students search for places by type and by vibe. Strong photos, honest descriptions and accurate hours help you stand out among many options.',
    industries: ['coffee-shops-and-restaurants', 'retail-and-boutique-shops', 'salons-and-barbershops'],
    faqs: [
      {
        question: 'Do you serve Lawrence businesses?',
        answer: 'Yes, remotely by Zoom and email.',
      },
      {
        question: 'Can the site reflect my shop\'s personality?',
        answer:
          'Yes. We build custom designs, not templates, so the site can look and sound like your business.',
      },
    ],
  },
  {
    slug: 'dodge-city',
    name: 'Dodge City',
    county: 'Ford County',
    lat: 37.7528,
    lon: -100.0171,
    title: 'Web Developer for Dodge City, KS Small Businesses',
    description:
      'Websites and local search setup for Dodge City, Kansas small businesses, from a Wichita web developer who works remotely across western Kansas. Free first call.',
    h1: 'Web developer for Dodge City, Kansas businesses',
    lede: 'Dodge City is a cattle town with a famous history, a working beef industry and plenty of visitors. Local businesses serve both.',
    local: [
      'Dodge City\'s Old West heritage, including Boot Hill, brings tourists, while the area\'s beef and agriculture economy supports year-round local trade.',
      'Western Kansas distances are long, so customers often decide online before driving.',
      'We work with Dodge City clients entirely remotely, which suits long distances well.',
    ],
    searchers:
      'Locals search for suppliers and services, while visitors search for food, lodging and things to see. A fast, clear site helps with either, even on slower rural connections.',
    industries: ['farms-and-ranches', 'coffee-shops-and-restaurants', 'contractors-and-trades'],
    faqs: [
      {
        question: 'Do you work with western Kansas businesses?',
        answer:
          'Yes. Our work is remote, so Dodge City is as easy to serve as Wichita. We build light pages that load well on slower connections.',
      },
      {
        question: 'Can you help agricultural businesses?',
        answer:
          'Yes. We build sites for farms, ranches and farm-related services, with seasonal hours, directions and inquiry forms.',
      },
    ],
  },
  {
    slug: 'garden-city',
    name: 'Garden City',
    county: 'Finney County',
    lat: 37.9717,
    lon: -100.8727,
    title: 'Web Developer for Garden City, KS Small Businesses',
    description:
      'Websites and local search setup for Garden City, Kansas small businesses, from a Wichita web developer working remotely across western Kansas. Free first call.',
    h1: 'Web developer for Garden City, Kansas businesses',
    lede: 'Garden City is the largest community in southwest Kansas, a regional hub for agriculture, food processing and the businesses that support them.',
    local: [
      'As a regional hub, Garden City draws customers from many surrounding towns, so listing your service area matters.',
      'The area\'s diverse community means many businesses benefit from clear, simple information and, where useful, content in more than one language.',
      'We work with Garden City clients remotely from Wichita.',
    ],
    searchers:
      'Customers from across the region search for services in Garden City, so a site that names the towns you serve and shows exactly how to reach you does the job.',
    industries: ['farms-and-ranches', 'contractors-and-trades', 'auto-repair-shops'],
    faqs: [
      {
        question: 'Do you serve southwest Kansas?',
        answer: 'Yes. We work remotely with businesses across Kansas, including Garden City and the surrounding region.',
      },
      {
        question: 'Can my site include Spanish?',
        answer:
          'We can discuss adding Spanish-language pages where it would help your customers. Ask on the first call and we will talk through the scope and cost.',
      },
    ],
  },
];
