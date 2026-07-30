// Single source of truth for all portfolio content.
// Keeps sections declarative and easy to update.

export const profile = {
  name: 'Akash Sudhir Mhatre',
  shortName: 'Akash Mhatre',
  role: 'Full Stack Engineer',
  location: 'Pune, India',
  experience: '4+ Years',
  email: 'mhatreakash2308@gmail.com',
  socials: {
    github: 'https://github.com/Akashmhatredev',
    linkedin: 'https://www.linkedin.com/in/akash-sudhir-mhatre/',
    email: 'mailto:mhatreakash2308@gmail.com',
  },
  resume: '/Akash-Mhatre-Resume.pdf',
  tagline:
    'Full Stack Engineer specializing in SaaS Architecture, Data Engineering, Finance Systems and Cloud-Native Applications.',
}

export const heroStats = [
  { value: 4, suffix: '+', label: 'Years Experience' },
  { value: 12, suffix: '+', label: 'Projects Delivered' },
  { value: 30, suffix: '+', label: 'Technologies Used' },
  { value: 8, suffix: '+', label: 'Systems Built' },
]

export const heroHeadlineLines = [
  'Enterprise SaaS Platforms,',
  'Workflow Automation Systems,',
  'Data Platforms &',
  'Scalable Business Applications',
]

// About — narrative pillars
export const pillars = [
  {
    title: 'System Thinking',
    body: 'I map the whole system before writing a line — data flow, failure modes, and how each service earns its place.',
    icon: 'graph',
  },
  {
    title: 'Architecture First',
    body: 'From schema design to caching layers and queues, I design for scale, observability and change from day one.',
    icon: 'layers',
  },
  {
    title: 'End-to-End Ownership',
    body: 'Frontend, APIs, databases, CI/CD, servers and on-call. I ship features and keep them running in production.',
    icon: 'orbit',
  },
  {
    title: 'Product Mindset',
    body: 'Engineering in service of outcomes — I obsess over the user, the metric that moves, and the cost of every trade-off.',
    icon: 'compass',
  },
]

export const experience = [
  {
    period: '2023 — Present',
    role: 'Software Development Engineer',
    company: 'Incentius',
    focus: 'Enterprise SaaS · Data Engineering',
    points: [
      'Architected multi-tenant SaaS platforms end-to-end — Vue 3 / Quasar frontends on Flask & Node services.',
      'Built healthcare data lakehouses on Databricks & Spark with Bronze → Silver → Gold pipelines and MDM.',
      'Designed approval-driven workflow engines with finance, inventory and route-planning modules.',
      'Owned deployment: Docker, Nginx, PM2 and CI/CD on AWS with zero-downtime releases.',
    ],
    tags: ['Vue 3', 'Flask', 'Databricks', 'Spark', 'AWS', 'PostgreSQL'],
  },
  {
    period: '2022 — 2023',
    role: 'Full Stack Developer',
    company: 'Product Engineering',
    focus: 'Web3 · Creator Platforms',
    points: [
      'Delivered a blockchain creator-monetization platform with an NFT marketplace and rewards system.',
      'Built high-volume email marketing infrastructure with campaign scheduling and analytics.',
      'Integrated WebSockets and Redis for realtime dashboards and background job processing.',
    ],
    tags: ['Vue.js', 'Node.js', 'Blockchain', 'Redis', 'MongoDB'],
  },
  {
    period: '2021 — 2022',
    role: 'Software Engineer',
    company: 'Early Career',
    focus: 'Full Stack Foundations',
    points: [
      'Shipped production web apps across the stack — REST APIs, relational data modeling and responsive UIs.',
      'Established Git workflows, containerized environments and reproducible deployments.',
    ],
    tags: ['Python', 'Django', 'MySQL', 'Docker', 'Git'],
  },
]

