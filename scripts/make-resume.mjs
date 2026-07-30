// Generates a minimal, valid one-page PDF résumé placeholder.
// Run: node scripts/make-resume.mjs
import { writeFileSync } from 'node:fs'

const lines = [
  ['/F1 22 Tf', 0.902, 0.933, 0.965, 70, 760, 'Akash Sudhir Mhatre'],
  ['/F1 12 Tf', 0.22, 0.74, 0.97, 70, 738, 'Full Stack Engineer  |  Pune, India  |  akash.mhatre@incentius.com'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 700, 'Software Development Engineer with 4+ years building enterprise SaaS,'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 684, 'workflow automation, data lakehouses and cloud-native platforms end to end.'],
  ['/F1 14 Tf', 0.902, 0.933, 0.965, 70, 640, 'Core Expertise'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 616, 'Frontend: Vue 3, Quasar, Tailwind CSS, GSAP, Capacitor'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 600, 'Backend: Python, Flask, Node.js, Django, REST, WebSockets'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 584, 'Data: Databricks, Apache Spark, Spark SQL, Lakehouse, ETL, MDM'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 568, 'Cloud/DevOps: AWS, Docker, Nginx, PM2, CI/CD, Linux'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 552, 'Databases: PostgreSQL, MongoDB, Redis, MySQL'],
  ['/F1 14 Tf', 0.902, 0.933, 0.965, 70, 512, 'Selected Projects'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 488, 'Alzain SaaS - route planning, inventory & finance with a workflow engine.'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 472, 'BlueMatter - healthcare data lakehouse (Bronze/Silver/Gold) on Databricks.'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 456, 'Fanztar - web3 creator marketplace with NFT minting & rewards.'],
  ['/F1 11 Tf', 0.62, 0.69, 0.78, 70, 440, 'Sensimarketing - high-volume email campaign platform.'],
  ['/F1 10 Tf', 0.36, 0.42, 0.52, 70, 90, 'This is a placeholder resume. Replace public/Akash-Mhatre-Resume.pdf with your own.'],
]

const esc = (s) => s.replace(/([()\\])/g, '\\$1')
let content = ''
for (const [font, r, g, b, x, y, text] of lines) {
  content += `BT ${font} ${r} ${g} ${b} rg ${x} ${y} Td (${esc(text)}) Tj ET\n`
}
// Dark background rectangle
const stream = `0.02 0.031 0.086 rg 0 0 612 792 re f\n${content}`

const objs = []
objs.push('<< /Type /Catalog /Pages 2 0 R >>')
objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>')
objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')

let pdf = '%PDF-1.4\n'
const offsets = []
objs.forEach((body, i) => {
  offsets.push(pdf.length)
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
})
const xrefStart = pdf.length
pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
offsets.forEach((o) => {
  pdf += String(o).padStart(10, '0') + ' 00000 n \n'
})
pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

writeFileSync(new URL('../public/Akash-Mhatre-Resume.pdf', import.meta.url), pdf, 'latin1')
console.log('Wrote public/Akash-Mhatre-Resume.pdf', pdf.length, 'bytes')
