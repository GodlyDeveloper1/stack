import { useEffect, useState, type ReactNode } from 'react'
import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import { usePublicClient, useWriteContract, useAccount } from 'wagmi'
import { APP_CHAIN, EXPLORER } from '../lib/chain'
import { short } from '../lib/format'

/** Write a transaction and wait for it, with plain status text. */
export function useTx() {
  const { writeContractAsync } = useWriteContract()
  const client = usePublicClient({ chainId: APP_CHAIN.id })
  const [status, setStatus] = useState<{ kind: 'idle' | 'wallet' | 'pending' | 'done' | 'error'; msg?: string; hash?: string }>({ kind: 'idle' })
  async function send(args: any, labels: { wallet?: string; pending?: string; done?: string } = {}) {
    try {
      setStatus({ kind: 'wallet', msg: labels.wallet ?? 'Confirm in your wallet' })
      const hash = await writeContractAsync({ ...args, chainId: APP_CHAIN.id })
      setStatus({ kind: 'pending', msg: labels.pending ?? 'Waiting for Base to confirm', hash })
      const r = await client!.waitForTransactionReceipt({ hash })
      if (r.status !== 'success') throw new Error('The transaction reverted on-chain.')
      setStatus({ kind: 'done', msg: labels.done ?? 'Done', hash })
      return r
    } catch (e: any) {
      const m = (e?.shortMessage || e?.message || 'Something went wrong').split('\n')[0]
      setStatus({ kind: 'error', msg: m.includes('User rejected') ? 'You cancelled in your wallet. Nothing was sent.' : m })
      throw e
    }
  }
  return { send, status, reset: () => setStatus({ kind: 'idle' }), busy: status.kind === 'wallet' || status.kind === 'pending' }
}

export function TxStatus({ s }: { s: ReturnType<typeof useTx>['status'] }) {
  if (s.kind === 'idle') return null
  const cls = s.kind === 'error' ? 'notice red' : s.kind === 'done' ? 'notice blue' : 'notice'
  return (
    <div className={cls} role="status">
      {s.msg}
      {s.hash && <> · <a className="link" href={`${EXPLORER}/tx/${s.hash}`} target="_blank" rel="noreferrer">view {short(s.hash)}</a></>}
    </div>
  )
}

export function NeedWallet({ children }: { children: ReactNode }) {
  const { isConnected, chainId } = useAccount()
  if (!isConnected || chainId !== APP_CHAIN.id) return null
  return <>{children}</>
}

/** Weighted colour bar for a portfolio mix. */
export function MixBar({ parts }: { parts: { label: string; w: number; color: string }[] }) {
  return (
    <div className="bar" role="img" aria-label={parts.map((p) => `${p.label} ${p.w}%`).join(', ')}>
      {parts.map((p, i) => <div key={i} style={{ width: `${p.w}%`, background: p.color }} title={`${p.label} ${p.w}%`} />)}
    </div>
  )
}

/** Step chart of NAV per share over the public checkpoints. */
export function NavChart({ points, height = 220, invert = false }: { points: { time: number; nav: number }[]; height?: number; invert?: boolean }) {
  const w = 800
  if (points.length < 2) {
    const v = points[0]?.nav ?? 1
    points = [{ time: 0, nav: v }, { time: 1, nav: v }]
  }
  const t0 = points[0].time, t1 = points[points.length - 1].time || 1
  const vals = points.map((p) => p.nav)
  const lo = Math.min(...vals, 1) * 0.995, hi = Math.max(...vals, 1) * 1.005
  const x = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * w
  const y = (v: number) => height - ((v - lo) / (hi - lo)) * height
  let d = `M0 ${y(points[0].nav)}`
  points.forEach((p) => { d += ` H${x(p.time)} V${y(p.nav)}` })
  d += ` H${w}`
  const stroke = invert ? '#C8F169' : '#0B0B0C'
  return (
    <svg viewBox={`0 0 ${w} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Value per share over time">
      <line x1="0" x2={w} y1={y(1)} y2={y(1)} stroke={invert ? '#fff' : '#000'} strokeWidth="1.5" strokeDasharray="6 6" opacity=".5" />
      <motion.path d={d} fill="none" stroke={stroke} strokeWidth="5" initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any} transition={{ duration: 1.2, ease: 'easeOut' }} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Count up a number once it scrolls into view. */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  return (
    <motion.span ref={ref} className="num">
      {seen ? <Counter to={value} format={format} /> : format(value)}
    </motion.span>
  )
}
function Counter({ to, format }: { to: number; format: (n: number) => string }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 1100)
      setV(to * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{format(v)}</>
}

export function Page({ title, intro, color = '', children }: { title: ReactNode; intro?: ReactNode; color?: string; children?: ReactNode }) {
  return (
    <>
      <section className={`slab ${color}`} style={{ borderTop: 0 }}>
        <div className="wrap stackv" style={{ gap: 28 }}>
          <motion.h1 initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .6, ease: [0.2, 0.8, 0.2, 1] }}>{title}</motion.h1>
          {intro && <p className="lead">{intro}</p>}
        </div>
      </section>
      {children}
    </>
  )
}