export const projects = [
  {
    id: 'alzain',
    name: 'Alzain SaaS',
    category: 'Enterprise SaaS Platform',
    color: '#FF4B2F',
    tagline: 'Route planning, inventory & finance for enterprise distribution.',
    features: [
      'Workflow Engine',
      'Finance Manager',
      'Tally Integration',
      'Inventory Management',
      'Approval Workflows',
      'Stock Transfers',
      'Route Optimization',
    ],
    problem:
      'A distribution enterprise ran operations across spreadsheets and disconnected tools — no single source of truth for stock, approvals or field routes.',
    architecture:
      'Vue 3 + Quasar SPA over a Flask REST API, PostgreSQL as system-of-record, Redis for queues and caching, and a rules-driven workflow engine orchestrating finance, inventory and routing modules. Deployed on AWS behind Nginx with PM2 process management.',
    challenges:
      'Modeling arbitrary multi-step approval chains, keeping inventory consistent under concurrent stock transfers, and reconciling accounting state with Tally.',
    solution:
      'A configurable state-machine workflow engine, transactional stock ledgers with optimistic locking, and a Tally integration layer that syncs vouchers and ledgers bidirectionally.',
    impact: [
      { value: '70%', label: 'faster approvals' },
      { value: 'Real-time', label: 'inventory accuracy' },
      { value: '1', label: 'unified platform' },
    ],
    stack: ['Vue 3', 'Quasar', 'Flask', 'PostgreSQL', 'Redis', 'AWS'],
  },
  {
    id: 'bluematter',
    name: 'BlueMatter',
    category: 'Healthcare Data Lakehouse',
    color: '#D2D2D2',
    tagline: 'A governed lakehouse turning raw healthcare data into trusted insight.',
    features: ['Databricks', 'Apache Spark', 'ETL Pipelines', 'MDM', 'Reporting Layer', 'Analytics'],
    problem:
      'Healthcare data arrived from many sources in inconsistent shapes — impossible to report on reliably or trust for analytics.',
    architecture:
      'A medallion lakehouse on Databricks: Bronze ingests raw source data, Silver cleans, conforms and de-duplicates via Master Data Management, and Gold exposes curated, business-ready models for reporting and analytics — orchestrated with Spark & Spark SQL.',
    challenges:
      'Entity resolution across sources, incremental processing at volume, and enforcing data quality without breaking downstream reports.',
    solution:
      'Idempotent, incrementally-processed ETL with MDM survivorship rules, schema enforcement at each layer, and a semantic Gold layer powering the reporting suite.',
    impact: [
      { value: '3-layer', label: 'medallion architecture' },
      { value: 'Single', label: 'source of truth' },
      { value: 'Governed', label: 'analytics-ready data' },
    ],
    stack: ['Databricks', 'Apache Spark', 'Spark SQL', 'Delta Lake', 'Python'],
    isLakehouse: true,
  },
  {
    id: 'fanztar',
    name: 'Fanztar',
    category: 'Web3 Creator Platform',
    color: '#8A8C93',
    tagline: 'Blockchain-powered monetization for the creator economy.',
    features: ['NFT Marketplace', 'Rewards System', 'Blockchain Integration', 'Creator Economy'],
    problem:
      'Creators lacked a direct, ownable way to monetize their audience and reward their most loyal fans.',
    architecture:
      'A Vue.js marketplace over Node.js services, integrating with blockchain smart contracts for minting and ownership, backed by MongoDB and a rewards engine.',
    challenges:
      'Bridging web2 UX with on-chain state, handling transaction latency gracefully, and designing a fair rewards system.',
    solution:
      'Optimistic UI with on-chain confirmation, a wallet-abstracted onboarding flow, and a points-based rewards engine tied to marketplace activity.',
    impact: [
      { value: 'On-chain', label: 'ownership' },
      { value: 'NFT', label: 'marketplace' },
      { value: 'Web2 UX', label: 'for web3' },
    ],
    stack: ['Vue.js', 'Node.js', 'Blockchain', 'MongoDB', 'Firebase'],
  },
  {
    id: 'sensimarketing',
    name: 'Sensimarketing',
    category: 'Email Marketing Platform',
    color: '#6E7178',
    tagline: 'High-volume campaign delivery with analytics that matter.',
    features: ['Campaign Builder', 'Email Scheduling', 'Analytics', 'High-volume Processing'],
    problem:
      'Marketing teams needed to build, schedule and measure large email campaigns without hitting deliverability walls.',
    architecture:
      'A drag-friendly campaign builder in Vue.js, a Node.js delivery pipeline with queue-backed scheduling, and an analytics layer tracking opens, clicks and conversions.',
    challenges:
      'Sustaining high send throughput, respecting rate limits, and attributing engagement accurately.',
    solution:
      'A worker pool consuming a Redis-backed queue with backoff and batching, plus an event pipeline aggregating engagement in near real-time.',
    impact: [
      { value: 'High', label: 'send throughput' },
      { value: 'Scheduled', label: 'campaigns' },
      { value: 'Actionable', label: 'analytics' },
    ],
    stack: ['Vue.js', 'Node.js', 'Redis', 'PostgreSQL', 'AWS'],
  },
]

