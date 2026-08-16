/**
 * OPTIONAL sample data. This is NOT loaded during setup — a fresh install
 * starts completely empty so the first client you add is a real one.
 *
 * Run it only if you want to explore the app with a populated business:
 *
 *   npm run demo:load     load ~18 months of a fictional business
 *   npm run demo:clear    wipe everything back to an empty database
 *
 * WARNING: demo:load deletes any existing data first.
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Deterministic PRNG so re-seeding produces the same demo business.
let seed = 20260810;
function rnd() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const pick = <T,>(items: readonly T[]): T => items[Math.floor(rnd() * items.length)];
const between = (min: number, max: number) => min + rnd() * (max - min);
const intBetween = (min: number, max: number) => Math.floor(between(min, max + 1));
const chance = (p: number) => rnd() < p;

const DAY = 86_400_000;
const today = new Date();
today.setHours(9, 0, 0, 0);
const daysAgo = (n: number) => new Date(today.getTime() - n * DAY);
const daysAhead = (n: number) => new Date(today.getTime() + n * DAY);

async function main() {
  console.log("Loading sample data — this deletes any existing records…");
  // Order matters: children before parents.
  await prisma.notification.deleteMany();
  await prisma.changeRequest.deleteMany();
  await prisma.projectRequirement.deleteMany();
  await prisma.document.deleteMany();
  await prisma.communication.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.recurringService.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.quoteItem.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.timeEntry.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.client.deleteMany();
  await prisma.service.deleteMany();
  await prisma.settings.deleteMany();
  await prisma.user.deleteMany();

  const user = await prisma.user.create({
    data: {
      email: "owner@devbiz.local",
      name: "Nikola A.",
      role: "owner",
      settings: {
        create: {
          ownerName: "Nikola A.",
          businessName: "Northline Software",
          email: "hello@northlinesoftware.ca",
          phone: "(416) 555-0142",
          website: "https://northlinesoftware.ca",
          address: "218 Bathurst St, Suite 4\nToronto, ON  M5V 2R9\nCanada",
          businessNumber: "GST/HST 81234 5678 RT0001",
          currency: "CAD",
          locale: "en-CA",
          defaultHourlyRate: 95,
          taxEnabled: true,
          taxName: "HST",
          taxRate: 13,
          invoicePrefix: "INV-",
          invoiceNextNumber: 1,
          invoiceDueDays: 14,
          invoiceNotes: "Thanks for the work — always a pleasure.",
          paymentInstructions:
            "Interac e-Transfer to hello@northlinesoftware.ca (no security question required), or EFT on request. Net 14.",
          quotePrefix: "QT-",
          quoteValidDays: 30,
          quoteTerms:
            "Valid for 30 days. 40% deposit due on acceptance, balance on delivery. Scope changes are quoted separately as change requests.",
          theme: "dark",
        },
      },
    },
  });
  const userId = user.id;
  console.log("Created user + settings");

  // ---------------------------------------------------------------- services
  const serviceSpecs = [
    ["Web application development", "Hourly", 110, "Full-stack product work: Next.js, TypeScript, Postgres."],
    ["Website development", "Hourly", 95, "Marketing sites, CMS integration, performance work."],
    ["Mobile application development", "Hourly", 120, "React Native builds and App Store / Play releases."],
    ["Website maintenance", "Monthly", 450, "Updates, dependency patching, uptime monitoring, small fixes."],
    ["Custom software", "Fixed", 12000, "Internal tools and integrations quoted per project."],
    ["Technical consulting", "Hourly", 150, "Architecture reviews, audits, and estimate support."],
    ["Hosting & infrastructure", "Monthly", 120, "Managed hosting, backups, SSL, deploy pipelines."],
  ] as const;

  const services: Awaited<ReturnType<typeof prisma.service.create>>[] = [];
  for (const [name, pricingType, defaultRate, description] of serviceSpecs) {
    services.push(
      await prisma.service.create({
        data: { userId, name, pricingType, defaultRate, description },
      }),
    );
  }
  const svc = (name: string) => services.find((s) => s.name.startsWith(name))!;
  console.log(`Created ${services.length} services`);

  // ----------------------------------------------------------------- clients
  const clientSpecs = [
    {
      name: "Maya Chen",
      company: "Harbour & Pine",
      email: "maya@harbourandpine.ca",
      phone: "(416) 555-0188",
      website: "https://harbourandpine.ca",
      address: "88 Ossington Ave\nToronto, ON  M6J 2Y7",
      status: "Active",
      tags: "retainer, ecommerce, referral",
      createdDaysAgo: 520,
      preferredContact: "Email",
      notes:
        "Boutique furniture retailer. Very responsive, pays quickly. Prefers Friday check-ins.",
    },
    {
      name: "Daniel Osei",
      company: "Fieldwork Logistics",
      email: "d.osei@fieldworklogistics.com",
      phone: "(905) 555-0113",
      website: "https://fieldworklogistics.com",
      address: "1400 Matheson Blvd E\nMississauga, ON  L4W 1A1",
      status: "Active",
      tags: "saas, long-term",
      createdDaysAgo: 430,
      preferredContact: "Meeting",
      notes:
        "Freight dispatch SaaS. Ops team is the real stakeholder — always demo to them, not Daniel.",
    },
    {
      name: "Priya Raman",
      company: "Northside Dental",
      email: "priya@northsidedental.ca",
      phone: "(647) 555-0179",
      status: "Active",
      tags: "maintenance, healthcare",
      createdDaysAgo: 360,
      preferredContact: "Phone",
      notes: "Three clinics. Booking flow is business critical — never deploy Fridays.",
    },
    {
      name: "Tom Brzezinski",
      company: "Brzezinski Contracting",
      email: "tom@brzcontracting.ca",
      phone: "(519) 555-0155",
      status: "Completed",
      tags: "one-off, construction",
      createdDaysAgo: 300,
      preferredContact: "Phone",
      notes: "Site + quoting tool delivered. Slow to reply but pays. Possible phase 2.",
    },
    {
      name: "Alexis Moreau",
      company: "Studio Bellefleur",
      email: "alexis@studiobellefleur.com",
      phone: "(514) 555-0121",
      website: "https://studiobellefleur.com",
      status: "Active",
      tags: "design-partner, referral-source",
      createdDaysAgo: 240,
      preferredContact: "Email",
      notes:
        "Design studio that subcontracts builds to me. Best referral source — 3 clients so far.",
    },
    {
      name: "Rachel Whitfield",
      company: "Lakeshore Legal",
      email: "rwhitfield@lakeshorelegal.ca",
      phone: "(416) 555-0197",
      status: "Active",
      tags: "legal, document-heavy",
      createdDaysAgo: 150,
      preferredContact: "Email",
      notes: "Client intake portal. Compliance requirements — everything needs an audit trail.",
    },
    {
      name: "Jordan Feld",
      company: "Grainhouse Coffee",
      email: "jordan@grainhouse.coffee",
      phone: "(778) 555-0164",
      status: "Inactive",
      tags: "small, hospitality",
      createdDaysAgo: 600,
      preferredContact: "Text",
      notes: "Site built in 2024. Went quiet after launch — worth a check-in about a refresh.",
    },
    {
      name: "Sam Okonkwo",
      company: "Ridgeway Fitness",
      email: "sam@ridgewayfitness.ca",
      phone: "(613) 555-0132",
      status: "Active",
      tags: "membership, new",
      createdDaysAgo: 65,
      preferredContact: "Email",
      notes: "Gym chain, 4 locations. Wants member portal + class booking.",
    },
  ];

  const clients: Awaited<ReturnType<typeof prisma.client.create>>[] = [];
  for (const spec of clientSpecs) {
    const { createdDaysAgo, ...rest } = spec;
    clients.push(
      await prisma.client.create({
        data: {
          userId,
          ...rest,
          createdAt: daysAgo(createdDaysAgo),
          nextFollowUp: chance(0.45) ? daysAhead(intBetween(-3, 20)) : null,
        },
      }),
    );
  }
  const client = (company: string) => clients.find((c) => c.company === company)!;
  console.log(`Created ${clients.length} clients`);

  // ------------------------------------------------------------------- leads
  const leadSpecs = [
    {
      name: "Elena Vasquez",
      company: "Copperleaf Interiors",
      email: "elena@copperleaf.design",
      source: "Referral — Studio Bellefleur",
      need: "Ecommerce rebuild with a trade-account portal and Shopify migration",
      estimatedValue: 24000,
      probability: 70,
      status: "Negotiating",
      daysAgo: 24,
      closeIn: 12,
    },
    {
      name: "Marcus Bell",
      company: "Tilted Barrel Brewing",
      email: "marcus@tiltedbarrel.ca",
      source: "Cold outreach",
      need: "Marketing site + online ordering for taproom",
      estimatedValue: 9500,
      probability: 40,
      status: "Proposal Sent",
      daysAgo: 15,
      closeIn: 18,
    },
    {
      name: "Dr. Anita Shah",
      company: "Bloor Physio Group",
      email: "anita@bloorphysio.ca",
      source: "Google search",
      need: "Patient intake forms and appointment reminders",
      estimatedValue: 14000,
      probability: 55,
      status: "Discussion",
      daysAgo: 9,
      closeIn: 30,
    },
    {
      name: "Kevin Tran",
      company: "Meridian Property Group",
      email: "ktran@meridianpg.com",
      source: "LinkedIn",
      need: "Internal tenant maintenance-request tool",
      estimatedValue: 32000,
      probability: 30,
      status: "Contacted",
      daysAgo: 6,
      closeIn: 55,
    },
    {
      name: "Sofia Lindqvist",
      company: "Nordic Trail Co.",
      email: "sofia@nordictrail.ca",
      source: "Upwork",
      need: "Headless Shopify storefront, tight timeline",
      estimatedValue: 18000,
      probability: 20,
      status: "New",
      daysAgo: 2,
      closeIn: 40,
    },
    {
      name: "Greg Paulson",
      company: "Paulson Auto Body",
      email: "greg@paulsonauto.ca",
      source: "Referral — Harbour & Pine",
      need: "Booking + estimate request form",
      estimatedValue: 6500,
      probability: 0,
      status: "Lost",
      daysAgo: 70,
      closeIn: -20,
      lostReason: "Went with a $99/mo website builder",
    },
    {
      name: "Nadia Haddad",
      company: "Cedarview Montessori",
      email: "nadia@cedarview.school",
      source: "Referral — Northside Dental",
      need: "Parent portal and tuition payments",
      estimatedValue: 21000,
      probability: 100,
      status: "Won",
      daysAgo: 95,
      closeIn: -60,
    },
  ];

  const leads: Awaited<ReturnType<typeof prisma.lead.create>>[] = [];
  for (const spec of leadSpecs) {
    const { daysAgo: ago, closeIn, ...rest } = spec;
    leads.push(
      await prisma.lead.create({
        data: {
          userId,
          ...rest,
          createdAt: daysAgo(ago),
          expectedCloseDate: daysAhead(closeIn),
          nextFollowUp: ["Won", "Lost"].includes(spec.status)
            ? null
            : daysAhead(intBetween(-2, 10)),
          notes: `First contact via ${spec.source.toLowerCase()}.`,
        },
      }),
    );
  }
  console.log(`Created ${leads.length} leads`);

  // ---------------------------------------------------------------- projects
  type ProjectSpec = {
    name: string;
    company: string;
    service: string;
    status: string;
    priority: string;
    billingType: "Hourly" | "Fixed" | "Monthly";
    hourlyRate?: number;
    fixedPrice?: number;
    estimatedHours: number;
    actualHoursFactor: number; // >1 means it ran over
    startedDaysAgo: number;
    durationDays: number;
    technologies: string;
    description: string;
    repoUrl?: string;
    productionUrl?: string;
  };

  const projectSpecs: ProjectSpec[] = [
    {
      name: "Harbour & Pine — Storefront rebuild",
      company: "Harbour & Pine",
      service: "Web application",
      status: "Completed",
      priority: "High",
      billingType: "Fixed",
      fixedPrice: 18500,
      estimatedHours: 150,
      actualHoursFactor: 1.28,
      startedDaysAgo: 470,
      durationDays: 95,
      technologies: "Next.js, TypeScript, Shopify Storefront API, Tailwind",
      description:
        "Headless Shopify storefront with custom product configurator and in-store pickup.",
      repoUrl: "https://github.com/northline/harbour-pine-web",
      productionUrl: "https://harbourandpine.ca",
    },
    {
      name: "Harbour & Pine — Loyalty & referrals",
      company: "Harbour & Pine",
      service: "Web application",
      status: "Active",
      priority: "Medium",
      billingType: "Hourly",
      hourlyRate: 110,
      estimatedHours: 60,
      actualHoursFactor: 0.62,
      startedDaysAgo: 48,
      durationDays: 70,
      technologies: "Next.js, Postgres, Stripe",
      description: "Points-based loyalty program with referral codes and a customer dashboard.",
      repoUrl: "https://github.com/northline/harbour-pine-loyalty",
    },
    {
      name: "Fieldwork — Dispatch dashboard v2",
      company: "Fieldwork Logistics",
      service: "Web application",
      status: "Active",
      priority: "Urgent",
      billingType: "Hourly",
      hourlyRate: 115,
      estimatedHours: 220,
      actualHoursFactor: 0.78,
      startedDaysAgo: 110,
      durationDays: 130,
      technologies: "React, Node, Postgres, Mapbox, WebSockets",
      description:
        "Realtime dispatch board: live driver positions, load assignment, exception handling.",
      repoUrl: "https://github.com/northline/fieldwork-dispatch",
      productionUrl: "https://app.fieldworklogistics.com",
    },
    {
      name: "Fieldwork — Driver mobile app",
      company: "Fieldwork Logistics",
      service: "Mobile application",
      status: "Planning",
      priority: "Medium",
      billingType: "Hourly",
      hourlyRate: 120,
      estimatedHours: 180,
      actualHoursFactor: 0.06,
      startedDaysAgo: 12,
      durationDays: 150,
      technologies: "React Native, Expo, Postgres",
      description: "Driver-facing app for load acceptance, proof of delivery photos, and messaging.",
    },
    {
      name: "Northside Dental — Booking flow",
      company: "Northside Dental",
      service: "Website development",
      status: "Completed",
      priority: "High",
      billingType: "Fixed",
      fixedPrice: 11000,
      estimatedHours: 95,
      actualHoursFactor: 1.05,
      startedDaysAgo: 330,
      durationDays: 70,
      technologies: "Next.js, Sanity, Twilio",
      description: "Multi-clinic online booking with SMS reminders and provider availability rules.",
      productionUrl: "https://northsidedental.ca",
    },
    {
      name: "Northside Dental — Maintenance retainer",
      company: "Northside Dental",
      service: "Website maintenance",
      status: "Active",
      priority: "Low",
      billingType: "Monthly",
      fixedPrice: 450,
      estimatedHours: 4,
      actualHoursFactor: 1.4,
      startedDaysAgo: 250,
      durationDays: 400,
      technologies: "Next.js, Sanity",
      description: "Monthly updates, dependency patching, content changes and uptime monitoring.",
    },
    {
      name: "Brzezinski — Site & quoting tool",
      company: "Brzezinski Contracting",
      service: "Custom software",
      status: "Completed",
      priority: "Medium",
      billingType: "Fixed",
      fixedPrice: 9500,
      estimatedHours: 80,
      actualHoursFactor: 1.65,
      startedDaysAgo: 280,
      durationDays: 88,
      technologies: "Next.js, Postgres, PDF generation",
      description:
        "Marketing site plus an internal tool that turns measurements into a printable quote.",
    },
    {
      name: "Studio Bellefleur — Client microsites",
      company: "Studio Bellefleur",
      service: "Website development",
      status: "Active",
      priority: "Medium",
      billingType: "Hourly",
      hourlyRate: 95,
      estimatedHours: 70,
      actualHoursFactor: 0.85,
      startedDaysAgo: 85,
      durationDays: 120,
      technologies: "Astro, Tailwind, Netlify",
      description: "Rolling build work for Bellefleur's design clients — 2 to 3 microsites a quarter.",
    },
    {
      name: "Lakeshore Legal — Client intake portal",
      company: "Lakeshore Legal",
      service: "Custom software",
      status: "Waiting on Client",
      priority: "High",
      billingType: "Fixed",
      fixedPrice: 26000,
      estimatedHours: 210,
      actualHoursFactor: 0.55,
      startedDaysAgo: 120,
      durationDays: 160,
      technologies: "Next.js, Postgres, S3, Auth.js",
      description:
        "Secure intake with document upload, e-signature handoff, conflict checks and full audit log.",
      repoUrl: "https://github.com/northline/lakeshore-intake",
    },
    {
      name: "Grainhouse — Website",
      company: "Grainhouse Coffee",
      service: "Website development",
      status: "Completed",
      priority: "Low",
      billingType: "Fixed",
      fixedPrice: 4800,
      estimatedHours: 45,
      actualHoursFactor: 1.15,
      startedDaysAgo: 560,
      durationDays: 40,
      technologies: "Astro, Tailwind",
      description: "Single-page marketing site with menu and locations.",
      productionUrl: "https://grainhouse.coffee",
    },
    {
      name: "Ridgeway Fitness — Member portal",
      company: "Ridgeway Fitness",
      service: "Web application",
      status: "Active",
      priority: "High",
      billingType: "Fixed",
      fixedPrice: 22000,
      estimatedHours: 175,
      actualHoursFactor: 0.34,
      startedDaysAgo: 42,
      durationDays: 120,
      technologies: "Next.js, Postgres, Stripe, Twilio",
      description:
        "Membership management, class booking across 4 locations, Stripe billing and check-in kiosk.",
      repoUrl: "https://github.com/northline/ridgeway-portal",
    },
    {
      name: "Cedarview Montessori — Parent portal",
      company: "Studio Bellefleur",
      service: "Web application",
      status: "Paused",
      priority: "Medium",
      billingType: "Fixed",
      fixedPrice: 21000,
      estimatedHours: 165,
      actualHoursFactor: 0.22,
      startedDaysAgo: 60,
      durationDays: 140,
      technologies: "Next.js, Postgres, Stripe",
      description:
        "Parent portal with tuition payments, attendance and daily reports. Paused pending board budget approval.",
    },
  ];

  const projects: Awaited<ReturnType<typeof prisma.project.create>>[] = [];
  for (const spec of projectSpecs) {
    const start = daysAgo(spec.startedDaysAgo);
    const target = new Date(start.getTime() + spec.durationDays * DAY);
    const completed =
      spec.status === "Completed"
        ? new Date(target.getTime() + intBetween(-8, 22) * DAY)
        : null;

    projects.push(
      await prisma.project.create({
        data: {
          userId,
          clientId: client(spec.company).id,
          serviceId: svc(spec.service).id,
          name: spec.name,
          description: spec.description,
          status: spec.status,
          priority: spec.priority,
          billingType: spec.billingType,
          hourlyRate: spec.hourlyRate ?? null,
          fixedPrice: spec.fixedPrice ?? null,
          estimatedHours: spec.estimatedHours,
          estimatedExpenses: Math.round(between(80, 900)),
          startDate: start,
          targetDate: target,
          completedDate: completed,
          technologies: spec.technologies,
          repoUrl: spec.repoUrl ?? null,
          productionUrl: spec.productionUrl ?? null,
          stagingUrl: spec.repoUrl
            ? `https://staging.${spec.name.split(" ")[0].toLowerCase()}.northline.dev`
            : null,
          createdAt: start,
          notes:
            spec.status === "Waiting on Client"
              ? "Blocked: waiting on final content and the compliance sign-off."
              : null,
        },
      }),
    );
  }
  const project = (fragment: string) => projects.find((p) => p.name.includes(fragment))!;
  console.log(`Created ${projects.length} projects`);

  // ------------------------------------------------------------ requirements
  const requirementSets: Record<string, [string, string][]> = {
    "Ridgeway Fitness": [
      ["Goal", "Cut front-desk admin time by moving sign-ups online"],
      ["Goal", "Single membership record across all four locations"],
      ["Feature", "Member self-serve signup with Stripe subscription billing"],
      ["Feature", "Class schedule with capacity limits and waitlists"],
      ["Feature", "Check-in kiosk mode for tablets at the front desk"],
      ["Feature", "Staff admin for memberships, freezes and refunds"],
      ["Technical", "Stripe Billing with proration on plan changes"],
      ["Technical", "Role-based access: member, staff, location manager, owner"],
      ["Design", "Match the existing Ridgeway brand palette and type"],
      ["Deliverable", "Deployed portal with staff training session"],
      ["Deliverable", "Handover documentation and admin walkthrough video"],
      ["Acceptance Criteria", "A member can join, book a class and cancel without staff help"],
      ["Acceptance Criteria", "Billing failures notify staff within one hour"],
      ["Out of Scope", "Native mobile apps"],
      ["Out of Scope", "Personal trainer scheduling and payouts"],
      ["Out of Scope", "Migrating historical attendance data before 2025"],
    ],
    "Lakeshore Legal": [
      ["Goal", "Replace the email-and-PDF intake process"],
      ["Feature", "Dynamic intake forms per practice area"],
      ["Feature", "Encrypted document upload with virus scanning"],
      ["Feature", "Conflict-of-interest check against existing matters"],
      ["Technical", "Full audit log of every read and write"],
      ["Technical", "Data residency: all storage in Canadian regions"],
      ["Deliverable", "Portal, admin console, and security summary document"],
      ["Acceptance Criteria", "Every action is attributable to a user and timestamped"],
      ["Out of Scope", "E-signature engine (handing off to their DocuSign account)"],
      ["Out of Scope", "Billing and trust accounting"],
    ],
    "Fieldwork — Dispatch": [
      ["Goal", "Dispatchers see every active load without refreshing"],
      ["Feature", "Realtime map with driver positions"],
      ["Feature", "Drag-and-drop load assignment"],
      ["Feature", "Exception queue for late and rejected loads"],
      ["Technical", "WebSocket layer with optimistic UI and reconnection"],
      ["Technical", "Handle 400 concurrent loads without lag"],
      ["Acceptance Criteria", "Position updates appear within 5 seconds"],
      ["Out of Scope", "Accounting/invoicing integration (phase 3)"],
    ],
  };

  for (const [fragment, rows] of Object.entries(requirementSets)) {
    const target = project(fragment);
    let order = 0;
    for (const [category, title] of rows) {
      await prisma.projectRequirement.create({
        data: {
          projectId: target.id,
          category,
          title,
          order: order++,
          done:
            target.status === "Completed"
              ? true
              : category === "Out of Scope"
                ? false
                : chance(0.45),
        },
      });
    }
  }
  console.log("Created project requirements");

  // ------------------------------------------------------------------- tasks
  const taskTemplates = [
    ["Set up repo, CI and preview deploys", "Done"],
    ["Database schema + migrations", "Done"],
    ["Authentication and roles", "Done"],
    ["Core CRUD screens", "In Progress"],
    ["Payment integration", "In Progress"],
    ["Email + SMS notifications", "To Do"],
    ["Admin dashboard", "To Do"],
    ["Accessibility pass (WCAG AA)", "To Do"],
    ["Performance budget + Lighthouse pass", "Backlog"],
    ["Write handover documentation", "Backlog"],
    ["Client feedback round 1", "Review"],
    ["Fix reported layout bug on iOS Safari", "Blocked"],
    ["Load testing before launch", "Backlog"],
    ["Analytics and error tracking", "To Do"],
  ] as const;

  const tasks: Awaited<ReturnType<typeof prisma.task.create>>[] = [];
  for (const p of projects) {
    if (["Cancelled"].includes(p.status)) continue;
    const count =
      p.status === "Completed" ? intBetween(5, 8) : p.status === "Planning" ? 3 : intBetween(6, 11);

    for (let i = 0; i < count; i += 1) {
      const [name, defaultStatus] = taskTemplates[i % taskTemplates.length];
      const status = p.status === "Completed" ? "Done" : defaultStatus;
      const created = new Date(
        (p.startDate ?? daysAgo(60)).getTime() + i * intBetween(2, 6) * DAY,
      );
      // Open work is due around now; finished work was due back when it was done.
      const due = !chance(0.75)
        ? null
        : status === "Done"
          ? new Date(created.getTime() + intBetween(4, 30) * DAY)
          : daysAhead(intBetween(-6, 35));

      tasks.push(
        await prisma.task.create({
          data: {
            userId,
            projectId: p.id,
            clientId: p.clientId,
            name,
            description: chance(0.3) ? "See the requirements doc for the details." : null,
            status,
            priority: pick(["Low", "Medium", "Medium", "High", "Urgent"]),
            dueDate: due,
            estimatedHours: Math.round(between(1, 16) * 2) / 2,
            order: i,
            createdAt: created,
            completedAt: status === "Done" ? new Date(created.getTime() + intBetween(1, 12) * DAY) : null,
          },
        }),
      );
    }
  }

  // A few personal / admin tasks with no project attached.
  for (const name of [
    "File Q2 HST return",
    "Update portfolio with the Fieldwork case study",
    "Renew professional liability insurance",
    "Review 2026 rate card",
  ]) {
    tasks.push(
      await prisma.task.create({
        data: {
          userId,
          name,
          status: pick(["To Do", "Backlog", "In Progress"]),
          priority: pick(["Low", "Medium", "High"]),
          dueDate: daysAhead(intBetween(-6, 40)),
          estimatedHours: between(0.5, 4),
          createdAt: daysAgo(intBetween(3, 40)),
        },
      }),
    );
  }
  console.log(`Created ${tasks.length} tasks`);

  // ------------------------------------------------------------ time entries
  const workNotes = [
    "Component refactor and state cleanup",
    "Wired up API endpoints",
    "Bug fixing from client feedback",
    "Schema migration and data backfill",
    "Payment webhook handling + retries",
    "Responsive layout pass",
    "Code review and deploy",
    "Client call and follow-up notes",
    "Auth flows and session handling",
    "Writing tests around the booking logic",
    "Performance profiling",
    "Email template work",
    "Accessibility fixes",
    "Debugging a production issue",
  ];

  let timeEntryCount = 0;
  for (const p of projects) {
    const spec = projectSpecs.find((s) => s.name === p.name)!;
    const totalHours = spec.estimatedHours * spec.actualHoursFactor;
    const start = p.startDate ?? daysAgo(60);
    const end = p.completedDate ?? today;
    const span = Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY));

    let remaining = totalHours;
    let guard = 0;
    while (remaining > 0.25 && guard < 400) {
      guard += 1;
      const dayOffset = Math.floor(rnd() * span);
      const date = new Date(start.getTime() + dayOffset * DAY);
      if (date > today) continue;
      // Weekends stay mostly free.
      if ((date.getDay() === 0 || date.getDay() === 6) && !chance(0.15)) continue;

      const chunk = Math.min(remaining, between(0.75, 4.5));
      const minutes = Math.round(chunk * 60);
      remaining -= chunk;

      const startedAt = new Date(date);
      startedAt.setHours(intBetween(8, 16), pick([0, 15, 30, 45]), 0, 0);

      await prisma.timeEntry.create({
        data: {
          userId,
          projectId: p.id,
          clientId: p.clientId,
          taskId: chance(0.55)
            ? (tasks.find((t) => t.projectId === p.id)?.id ?? null)
            : null,
          date,
          startedAt,
          endedAt: new Date(startedAt.getTime() + minutes * 60_000),
          minutes,
          accumulatedSec: minutes * 60,
          description: pick(workNotes),
          billable: chance(0.88),
          rate: p.hourlyRate ?? svc(spec.service).defaultRate,
          invoiced: p.status === "Completed" ? true : chance(0.5),
        },
      });
      timeEntryCount += 1;
    }
  }

  // Non-billable business admin time, so billable % isn't a fake 100.
  for (let i = 0; i < 40; i += 1) {
    const date = daysAgo(intBetween(0, 200));
    await prisma.timeEntry.create({
      data: {
        userId,
        date,
        minutes: intBetween(20, 150),
        description: pick([
          "Bookkeeping and invoicing",
          "Proposal writing",
          "Sales call with a lead",
          "Learning: reading up on React Server Components",
          "Portfolio and marketing work",
        ]),
        billable: false,
      },
    });
    timeEntryCount += 1;
  }
  console.log(`Created ${timeEntryCount} time entries`);

  // ------------------------------------------------------------------ quotes
  let quoteNumber = 1;
  const nextQuoteNumber = () => `QT-${String(quoteNumber++).padStart(4, "0")}`;

  const quoteSpecs = [
    {
      fragment: "Ridgeway Fitness",
      title: "Ridgeway Fitness — Member portal",
      status: "Accepted",
      daysAgo: 55,
      pricingType: "Fixed",
      items: [
        ["Discovery, requirements and technical plan", 1, 2400, "fixed"],
        ["Member portal: signup, profile, billing", 1, 9600, "fixed"],
        ["Class booking across 4 locations", 1, 6200, "fixed"],
        ["Staff admin + check-in kiosk", 1, 3800, "fixed"],
      ],
    },
    {
      fragment: "Lakeshore Legal",
      title: "Lakeshore Legal — Client intake portal",
      status: "Accepted",
      daysAgo: 132,
      pricingType: "Fixed",
      items: [
        ["Discovery and security review", 1, 3200, "fixed"],
        ["Intake form builder", 1, 8400, "fixed"],
        ["Secure document handling", 1, 7600, "fixed"],
        ["Audit logging and admin console", 1, 6800, "fixed"],
      ],
    },
    {
      fragment: null,
      leadCompany: "Copperleaf Interiors",
      title: "Copperleaf — Ecommerce rebuild",
      status: "Sent",
      daysAgo: 11,
      pricingType: "Hourly",
      items: [
        ["Discovery and information architecture", 16, 110, "hours"],
        ["Shopify migration and data mapping", 40, 110, "hours"],
        ["Trade-account portal", 60, 110, "hours"],
        ["Storefront build and theming", 80, 110, "hours"],
      ],
    },
    {
      fragment: null,
      leadCompany: "Tilted Barrel Brewing",
      title: "Tilted Barrel — Site + online ordering",
      status: "Sent",
      daysAgo: 14,
      pricingType: "Fixed",
      items: [
        ["Marketing site (5 pages)", 1, 4200, "fixed"],
        ["Online ordering and pickup scheduling", 1, 4600, "fixed"],
      ],
    },
    {
      fragment: "Fieldwork — Driver",
      title: "Fieldwork — Driver mobile app",
      status: "Viewed",
      daysAgo: 18,
      pricingType: "Hourly",
      items: [
        ["Discovery and app architecture", 20, 120, "hours"],
        ["Load acceptance and proof of delivery", 70, 120, "hours"],
        ["Messaging and push notifications", 45, 120, "hours"],
        ["App Store / Play submission", 15, 120, "hours"],
      ],
    },
    {
      fragment: null,
      leadCompany: "Paulson Auto Body",
      title: "Paulson Auto Body — Booking and estimates",
      status: "Rejected",
      daysAgo: 74,
      pricingType: "Fixed",
      items: [["Website with booking and estimate request", 1, 6500, "fixed"]],
    },
  ] as const;

  const settings = await prisma.settings.findFirstOrThrow({ where: { userId } });

  for (const spec of quoteSpecs) {
    const issue = daysAgo(spec.daysAgo);
    const relatedProject = spec.fragment ? project(spec.fragment) : null;
    const relatedLead =
      "leadCompany" in spec && spec.leadCompany
        ? leads.find((l) => l.company === spec.leadCompany)
        : null;

    const items = (spec.items as readonly unknown[]).filter(
      (i): i is readonly [string, number, number, string] =>
        Array.isArray(i) && i.length === 4,
    );

    await prisma.quote.create({
      data: {
        userId,
        clientId: relatedProject?.clientId ?? null,
        leadId: relatedLead?.id ?? null,
        projectId: relatedProject?.id ?? null,
        number: nextQuoteNumber(),
        title: spec.title,
        status: spec.status,
        pricingType: spec.pricingType,
        issueDate: issue,
        expiryDate: new Date(issue.getTime() + 30 * DAY),
        sentAt: (spec.status as string) === "Draft" ? null : issue,
        viewedAt: (["Viewed", "Accepted", "Rejected"] as string[]).includes(spec.status)
          ? new Date(issue.getTime() + 2 * DAY)
          : null,
        respondedAt: (["Accepted", "Rejected"] as string[]).includes(spec.status)
          ? new Date(issue.getTime() + 6 * DAY)
          : null,
        taxRate: settings.taxRate,
        estimatedHours: items
          .filter(([, , , unit]) => unit === "hours")
          .reduce((s, [, qty]) => s + qty, 0),
        terms: settings.quoteTerms,
        notes:
          spec.status === "Rejected"
            ? "Client chose a DIY website builder instead."
            : null,
        items: {
          create: items.map(([description, quantity, rate, unit], order) => ({
            description,
            quantity,
            rate,
            unit,
            order,
          })),
        },
      },
    });
  }
  console.log(`Created ${quoteSpecs.length} quotes`);

  // ---------------------------------------------------------------- invoices
  let invoiceNumber = 1;
  const nextInvoiceNumber = () => `INV-${String(invoiceNumber++).padStart(4, "0")}`;

  type InvoicePlan = {
    project: (typeof projects)[number];
    issue: Date;
    lines: [string, number, number, string][];
    paidRatio: number; // 0 = unpaid, 1 = paid in full
    payLagDays: number;
    status?: string;
  };

  const plans: InvoicePlan[] = [];

  for (const p of projects) {
    const spec = projectSpecs.find((s) => s.name === p.name)!;
    const start = p.startDate ?? daysAgo(60);

    if (spec.billingType === "Fixed" && spec.fixedPrice) {
      const isDone = p.status === "Completed";
      const deposit = Math.round(spec.fixedPrice * 0.4);
      plans.push({
        project: p,
        issue: new Date(start.getTime() + 3 * DAY),
        lines: [[`${p.name} — deposit (40%)`, 1, deposit, "fixed"]],
        paidRatio: 1,
        payLagDays: intBetween(2, 12),
      });

      if (isDone) {
        plans.push({
          project: p,
          issue: p.completedDate ?? daysAgo(30),
          lines: [[`${p.name} — final balance`, 1, spec.fixedPrice - deposit, "fixed"]],
          paidRatio: 1,
          payLagDays: intBetween(4, 26),
        });
      } else if (p.status === "Active" && chance(0.8)) {
        const milestone = Math.round(spec.fixedPrice * 0.3);
        plans.push({
          project: p,
          issue: daysAgo(intBetween(2, 26)),
          lines: [[`${p.name} — milestone 2`, 1, milestone, "fixed"]],
          paidRatio: chance(0.45) ? 0 : chance(0.5) ? 0.5 : 1,
          payLagDays: intBetween(3, 20),
        });
      }
    } else if (spec.billingType === "Hourly") {
      const rate = p.hourlyRate ?? 100;
      const totalHours = spec.estimatedHours * spec.actualHoursFactor;
      const invoices = Math.max(1, Math.round(totalHours / 45));
      for (let i = 0; i < invoices; i += 1) {
        const hours = Math.round((totalHours / invoices) * 2) / 2;
        const issue = new Date(start.getTime() + (i + 1) * 30 * DAY);
        if (issue > today) continue;
        const recent = today.getTime() - issue.getTime() < 30 * DAY;
        plans.push({
          project: p,
          issue,
          lines: [[`Development work — ${p.name}`, hours, rate, "hours"]],
          paidRatio: recent ? (chance(0.35) ? 0 : 1) : 1,
          payLagDays: intBetween(3, 22),
        });
      }
    } else if (spec.billingType === "Monthly" && spec.fixedPrice) {
      const months = Math.min(9, Math.floor(spec.startedDaysAgo / 30));
      for (let i = 1; i <= months; i += 1) {
        const issue = new Date(start.getTime() + i * 30 * DAY);
        if (issue > today) continue;
        plans.push({
          project: p,
          issue,
          lines: [[`Website maintenance — month ${i}`, 1, spec.fixedPrice, "fixed"]],
          paidRatio: today.getTime() - issue.getTime() < 8 * DAY ? 0 : 1,
          payLagDays: intBetween(2, 15),
        });
      }
    }
  }

  let invoicesCreated = 0;
  let paymentsCreated = 0;

  for (const plan of plans) {
    const due = new Date(plan.issue.getTime() + 14 * DAY);
    const subtotal = plan.lines.reduce((s, [, qty, rate]) => s + qty * rate, 0);
    const tax = subtotal * (settings.taxRate / 100);
    const total = subtotal + tax;

    const invoice = await prisma.invoice.create({
      data: {
        userId,
        clientId: plan.project.clientId,
        projectId: plan.project.id,
        number: nextInvoiceNumber(),
        title: plan.lines[0][0],
        status: "Sent",
        issueDate: plan.issue,
        dueDate: due,
        sentAt: plan.issue,
        taxRate: settings.taxRate,
        notes: settings.invoiceNotes,
        paymentInstructions: settings.paymentInstructions,
        createdAt: plan.issue,
        items: {
          create: plan.lines.map(([description, quantity, rate, unit], order) => ({
            description,
            quantity,
            rate,
            unit,
            order,
          })),
        },
      },
    });
    invoicesCreated += 1;

    if (plan.paidRatio > 0) {
      const amount = Math.round(total * plan.paidRatio * 100) / 100;
      const paidOn = new Date(plan.issue.getTime() + plan.payLagDays * DAY);
      if (paidOn <= today) {
        await prisma.payment.create({
          data: {
            userId,
            clientId: plan.project.clientId,
            projectId: plan.project.id,
            invoiceId: invoice.id,
            amount,
            date: paidOn,
            method: pick(["E-transfer", "E-transfer", "Bank transfer", "Credit card"]),
            reference: `REF-${intBetween(100000, 999999)}`,
            createdAt: paidOn,
          },
        });
        paymentsCreated += 1;
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { status: plan.paidRatio >= 1 ? "Paid" : "Partially Paid" },
        });
      }
    }
  }
  console.log(`Created ${invoicesCreated} invoices and ${paymentsCreated} payments`);

  // ---------------------------------------------------------------- expenses
  const recurringExpenses = [
    ["Vercel Pro", "Hosting", 26, true],
    ["GitHub Team", "Software", 5.5, true],
    ["Figma Professional", "Software", 20, true],
    ["Adobe Creative Cloud", "Software", 32.99, true],
    ["Google Workspace", "Software", 9.6, true],
    ["Supabase Pro", "Hosting", 33, true],
    ["Sentry Team", "Software", 39, true],
    ["1Password", "Software", 4.99, true],
    ["Internet (business portion)", "Office", 45, true],
    ["Cell phone", "Office", 55, true],
  ] as const;

  const oneOffExpenses = [
    ["MacBook Pro 14\" M4", "Hardware", 3299, 400],
    ["Dell 27\" 4K monitor", "Hardware", 749, 300],
    ["Herman Miller chair (refurb)", "Office", 890, 250],
    ["northlinesoftware.ca renewal", "Domains", 22, 120],
    ["harbourandpine.ca renewal", "Domains", 22, 200],
    ["Mapbox usage overage", "Hosting", 148, 90],
    ["Twilio SMS credits", "Hosting", 210, 70],
    ["Contract designer — Bellefleur microsites", "Contractor", 1800, 60],
    ["Contract QA — Fieldwork release", "Contractor", 950, 45],
    ["Stripe processing fees", "Banking/Payment Fees", 312.4, 30],
    ["Business bank account fees", "Banking/Payment Fees", 16.95, 15],
    ["Epic Web React course", "Education", 599, 180],
    ["Frontend Masters annual", "Education", 519, 220],
    ["Google Ads test campaign", "Advertising", 400, 110],
    ["Business cards + print", "Advertising", 118, 260],
    ["Client lunch — Fieldwork kickoff", "Transportation", 84.2, 100],
    ["Parking — Northside Dental onsite", "Transportation", 24, 55],
    ["Mileage — Ridgeway site visits", "Transportation", 96, 20],
    ["Professional liability insurance", "Other", 720, 150],
    ["Accountant — year-end filing", "Other", 950, 130],
  ] as const;

  let expenseCount = 0;

  // 15 months of subscriptions.
  for (let m = 14; m >= 0; m -= 1) {
    for (const [description, category, amount, business] of recurringExpenses) {
      const date = new Date(today.getFullYear(), today.getMonth() - m, intBetween(1, 27));
      if (date > today) continue;
      await prisma.expense.create({
        data: {
          userId,
          date,
          description,
          category,
          amount,
          tax: Math.round(amount * 0.13 * 100) / 100,
          method: "Credit card",
          business,
          recurring: true,
          createdAt: date,
        },
      });
      expenseCount += 1;
    }
  }

  // Direct project costs — without these every project shows a 100% margin,
  // which is never true in real life.
  const projectCostTemplates = [
    ["Contract design work", "Contractor", 0.06],
    ["Contract QA + testing", "Contractor", 0.03],
    ["Stock photography and icons", "Software", 0.008],
    ["Third-party API credits", "Hosting", 0.012],
    ["Staging + preview hosting", "Hosting", 0.009],
    ["Component library licence", "Software", 0.006],
  ] as const;

  for (const p of projects) {
    const spec = projectSpecs.find((s) => s.name === p.name)!;
    const value =
      spec.billingType === "Hourly"
        ? spec.estimatedHours * (spec.hourlyRate ?? 100)
        : (spec.fixedPrice ?? 0);
    const costCount = intBetween(1, 3);
    for (let i = 0; i < costCount; i += 1) {
      const [description, category, share] = pick(projectCostTemplates);
      const amount = Math.round(value * share * between(0.6, 1.4) * 100) / 100;
      if (amount < 15) continue;
      const date = new Date(
        (p.startDate ?? daysAgo(60)).getTime() + intBetween(3, 60) * DAY,
      );
      if (date > today) continue;
      await prisma.expense.create({
        data: {
          userId,
          clientId: p.clientId,
          projectId: p.id,
          date,
          description,
          category,
          amount,
          tax: Math.round(amount * 0.13 * 100) / 100,
          method: pick(["Credit card", "E-transfer", "Bank transfer"]),
          business: true,
          billable: category === "Contractor" ? chance(0.35) : false,
          createdAt: date,
        },
      });
      expenseCount += 1;
    }
  }

  for (const [description, category, amount, ago] of oneOffExpenses) {
    const date = daysAgo(ago);
    const linkedProject = chance(0.35) ? pick(projects) : null;
    await prisma.expense.create({
      data: {
        userId,
        date,
        description,
        category,
        amount,
        tax: Math.round(amount * 0.13 * 100) / 100,
        method: pick(["Credit card", "Debit", "E-transfer", "Bank transfer"]),
        business: true,
        billable: category === "Contractor" ? chance(0.5) : false,
        clientId: linkedProject?.clientId ?? null,
        projectId: linkedProject?.id ?? null,
        createdAt: date,
      },
    });
    expenseCount += 1;
  }
  console.log(`Created ${expenseCount} expenses`);

  // --------------------------------------------------------------- recurring
  const recurringSpecs = [
    ["Website maintenance", "Northside Dental", 450, "Monthly", "Website maintenance"],
    ["Managed hosting", "Harbour & Pine", 120, "Monthly", "Hosting & infrastructure"],
    ["Support retainer (10h)", "Fieldwork Logistics", 1100, "Monthly", "Web application"],
    ["Domain + SSL management", "Studio Bellefleur", 240, "Yearly", "Hosting & infrastructure"],
    ["Quarterly security review", "Lakeshore Legal", 900, "Quarterly", "Technical consulting"],
  ] as const;

  for (const [name, company, amount, frequency, service] of recurringSpecs) {
    const start = daysAgo(intBetween(120, 400));
    const next = daysAhead(intBetween(-4, 28));
    await prisma.recurringService.create({
      data: {
        userId,
        clientId: client(company).id,
        serviceId: svc(service).id,
        name,
        amount,
        frequency,
        startDate: start,
        nextBillingDate: next,
        active: true,
      },
    });
  }
  console.log(`Created ${recurringSpecs.length} recurring services`);

  // ---------------------------------------------------------- communications
  const commTemplates = [
    ["Email", "Outgoing", "Sent weekly progress update with staging link"],
    ["Call", "Incoming", "Client called about a bug on the booking page"],
    ["Meeting", "Outgoing", "Sprint review — walked through the new dashboard"],
    ["Email", "Incoming", "Client sent revised copy and logo files"],
    ["Message", "Outgoing", "Quick Slack check-in on the launch date"],
    ["Email", "Outgoing", "Sent invoice and payment instructions"],
    ["Call", "Outgoing", "Discussed the change request and extra budget"],
    ["Meeting", "Outgoing", "Kickoff — walked through requirements and timeline"],
  ] as const;

  let commCount = 0;
  for (const c of clients) {
    const count = c.status === "Inactive" ? 2 : intBetween(4, 9);
    for (let i = 0; i < count; i += 1) {
      const [type, direction, summary] = pick(commTemplates);
      const date =
        c.status === "Inactive" ? daysAgo(intBetween(120, 300)) : daysAgo(intBetween(1, 120));
      const wantsFollowUp = chance(0.25);
      await prisma.communication.create({
        data: {
          userId,
          clientId: c.id,
          date,
          type,
          direction,
          summary,
          followUpDate: wantsFollowUp
            ? new Date(date.getTime() + intBetween(3, 21) * DAY)
            : null,
          // Anything whose follow-up date has long passed was dealt with.
          followUpDone: wantsFollowUp
            ? date.getTime() + 21 * DAY < today.getTime() - 10 * DAY || chance(0.4)
            : false,
          createdAt: date,
        },
      });
      commCount += 1;
    }
  }

  for (const lead of leads.slice(0, 5)) {
    await prisma.communication.create({
      data: {
        userId,
        leadId: lead.id,
        date: daysAgo(intBetween(1, 20)),
        type: pick(["Email", "Call", "Meeting"]),
        direction: "Outgoing",
        summary: `Discovery conversation about: ${lead.need}`,
        followUpDate: daysAhead(intBetween(2, 14)),
      },
    });
    commCount += 1;
  }
  console.log(`Created ${commCount} communications`);

  // -------------------------------------------------------- change requests
  await prisma.changeRequest.create({
    data: {
      userId,
      projectId: project("Fieldwork — Dispatch").id,
      title: "Add carrier performance scorecards",
      description:
        "Ops asked for a per-carrier on-time percentage view with a 90-day rolling window and CSV export.",
      status: "Approved",
      requestedDate: daysAgo(38),
      approvedDate: daysAgo(31),
      additionalHours: 26,
      additionalCost: 2990,
      clientApproved: true,
      appliedToProject: true,
    },
  });

  await prisma.changeRequest.create({
    data: {
      userId,
      projectId: project("Ridgeway Fitness").id,
      title: "Add a fifth location (Barrhaven)",
      description:
        "New location signed a lease mid-project. Needs scheduling, staff accounts, and its own kiosk.",
      status: "Awaiting Approval",
      requestedDate: daysAgo(9),
      additionalHours: 18,
      additionalCost: 2100,
      clientApproved: false,
      appliedToProject: false,
    },
  });

  await prisma.changeRequest.create({
    data: {
      userId,
      projectId: project("Lakeshore Legal").id,
      title: "French language support for intake forms",
      description: "Required for their Ottawa office. Full i18n across intake and emails.",
      status: "Estimated",
      requestedDate: daysAgo(16),
      additionalHours: 34,
      additionalCost: 4200,
      clientApproved: false,
      appliedToProject: false,
    },
  });

  await prisma.changeRequest.create({
    data: {
      userId,
      projectId: project("Brzezinski").id,
      title: "Printable quote PDF branding",
      description: "Client wanted their letterhead and terms on the generated PDFs.",
      status: "Completed",
      requestedDate: daysAgo(230),
      approvedDate: daysAgo(226),
      additionalHours: 8,
      additionalCost: 760,
      clientApproved: true,
      appliedToProject: true,
    },
  });
  console.log("Created change requests");

  // ------------------------------------------------------------------ events
  const eventSpecs = [
    ["Ridgeway — staff training session", "Meeting", 6, "Ridgeway Fitness"],
    ["Fieldwork sprint review", "Meeting", 2, "Fieldwork Logistics"],
    ["Lakeshore compliance call", "Call", 4, "Lakeshore Legal"],
    ["Harbour & Pine loyalty launch", "Deadline", 11, "Harbour & Pine"],
    ["Quarterly HST remittance", "Reminder", 19, null],
    ["Copperleaf proposal follow-up", "Follow-up", 3, null],
    ["Bellefleur monthly sync", "Meeting", 8, "Studio Bellefleur"],
  ] as const;

  for (const [title, type, inDays, company] of eventSpecs) {
    const start = daysAhead(inDays);
    start.setHours(intBetween(9, 16), 0, 0, 0);
    await prisma.calendarEvent.create({
      data: {
        userId,
        clientId: company ? client(company).id : null,
        title,
        type,
        start,
        end: new Date(start.getTime() + 60 * 60_000),
        allDay: false,
      },
    });
  }
  console.log(`Created ${eventSpecs.length} calendar events`);

  // --------------------------------------------------------------- documents
  const docSpecs = [
    ["Master services agreement (signed)", "Contract", "Harbour & Pine"],
    ["Statement of work — Loyalty", "Agreement", "Harbour & Pine"],
    ["Dispatch v2 requirements", "Requirements", "Fieldwork Logistics"],
    ["Brand guidelines", "Design", "Ridgeway Fitness"],
    ["Security & data residency summary", "Requirements", "Lakeshore Legal"],
    ["Signed proposal", "Contract", "Ridgeway Fitness"],
    ["Clinic hours + provider list", "Other", "Northside Dental"],
  ] as const;

  for (const [name, category, company] of docSpecs) {
    const c = client(company);
    await prisma.document.create({
      data: {
        userId,
        clientId: c.id,
        projectId: projects.find((p) => p.clientId === c.id)?.id ?? null,
        name,
        category,
        fileName: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
        mimeType: "application/pdf",
        size: intBetween(80_000, 2_400_000),
        createdAt: daysAgo(intBetween(10, 300)),
      },
    });
  }
  console.log(`Created ${docSpecs.length} documents`);

  console.log("\nSample business loaded. Run `npm run demo:clear` to wipe it.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
