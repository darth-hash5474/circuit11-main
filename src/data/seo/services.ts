import type { Service } from './types';

export const SERVICES: Service[] = [
  {
    slug: 'web-design',
    name: 'Website design',
    title: 'Website Design for Kansas Small Businesses',
    description:
      'Fast, custom websites for Kansas small businesses. Built to load quickly on a phone, set up to be found on Google, and yours to keep. Wichita-based, serving all of Kansas over Zoom.',
    h1: 'Website design for Kansas small businesses',
    lede: 'A custom website that loads fast on a phone, says plainly what you do, and sends customers to your phone or inbox. Built in Wichita, yours to keep.',
    sections: [
      {
        heading: 'What a good small business website does',
        body: [
          'Most people who visit a local business website are trying to do one thing: find your hours, your address, your prices, or a way to reach you. A good site makes each of those one tap away, on the phone most of them are holding.',
          'We build custom, multi-page websites with no page-builder bloat and no plugins to keep patched. That is why they load quickly, why they hold up on a slow rural connection, and why there is very little that can break.',
        ],
      },
      {
        heading: 'Set up so Google can understand it',
        body: [
          'Every page gets a clear title and description, your business name, address or service area and hours in a form search engines read, and a structure that makes sense to a person and a crawler alike. That is the groundwork for showing up when someone nearby searches for what you do. It is groundwork, not a promise of a ranking: no honest studio can promise that.',
        ],
      },
      {
        heading: 'You own it',
        body: [
          'When the site launches, it is yours: the design, the content and the files. There is no license fee to keep it online and no lock-in. We hand over documentation so another developer could pick it up if you ever want that.',
        ],
      },
      {
        heading: 'How a project goes',
        body: [
          'We start with a call over Zoom to learn how your business actually runs. You send what you have: photos, services, hours, a logo if you have one. We build, you review, we adjust, and then launch. A straightforward site can be live in about a week once the content is in hand. Larger ones take longer, and we will tell you honestly how long before you commit.',
        ],
      },
    ],
    includes: [
      'Custom multi-page design, not a template with your logo on it',
      'Quick loading on phones and slow connections',
      'Set up to be found on Google: titles, descriptions, local business details',
      'Contact form that reaches your inbox',
      'Hosting setup and handoff documentation',
      'Full ownership at launch',
    ],
    faqs: [
      {
        question: 'How long does it take to build a small business website?',
        answer:
          'A straightforward site can launch in about a week once you have sent your content. The usual delay is content, not code: photos, hours, services and a few paragraphs about you. We tell you the realistic timeline on the first call.',
      },
      {
        question: 'How much does a website cost?',
        answer:
          'It depends on how many pages you need and whether you need things like logins or online payments. We give a clear quote after a short conversation, with nothing hidden. The first call is free.',
      },
      {
        question: 'Will I own my website?',
        answer:
          'Yes. At launch the design, content and files are yours, and there is no license fee to keep the site online. You can move it or hand it to another developer at any time.',
      },
      {
        question: 'Can I update the site myself?',
        answer:
          'We hand over documentation for simple changes. If you would rather not touch it, our optional care plan covers small updates each month, such as changing hours, swapping photos and editing text.',
      },
      {
        question: 'Do you work with businesses outside Wichita?',
        answer:
          'Yes. We work with businesses across Kansas over Zoom and email, so you never have to travel for a meeting.',
      },
    ],
    related: {
      industries: ['salons-and-barbershops', 'contractors-and-trades', 'coffee-shops-and-restaurants'],
      guides: ['how-much-does-a-small-business-website-cost-in-kansas', 'small-business-website-checklist'],
    },
  },
  {
    slug: 'web-apps',
    name: 'Custom web apps',
    title: 'Custom Web Applications & Business Software in Kansas',
    description:
      'Custom web applications for Kansas businesses: customer logins, online payments, booking and staff dashboards, built once and owned by you. Wichita-based development, remote across Kansas.',
    h1: 'Custom web applications and business software for Kansas businesses',
    lede: 'When a brochure site is not enough: customer logins, online payments, appointment booking or a private staff dashboard, built around how your business works.',
    sections: [
      {
        heading: 'When you need an application, not a website',
        body: [
          'A website tells people about your business. A web application lets them do something: create an account, book a time, pay a deposit, upload a file or check the status of an order. It also lets your staff manage all of that from a private dashboard instead of a spreadsheet and a notebook.',
          'If you are answering the same scheduling calls all day, retyping orders into another system, or copying information between tools, that is usually the sign.',
        ],
      },
      {
        heading: 'Built around your process',
        body: [
          'Off-the-shelf software makes you adapt your business to it. We build the other way around: we learn how you take an order, schedule a job or follow up with a customer, and build only what you need. That keeps it simple to use and cheaper than a sprawling system you pay for every month.',
        ],
      },
      {
        heading: 'Security is part of the build',
        body: [
          'Applications that hold customer accounts need real security. We build secure authentication into every project, keep sensitive keys out of the code, and review the finished work. Every custom application includes two free code reviews after deployment.',
        ],
      },
      {
        heading: 'Yours to keep',
        body: [
          'Custom builds are owned by you, with no license fees. We document what we build so it can be maintained by us or by anyone else you choose.',
        ],
      },
    ],
    includes: [
      'Custom web application designed around your workflow',
      'Secure customer and staff logins',
      'Online payments and booking where your business needs them',
      'A private dashboard so you can manage content without code',
      'Two free code reviews after deployment',
      'Full ownership, no license fees',
    ],
    faqs: [
      {
        question: 'Do I need a web application or just a website?',
        answer:
          'If customers only need to read about you and contact you, a website is enough. If they need to log in, book, pay or track something, or if your staff needs a private tool, you need an application. We will tell you plainly which one fits, even if that means the cheaper option.',
      },
      {
        question: 'Is a custom application more expensive than a subscription tool?',
        answer:
          'The upfront cost is higher, but there is no monthly license for the software itself and it does exactly what you need. For many small businesses it pays for itself compared with years of per-seat subscriptions. We will help you compare.',
      },
      {
        question: 'How do you keep customer data safe?',
        answer:
          'We use secure authentication, keep credentials out of the code, and review each application after launch. Payments run through a payment processor, so card numbers never sit on your own server.',
      },
      {
        question: 'Can you build on top of something I already use?',
        answer:
          'Often, yes. Tell us what you use today on the first call and we will say honestly whether it makes sense to connect to it or replace it.',
      },
    ],
    related: {
      industries: ['salons-and-barbershops', 'auto-repair-shops', 'health-and-wellness-practices'],
      guides: ['how-much-does-a-small-business-website-cost-in-kansas'],
    },
  },
  {
    slug: 'local-seo',
    name: 'Local SEO',
    title: 'Local SEO for Kansas Small Businesses',
    description:
      'Local search setup for Kansas small businesses: site structure, fast pages, Google Business Profile guidance and the signals that help nearby customers find you. No ranking promises, just solid groundwork.',
    h1: 'Local SEO for Kansas small businesses',
    lede: 'Help the people who are searching for what you do, in your town, find your business instead of a competitor. Honest groundwork, no ranking guarantees.',
    sections: [
      {
        heading: 'What local SEO actually is',
        body: [
          'When someone searches for a plumber, a salon or a coffee shop near them, Google decides which businesses to show based on relevance, distance and how well known and trusted the business appears. You cannot control distance, but you can control a great deal of the rest.',
          'Local SEO is the set of things that make your business clearly relevant, easy for Google to understand and easy for customers to trust.',
        ],
      },
      {
        heading: 'What we set up on your website',
        body: [
          'Clear page titles and descriptions written for the searches your customers make. Your business name, service area, hours and contact details marked up so search engines read them correctly. Pages that load quickly and work on phones, since both matter for ranking and for customers. A page for each main service, and where it makes sense, for each town you serve.',
        ],
      },
      {
        heading: 'What happens off your website',
        body: [
          'Much of local search runs through your Google Business Profile, your reviews and how consistently your name, address and phone number appear around the web. We walk you through setting up and keeping your profile accurate, and explain how to ask happy customers for reviews. If you work from home, a service-area setup lets you hide your street address from the public.',
        ],
      },
      {
        heading: 'What we do not promise',
        body: [
          'Nobody can honestly guarantee a first-page ranking. Results usually take weeks to months and depend on competition in your town. What we can promise is that the foundations are right, so every month you are in business works in your favor.',
        ],
      },
    ],
    includes: [
      'Titles, descriptions and headings written for local searches',
      'Business details in a form search engines read',
      'Fast, mobile-friendly pages',
      'Service and town pages where they help',
      'Google Business Profile guidance',
      'A plain-English report on what we set up',
    ],
    faqs: [
      {
        question: 'How long does local SEO take to work?',
        answer:
          'Usually weeks to a few months to see movement, and longer in competitive towns. New businesses and new websites take the longest because Google has no history with them yet.',
      },
      {
        question: 'Do you guarantee a number one ranking?',
        answer:
          'No, and be wary of anyone who does. Rankings depend on competition, reviews and many factors outside any studio\'s control. We guarantee that your site is built correctly for search.',
      },
      {
        question: 'Do I need a Google Business Profile?',
        answer:
          'For a local business, yes. It is often what appears first for "near me" searches. It is free, and we explain how to set it up and keep it current.',
      },
      {
        question: 'Can I do local SEO if I work from home?',
        answer:
          'Yes. Google lets service-area businesses hide their street address and show the area they serve instead. We explain how that works in our Google Business Profile guide.',
      },
    ],
    related: {
      industries: ['contractors-and-trades', 'farms-and-ranches', 'retail-and-boutique-shops'],
      guides: ['google-business-profile-setup-for-small-business', 'small-business-website-checklist'],
    },
  },
  {
    slug: 'website-care',
    name: 'Website care plans',
    title: 'Website Care & Maintenance Plans for Small Businesses',
    description:
      'Optional care plans for your website: hosting, uptime monitoring, small monthly updates and priority support. Kansas-based, cancel any time. Available for any DevForge ICT project.',
    h1: 'Website care and maintenance plans',
    lede: 'Keep your site running, current and fast without thinking about it. Hosting, monitoring, small updates and a person to call.',
    sections: [
      {
        heading: 'Why a website needs ongoing care',
        body: [
          'A website is never really finished. Hours change, you add a service, a photo goes stale, and sometimes something simply stops working. A care plan means someone is watching and you have one place to ask.',
        ],
      },
      {
        heading: 'What is included',
        body: [
          'Hosting and uptime monitoring, so we know if the site goes down before your customers do. Up to two small updates a month, such as text, photos or hours. Priority support by email or Zoom. Sites with logins or payments also get monitoring on those parts.',
        ],
      },
      {
        heading: 'Monthly or quarterly',
        body: [
          'The monthly plan covers the essentials. The quarterly plan adds a seasonal refresh: new copy and photos, plus a speed and security check. Either way you can cancel any time.',
        ],
      },
    ],
    includes: [
      'Hosting and uptime monitoring',
      'Up to two small updates a month',
      'Priority support by email or Zoom',
      'Login and payment monitoring on web applications',
      'Quarterly plan: seasonal refresh and a speed and security check',
      'Cancel any time',
    ],
    faqs: [
      {
        question: 'Do I have to buy a care plan?',
        answer:
          'No. It is optional. Your site is yours at launch and you can host and maintain it yourself or with anyone you choose.',
      },
      {
        question: 'What counts as a small update?',
        answer:
          'Changing text, hours or prices, swapping a photo, or adding a short section. Bigger changes, like a new page or feature, are quoted separately.',
      },
      {
        question: 'Can I add a care plan to a site you did not build?',
        answer:
          'The plan is offered for projects we build. If you already have a site and want help with it, get in touch and we will tell you what we can do.',
      },
    ],
    related: { industries: ['churches-and-nonprofits', 'retail-and-boutique-shops'], guides: ['small-business-website-checklist'] },
  },
];