// Architecture explorer layers (top → bottom of the stack)
export const architectureLayers = [
  { key: 'frontend', label: 'Frontend', desc: 'Vue 3 · Quasar · Tailwind · GSAP', color: '#FF4B2F' },
  { key: 'api', label: 'API Gateway', desc: 'REST · WebSockets · Auth · Rate limiting', color: '#E4E4E4' },
  { key: 'services', label: 'Services', desc: 'Flask · Node · Django · Workflow engine', color: '#C3C3C3' },
  { key: 'database', label: 'Database', desc: 'PostgreSQL · MongoDB · MySQL', color: '#8A8C93' },
  { key: 'cache', label: 'Cache & Queue', desc: 'Redis · Jobs · Pub/Sub', color: '#8A8C93' },
  { key: 'cloud', label: 'Cloud & DevOps', desc: 'AWS · Docker · Nginx · PM2 · CI/CD', color: '#FF6B50' },
]

// Tech stack bento
export const techGroups = [
  {
    group: 'Frontend',
    span: 'lg:col-span-2',
    accent: '#FF4B2F',
    items: ['Vue.js', 'Vue 3', 'Quasar', 'Tailwind CSS', 'GSAP', 'Lottie', 'Capacitor'],
  },
  {
    group: 'Backend',
    span: '',
    accent: '#8A8C93',
    items: ['Python', 'Flask', 'Node.js', 'Django', 'REST APIs', 'WebSockets'],
  },
  {
    group: 'Database',
    span: '',
    accent: '#FF4B2F',
    items: ['PostgreSQL', 'MongoDB', 'Redis', 'MySQL'],
  },
  {
    group: 'Data Engineering',
    span: 'lg:col-span-2',
    accent: '#FF6B50',
    items: [
      'Databricks',
      'Apache Spark',
      'Spark SQL',
      'Data Lakehouse',
      'ETL Pipelines',
      'MDM',
      'Data Modeling',
      'Bronze · Silver · Gold',
    ],
  },
  {
    group: 'Cloud & DevOps',
    span: '',
    accent: '#8A8C93',
    items: ['AWS', 'Docker', 'Linux', 'Nginx', 'PM2', 'CI/CD'],
  },
  {
    group: 'Foundations',
    span: '',
    accent: '#FF6B50',
    items: ['System Design', 'SaaS Architecture', 'Blockchain', 'Firebase', 'Git'],
  },
]

export const achievements = [
  { value: 40, suffix: '+', label: 'Production Deployments' },
  { value: 120, suffix: '+', label: 'Modules Built' },
  { value: 8, suffix: '+', label: 'Systems Designed' },
  { value: 15, suffix: '+', label: 'Enterprise Integrations' },
]

// Nodes for the About neural network (label + which projects light up on hover)
export const techNodes = [
  { name: 'Vue.js', related: ['alzain', 'fanztar', 'sensimarketing'] },
  { name: 'Flask', related: ['alzain'] },
  { name: 'PostgreSQL', related: ['alzain', 'sensimarketing'] },
  { name: 'MongoDB', related: ['fanztar'] },
  { name: 'Redis', related: ['alzain', 'sensimarketing'] },
  { name: 'AWS', related: ['alzain', 'sensimarketing'] },
  { name: 'Docker', related: ['alzain', 'bluematter'] },
  { name: 'Databricks', related: ['bluematter'] },
  { name: 'Spark', related: ['bluematter'] },
]

export const navLinks = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'data', label: 'Data' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'stack', label: 'Stack' },
  { id: 'contact', label: 'Contact' },
]
