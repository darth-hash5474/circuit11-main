import type { Industry } from './types';

export const INDUSTRIES: Industry[] = [
  {
    slug: 'farms-and-ranches',
    name: 'Farms & ranches',
    singular: 'farm or ranch',
    title: 'Websites for Kansas Farms, Ranches & Farm Stands',
    description:
      'Simple, fast websites for Kansas farms, ranches, farm stands and agritourism: seasonal hours, directions to rural addresses, product listings and inquiry forms. Built by a Kansas small business.',
    h1: 'Websites for Kansas farms, ranches and farm stands',
    lede: 'Whether you sell beef, sweet corn or pumpkins, or run custom work for neighbors, a clear website means customers find you, know when you are open and can get to a farm road that GPS does not understand.',
    needs: [
      {
        heading: 'Seasonal hours people can trust',
        body: 'A farm stand open Saturdays in June and daily in October loses customers when the hours are out of date. Your site should show the current season at the top, with a plain note when you are closed, and the same hours on your Google listing.',
      },
      {
        heading: 'Directions that work on a rural road',
        body: 'Rural addresses often confuse navigation apps. A short "how to find us" section with the nearest town, the turns that matter and a map pin saves phone calls and wrong turns, especially for events like a pumpkin patch or a u-pick weekend.',
      },
      {
        heading: 'A way to ask, order or reserve',
        body: 'Beef shares, hay, seed, custom hauling or a school-group visit all start with a question. A short inquiry form that reaches your phone or inbox is easier to use than a Facebook message that gets buried.',
      },
    ],
    onSite: [
      'Current-season hours and a "closed today" notice',
      'What you sell, with prices or ranges where you can',
      'Directions from the nearest town, plus a map pin',
      'An inquiry or reservation form that reaches you directly',
      'Photos of the actual farm, not stock images',
      'Events and dates for u-pick, tours and seasonal weekends',
      'Wholesale and custom-work details for other businesses',
    ],
    mistakes: [
      'Relying on a Facebook page that people cannot find without an account',
      'Posting a price list as a PDF or an image that search engines cannot read',
      'Heavy pages that crawl on rural connections',
      'Hours on the website that disagree with the Google listing',
    ],
    faqs: [
      {
        question: 'Does a small farm really need a website?',
        answer:
          'If customers ever search for you, or you want them to, yes. A one-page site with hours, products and directions does the job and shows up when someone searches for your product near their town.',
      },
      {
        question: 'Can I take orders or deposits online?',
        answer:
          'Yes. We can add a simple order form, or online payment for things like beef shares, subscriptions or event tickets, without a monthly store subscription.',
      },
      {
        question: 'I am far from Wichita. Does that matter?',
        answer:
          'No. We work with businesses across Kansas over Zoom and email, so there is no travel and no need for an in-person meeting.',
      },
    ],
    services: ['web-design', 'local-seo', 'website-care'],
    guides: ['google-business-profile-setup-for-small-business', 'do-i-need-a-website-if-i-have-a-facebook-page'],
  },
  {
    slug: 'salons-and-barbershops',
    name: 'Salons & barbershops',
    singular: 'salon or barbershop',
    title: 'Websites for Kansas Salons & Barbershops',
    description:
      'Websites and online booking for Kansas salons and barbershops: service menus with prices, stylist profiles, photo galleries and a booking flow that fills your chairs. Wichita-based, serving all of Kansas.',
    h1: 'Websites and online booking for Kansas salons and barbershops',
    lede: 'Your chairs are your business. A good salon website shows your work, answers "how much?" before the phone rings and makes booking a thirty-second job on a phone.',
    needs: [
      {
        heading: 'Show the work',
        body: 'People choose a stylist or barber by looking at results. A gallery of real cuts, colors and styles, tagged by service, does more than any paragraph of copy. Each stylist should have a short profile and a link to book with them directly.',
      },
      {
        heading: 'A menu with real prices',
        body: 'The most common question a salon answers by phone is "how much is a ...?". Putting your services and starting prices on the page, as text and not an image, saves those calls and helps you show up when people search for a specific service.',
      },
      {
        heading: 'Booking that does not feel like work',
        body: 'Most missed bookings happen because the process is slow. A prominent "Book now" button that works on a phone, confirms by text or email and sends reminders reduces no-shows. For salons that need more, a custom booking application can connect clients, stylists and schedules in one place.',
      },
    ],
    onSite: [
      'A prominent Book now button on every page',
      'Service menu with starting prices, as text',
      'Stylist or barber profiles with their specialties',
      'A gallery of real work',
      'Cancellation and late policy in plain words',
      'Gift card or product links if you sell them',
      'Hours, parking and how to find you',
    ],
    mistakes: [
      'Hiding booking behind a link in an Instagram bio',
      'Posting the service menu as a photo',
      'Letting the site and the Google listing show different hours',
      'No mention of cancellation policy until a client is upset',
    ],
    faqs: [
      {
        question: 'Can you add online booking to my salon website?',
        answer:
          'Yes. We can connect the site to a booking tool you already use, or build a custom booking flow with client accounts and a private dashboard for your staff.',
      },
      {
        question: 'Should I keep using Instagram?',
        answer:
          'Yes. Social media brings people in and your website converts them: it holds your menu, prices and booking so they are never buried in a feed. The two work together.',
      },
      {
        question: 'Will my site show up when someone searches for a haircut near them?',
        answer:
          'We set the site up so search engines understand your services and location. Your Google Business Profile and reviews matter a great deal too, and we show you how to keep them strong.',
      },
    ],
    services: ['web-design', 'web-apps', 'local-seo'],
    guides: ['small-business-website-checklist', 'google-business-profile-setup-for-small-business'],
  },
  {
    slug: 'coffee-shops-and-restaurants',
    name: 'Coffee shops & restaurants',
    singular: 'coffee shop or restaurant',
    title: 'Websites for Kansas Coffee Shops & Restaurants',
    description:
      'Fast websites for Kansas coffee shops and restaurants: a readable menu, accurate hours, online ordering links, catering inquiries and directions. Wichita-based, serving all of Kansas.',
    h1: 'Websites for Kansas coffee shops and restaurants',
    lede: 'Hungry people are impatient. Your site has to show the menu, say whether you are open right now and get them through the door, all inside a few seconds on a phone.',
    needs: [
      {
        heading: 'A menu people can actually read',
        body: 'A PDF menu is slow, hard to read on a phone and invisible to search. A menu written as text loads instantly, can be updated in minutes and helps you appear when someone searches for a specific dish or drink.',
      },
      {
        heading: 'Hours that are always right',
        body: 'Holiday hours, early closes and seasonal changes are the number one reason people give up on a local restaurant. Keep one source of truth and make sure the website and your Google listing match.',
      },
      {
        heading: 'Easy ways to order, reserve or cater',
        body: 'Link straight to your online ordering and reservation tools, and give catering its own short inquiry form. A catering request is often worth far more than a single order and tends to be lost in a general contact form.',
      },
    ],
    onSite: [
      'Menu as text, with dietary notes',
      'Hours, including holidays and special closures',
      'Online ordering and reservation links',
      'A catering and large-order inquiry form',
      'Address, parking and a map',
      'Photos of the food and the room',
      'Events, live music or specials with dates',
    ],
    mistakes: [
      'A PDF menu that is hard to read and impossible to search',
      'Out-of-date holiday hours',
      'Auto-playing video or music that slows the page',
      'No obvious way to ask about catering',
    ],
    faqs: [
      {
        question: 'Can my website connect to the ordering system I already use?',
        answer:
          'Usually, yes. We can link to or embed most popular ordering and reservation tools, so you keep what works and the site gets out of the way.',
      },
      {
        question: 'How fast can a restaurant site be live?',
        answer:
          'A straightforward one-to-three page site can go live in about a week once we have your menu, photos and hours.',
      },
      {
        question: 'Do I need a website if I am busy already?',
        answer:
          'A website works while you are closed. It answers hours and menu questions, brings in catering inquiries and helps people who have never heard of you find you.',
      },
    ],
    services: ['web-design', 'local-seo', 'website-care'],
    guides: ['small-business-website-checklist', 'google-business-profile-setup-for-small-business'],
  },
  {
    slug: 'contractors-and-trades',
    name: 'Contractors & trades',
    singular: 'contractor or trades business',
    title: 'Websites for Kansas Contractors, Plumbers & HVAC Companies',
    description:
      'Websites for Kansas contractors and trades: service-area pages, estimate request forms, project photos and click-to-call. Built to be found when homeowners search for help nearby.',
    h1: 'Websites for Kansas contractors, plumbers, electricians and HVAC companies',
    lede: 'People looking for a tradesperson are usually in a hurry and comparing three businesses at once. The site that answers fastest, and looks like a real local company, gets the call.',
    needs: [
      {
        heading: 'Be findable for the work you want',
        body: 'Homeowners search by service and town, for example "roof repair" or "water heater" near them. A page for each main service, plus the towns you cover, tells search engines exactly what you do and where.',
      },
      {
        heading: 'Make the first call easy',
        body: 'A large tap-to-call number, a short estimate request form and a note on how quickly you respond turn a visitor into a lead. Emergency services should say so clearly and early.',
      },
      {
        heading: 'Proof you are the real thing',
        body: 'Real photos of your own completed jobs, your license and insurance details, and honest customer reviews beat stock photos every time. They are what a nervous homeowner is looking for before they pick up the phone.',
      },
    ],
    onSite: [
      'Tap-to-call number on every page',
      'A short estimate request form',
      'One page per main service',
      'The towns and counties you serve',
      'Photos of your own projects',
      'License, insurance and warranty details',
      'Customer reviews, linked to the original source',
    ],
    mistakes: [
      'Stock photos of crews that are not yours',
      'No list of the towns you serve',
      'A contact form that nobody checks',
      'A slow site that homeowners abandon before it loads',
    ],
    faqs: [
      {
        question: 'Will a website bring me more jobs?',
        answer:
          'A website cannot guarantee jobs, but it makes sure that when someone searches for what you do, there is a trustworthy place to land. For many trades, it is the difference between getting the call and being skipped.',
      },
      {
        question: 'Can I list every town I serve?',
        answer:
          'Yes, and we recommend it. Where it makes sense we build a page for your main service areas, with real information rather than copied text.',
      },
      {
        question: 'I work from my truck. Is that a problem?',
        answer:
          'Not at all. A site built for phones, with a form that texts or emails you, suits a mobile business well. We handle everything over Zoom and email.',
      },
    ],
    services: ['web-design', 'local-seo', 'website-care'],
    guides: ['google-business-profile-setup-for-small-business', 'small-business-website-checklist'],
  },
  {
    slug: 'auto-repair-shops',
    name: 'Auto repair shops',
    singular: 'auto repair shop',
    title: 'Websites for Kansas Auto Repair & Body Shops',
    description:
      'Websites for Kansas auto repair and body shops: services, makes you work on, appointment requests, warranty details and reviews. Fast pages that win searches from drivers nearby.',
    h1: 'Websites for Kansas auto repair and body shops',
    lede: 'Drivers search when something is already wrong. Your site should show you work on their make, explain what you offer and let them request an appointment without a phone tag.',
    needs: [
      {
        heading: 'Say what you work on',
        body: 'Customers search for a repair on their specific car, so list the makes and types you service, from domestic trucks to imports, along with the services you offer: brakes, diagnostics, alignment, tires and so on.',
      },
      {
        heading: 'Appointment requests that work',
        body: 'A short form asking for the vehicle, the problem and a preferred day reaches you with everything you need to answer. For shops with bigger needs, a custom scheduling tool can also track service history and send reminders.',
      },
      {
        heading: 'Trust before the first visit',
        body: 'Warranty terms, certifications, years in business and honest reviews help a driver choose you over the chain down the road. Photos of your actual shop and team help even more.',
      },
    ],
    onSite: [
      'Services and makes you work on',
      'An appointment request form with vehicle details',
      'Warranty and certification information',
      'Hours, location and parking',
      'Reviews from real customers',
      'Fleet and commercial service details if you offer them',
      'Tow or after-hours drop-off instructions',
    ],
    mistakes: [
      'A phone number as the only way to reach you',
      'Listing services as one vague line like "all auto repair"',
      'No mention of warranty',
      'Photos that are obviously stock',
    ],
    faqs: [
      {
        question: 'Can customers book a service online?',
        answer:
          'Yes. We can add a simple request form or build a fuller scheduling and reminder system, depending on how your shop runs.',
      },
      {
        question: 'How do I show up for searches like "brake repair near me"?',
        answer:
          'A page for each main service, an accurate Google Business Profile and genuine reviews are what move the needle. We build the first and guide you on the other two.',
      },
      {
        question: 'Do you work with shops outside Wichita?',
        answer:
          'Yes. We work with Kansas businesses over Zoom and email, wherever you are.',
      },
    ],
    services: ['web-design', 'web-apps', 'local-seo'],
    guides: ['google-business-profile-setup-for-small-business', 'how-much-does-a-small-business-website-cost-in-kansas'],
  },
  {
    slug: 'retail-and-boutique-shops',
    name: 'Retail & boutique shops',
    singular: 'retail or boutique shop',
    title: 'Websites for Kansas Retail & Boutique Shops',
    description:
      'Websites for Kansas retail and boutique shops: hours, featured products, events, local pickup and simple online payment without a heavy store subscription. Wichita-based, serving all of Kansas.',
    h1: 'Websites for Kansas retail and boutique shops',
    lede: 'Your shop is a reason to come into town. A website should make people feel that, show what is new and help them plan a visit, with online sales only if you actually want them.',
    needs: [
      {
        heading: 'Make people want to visit',
        body: 'Feature what is new, what is seasonal and what you are known for, with real photos. Events, trunk shows and workshops give people a reason to come now rather than someday.',
      },
      {
        heading: 'Sell online without the overhead',
        body: 'Not every shop needs a full online store. A few featured items with a secure payment link and local pickup or shipping can be enough, with none of the monthly cost and upkeep of a large e-commerce platform.',
      },
      {
        heading: 'Show up for local searches',
        body: 'People search for gifts, boutiques and specific items near them. Clear product and category pages, plus a complete Google Business Profile with your hours and photos, bring those searchers to you.',
      },
    ],
    onSite: [
      'Hours, address, parking and a map',
      'Featured and seasonal products with photos',
      'Events, classes and trunk shows with dates',
      'Secure payment links or a small store if you sell online',
      'Local pickup and shipping details',
      'Gift cards',
      'An email signup for new arrivals',
    ],
    mistakes: [
      'Building a huge online store that nobody maintains',
      'Product photos that do not match what is in the shop',
      'Forgetting to show hours changes for holidays',
      'No reason on the site to visit in person',
    ],
    faqs: [
      {
        question: 'Do I need a full online store?',
        answer:
          'Not necessarily. Many small shops do better with a handful of featured products and simple payment links. If you do want a full catalog, we can tell you honestly what it takes.',
      },
      {
        question: 'Can I update products myself?',
        answer:
          'We hand over documentation for simple edits, and our optional care plan covers small monthly updates for you.',
      },
      {
        question: 'Will it work for my town as well as for visitors?',
        answer:
          'Yes. We write for both locals who know you and visitors who are searching for what is nearby.',
      },
    ],
    services: ['web-design', 'local-seo', 'website-care'],
    guides: ['small-business-website-checklist', 'do-i-need-a-website-if-i-have-a-facebook-page'],
  },
  {
    slug: 'health-and-wellness-practices',
    name: 'Health & wellness practices',
    singular: 'health or wellness practice',
    title: 'Websites for Kansas Chiropractors, Massage & Wellness Practices',
    description:
      'Websites for Kansas chiropractors, massage therapists and wellness practices: clear services, calm design, new-patient information and appointment requests that respect privacy.',
    h1: 'Websites for Kansas health and wellness practices',
    lede: 'People look for a practitioner carefully and often while in pain or stress. A calm, clear site that explains what you do and how to start makes that first step easier.',
    needs: [
      {
        heading: 'Explain what to expect',
        body: 'First-time visitors want to know what happens at the first appointment, how long it takes and what it costs. Plain answers reduce hesitation and cancellations.',
      },
      {
        heading: 'Make booking simple',
        body: 'A clear way to request or book an appointment, with your hours and cancellation policy, matters more than a long list of credentials. If you already use a booking tool, we connect to it.',
      },
      {
        heading: 'Be careful with private details',
        body: 'Contact forms are not the place for medical details. We keep forms minimal, ask only for what is needed to schedule, and recommend that anything sensitive be handled through a secure system designed for it, not an email form.',
      },
    ],
    onSite: [
      'What you treat and how you work, in plain language',
      'What to expect at a first visit',
      'Practitioner bios and credentials',
      'Booking or an appointment request form',
      'Insurance and payment information',
      'Hours, location and accessibility notes',
      'Reviews, used with the person\'s permission',
    ],
    mistakes: [
      'Collecting health details through an ordinary contact form',
      'Jargon-heavy pages that new patients do not understand',
      'No pricing or insurance information',
      'Making health claims you cannot support',
    ],
    faqs: [
      {
        question: 'Is the website HIPAA compliant?',
        answer:
          'A marketing website should not collect or store patient health information at all. We keep forms to scheduling basics and point sensitive details to a system built for them. If you have legal questions, check with your own compliance advisor.',
      },
      {
        question: 'Can patients book online?',
        answer:
          'Yes. We can link to the scheduling tool you already use or build a booking flow that fits your practice.',
      },
      {
        question: 'Can you help new patients find me?',
        answer:
          'We set up the site for local search and show you how to keep your Google Business Profile complete, which is where most new patients start.',
      },
    ],
    services: ['web-design', 'web-apps', 'local-seo'],
    guides: ['google-business-profile-setup-for-small-business', 'small-business-website-checklist'],
  },
  {
    slug: 'churches-and-nonprofits',
    name: 'Churches & nonprofits',
    singular: 'church or nonprofit',
    title: 'Websites for Kansas Churches & Nonprofits',
    description:
      'Websites for Kansas churches and nonprofits: service times, directions, event calendars, online giving links and volunteer signup. Clear, accessible and easy for volunteers to keep current.',
    h1: 'Websites for Kansas churches and nonprofits',
    lede: 'First-time visitors and new volunteers decide in a minute whether they will walk in. A welcoming, current site tells them when, where and what to expect.',
    needs: [
      {
        heading: 'Answer the first-visit questions',
        body: 'When are services or meetings, where do I park, what should I wear, is there childcare? Putting those answers up front helps a nervous newcomer take the step.',
      },
      {
        heading: 'Keep events current without a full-time webmaster',
        body: 'A site only helps if it is up to date. We build simple structures for events and announcements so a volunteer can keep them current, and our care plan can handle the rest.',
      },
      {
        heading: 'Make giving and volunteering easy',
        body: 'A clear donate button that links to a secure payment page and a short volunteer signup form turn goodwill into support, without anyone handling card numbers directly.',
      },
    ],
    onSite: [
      'Service or meeting times, address and parking',
      'What a first visit is like',
      'Events and announcements with dates',
      'A secure giving or donation link',
      'Volunteer and contact forms',
      'Leadership or staff with photos',
      'Accessibility information',
    ],
    mistakes: [
      'Out-of-date events that make the place look closed',
      'Hiding the service times several clicks deep',
      'Heavy pages that frustrate older visitors on slow connections',
      'No clear way to give or to ask a question',
    ],
    faqs: [
      {
        question: 'Can volunteers keep the site updated?',
        answer:
          'We design for it, with simple structures and handoff documents. If nobody has the time, a care plan covers small monthly updates.',
      },
      {
        question: 'Can you add online giving?',
        answer:
          'Yes. We link to a secure payment provider so donations are handled safely and card numbers never touch your site.',
      },
      {
        question: 'Do you offer anything for nonprofits?',
        answer:
          'We are happy to talk about scope and budget on a first call. Tell us what you can afford and we will say honestly what is possible.',
      },
    ],
    services: ['web-design', 'website-care'],
    guides: ['small-business-website-checklist', 'do-i-need-a-website-if-i-have-a-facebook-page'],
  },
];
