// Rendered on the FAQ page and emitted as FAQPage JSON-LD from the same list,
// so the visible answers and the structured data can't drift apart.
import { PLANS, usd } from './services';

export type Faq = { question: string; answer: string };

const [basic, standard, plus] = PLANS;

export const FAQS: Faq[] = [
  {
    question: 'What is Circuit11?',
    answer:
      'Circuit11 is a small web and software business based in Wichita, Kansas. I build websites for small businesses, keep them running for a flat monthly price, and build small custom tools when a business needs software shaped to one job.',
  },
  {
    question: 'What does a website care plan include?',
    answer: `Every plan covers uptime monitoring, off-server backups, security and software updates, domain and SSL renewal watching, and a plain-English monthly report. ${basic!.name} is ${usd(basic!.monthly)} a month and adds one small content change. ${standard!.name} is ${usd(standard!.monthly)} a month with four content changes and a monthly speed and forms check. ${plus!.name} is ${usd(plus!.monthly)} a month and adds up to four hours of development time.`,
  },
  {
    question: 'Do I have to move my website to you?',
    answer:
      'No. I can take care of a site where it already lives, as long as I can get access. You keep ownership of your site, content, domain and hosting account, and I work inside them.',
  },
  {
    question: 'How much does a new website or custom tool cost?',
    answer:
      'Projects are quoted after a short conversation, so the price matches the work. A typical small-business website starts around $1,000. Custom tools are quoted per project.',
  },
  {
    question: 'What is the free site check?',
    answer:
      'Send me your website address. I look at speed, how it displays on a phone, basic security and broken links, then email you a short list of what I found. There is no obligation to buy anything.',
  },
  {
    question: 'Do you only work in Wichita?',
    answer:
      'I am based in Wichita and work with businesses anywhere in Kansas. Everything is done remotely by email, phone or video call, whichever you prefer.',
  },
  {
    question: 'Is there a contract? How do I cancel?',
    answer:
      'Care plans are month to month. You can cancel at any time, and the plan ends at the close of the month you have paid for. Projects are agreed in writing first, with the price and what is included.',
  },
  {
    question: 'What happens if my site goes down?',
    answer:
      'Monitoring alerts me when the site stops responding, and I look into it. Reply times follow your plan. Some outages are caused by the hosting company, and I cannot control those, but I will find the cause and tell you what is happening.',
  },
  {
    question: 'How do I pay?',
    answer:
      'Once we agree on a plan or a project, I bill you by card through Stripe. Circuit11 never sees or stores your card number. Hosting and domain fees are paid straight to those providers.',
  },
];
