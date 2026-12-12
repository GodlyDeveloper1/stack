import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'framer-motion'
import { useRef } from 'react'
import { COLORS } from '../lib/stocks'

const HERO = [
  { t: 'NVDAc', w: 40, c: COLORS.blue, fg: '#0B0B0C' },
  { t: 'AAPLc', w: 25, c: COLORS.red, fg: '#fff' },
  { t: 'GOOGLc', w: 20, c: COLORS.yellow, fg: '#000' },
  { t: 'TSLAc', w: 15, c: COLORS.paper, fg: '#000' },
]
const NEXT = [35, 20, 20, 25] // the curator's announced rebalance, played on scroll

/** The hero's one big moment: a portfolio drops in as a stack of blocks, then rebalances as you scroll. */
export function HeroStack() {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const k = useTransform(scrollY, [0, 420], [0, 1])
  return (
    <div className="blocks">
      {HERO.map((b, i) => (
        <HeroBlock key={b.t} b={b} i={i} k={k} next={NEXT[i]} reduce={!!reduce} />
      ))}
      <motion.div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', padding: 22 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
        <div className="stackv" style={{ gap: 6 }}>
          <span className="pill yellow">Sample portfolio “AI builders”</span>
          <span className="small muted">One deposit, four stocks. The curator invests first.</span>
        </div>
      </motion.div>
    </div>
  )
}

function HeroBlock({ b, i, k, next, reduce }: { b: typeof HERO[0]; i: number; k: MotionValue<number>; next: number; reduce: boolean }) {
  const grow = useTransform(k, [0, 1], [b.w, next])
  const label = useTransform(grow, (v) => `${Math.round(v)}%`)
  const flex = useTransform(grow, (v) => `${v} 0 0`)
  return (
    <motion.div
      className="block"
      style={{ background: b.c, color: b.fg, flex }}
      initial={reduce ? false : { y: -900, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 15, delay: 0.25 + i * 0.22 }}
    >
      <span>{b.t}</span>
      <motion.span className="w">{label}</motion.span>
    </motion.div>
  )
}

const SPLIT = [
  { t: 'NVDAc', w: 0.4, c: COLORS.blue, fg: '#0B0B0C' },
  { t: 'AAPLc', w: 0.25, c: COLORS.red, fg: '#fff' },
  { t: 'GOOGLc', w: 0.2, c: COLORS.yellow, fg: '#000' },
  { t: 'TSLAc', w: 0.15, c: COLORS.ink, fg: '#fff' },
]

/** Scroll-driven explainer: a single deposit block splits into the stocks it buys. */
export function DepositSplit() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const split = useTransform(scrollYProgress, [0.15, 0.55], [0, 1])
  const s1 = useTransform(scrollYProgress, [0, 0.12, 0.3, 0.38], [1, 1, 1, 0.25])
  const s2 = useTransform(scrollYProgress, [0.3, 0.38, 0.62, 0.7], [0.25, 1, 1, 0.25])
  const s3 = useTransform(scrollYProgress, [0.62, 0.7, 1], [0.25, 1, 1])
  return (
    <section ref={ref} style={{ height: '300vh', borderTop: 'var(--rule)' }} aria-label="How a deposit works">
      <div style={{ position: 'sticky', top: 76, height: 'calc(100vh - 76px)', display: 'grid', gridTemplateColumns: '1fr 1fr' }} className="split-grid">
        <div className="wrap stackv" style={{ justifyContent: 'center', gap: 32, padding: 'var(--gut)', borderRight: 'var(--rule)' }}>
          <h2>How it works</h2>
          <motion.div style={{ opacity: s1 }} className="step"><span className="n">1</span><div><h3>You deposit once</h3><p className="muted">Pick a portfolio and put in USDC. $10 or $10,000, it is one confirmation in your wallet.</p></div></motion.div>
          <motion.div style={{ opacity: s2 }} className="step"><span className="n">2</span><div><h3>Every stock is bought for you</h3><p className="muted">The portfolio contract splits your money by the curator's weights and buys each tokenized stock in the same transaction.</p></div></motion.div>
          <motion.div style={{ opacity: s3 }} className="step"><span className="n">3</span><div><h3>You own a slice, and can leave any time</h3><p className="muted">Your shares are recorded on Base. Withdraw whenever you want and get USDC back the same minute.</p></div></motion.div>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
          {SPLIT.map((b, i) => <SplitBlock key={b.t} b={b} i={i} p={split} />)}
        </div>
      </div>
      <style>{`@media (max-width: 860px){ .split-grid{ grid-template-columns: 1fr !important; grid-template-rows: auto 1fr; } .split-grid > div:first-child{ border-right:0 !important; border-bottom: var(--rule);} }`}</style>
    </section>
  )
}

function SplitBlock({ b, i, p }: { b: typeof SPLIT[0]; i: number; p: MotionValue<number> }) {
  const flex = useTransform(p, (v) => `${0.25 + (b.w - 0.25) * v} 0 0`)
  const bg = useTransform(p, [0, 0.35], [COLORS.ink, b.c])
  const fg = useTransform(p, [0, 0.35], ['#fff', b.fg])
  const border = useTransform(p, [0, 0.3], ['0px solid #161618', '6px solid #161618'])
  const amount = useTransform(p, (v) => (v < 0.3 ? (i === 0 ? '$1,000 USDC' : '') : `$${Math.round(1000 * b.w).toLocaleString()} of ${b.t}`))
  const w = useTransform(p, (v) => (v < 0.3 ? '' : `${Math.round(b.w * 100)}%`))
  return (
    <motion.div style={{ flex, background: bg, color: fg, borderTop: i ? border : '0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', padding: '16px 24px', fontWeight: 500, fontSize: 'clamp(22px,2.6vw,38px)', letterSpacing: '-0.04em' }}>
      <motion.span>{amount}</motion.span>
      <motion.span style={{ fontWeight: 200 }}>{w}</motion.span>
    </motion.div>
  )
}

/** Generic one-time reveal used sparingly on big statements. */
export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ y: 56 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </motion.div>
  )
}
