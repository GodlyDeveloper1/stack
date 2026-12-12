import { Link } from 'react-router-dom'
import { Page } from '../components/UI'
import { Reveal } from '../components/Motion'
import { FAQ, FEES } from '../lib/content'
import { TopPortfolios } from './Home'

export function Investors() {
  return (
    <Page color="on-yellow" title="Copy a portfolio you can check." intro="Stack lets you invest in a curator's whole portfolio of tokenized US stocks with one deposit, from anywhere Coinbase tokenized stocks are available.">
      <section className="slab">
        <div className="wrap grid g3 cells">
          <div className="stackv"><h3>Look at what they hold, not what they say</h3><p>Every portfolio shows its exact stocks and weights, the curator's own stake in it, and a value-per-share record written on-chain since day one.</p></div>
          <div className="stackv"><h3>One deposit buys everything</h3><p>Put in USDC once. The portfolio contract buys every stock at the curator's weights in the same transaction. Minimum $1.</p></div>
          <div className="stackv"><h3>Withdraw whenever you want</h3><p>Sell your slice back to USDC at any time, in one transaction. Nobody, including Stack, can pause it.</p></div>
          <div className="stackv"><h3>Warned before any change</h3><p>A curator who wants to change the mix has to announce it on-chain first. You see it on the portfolio page and can leave before it runs.</p></div>
          <div className="stackv"><h3>Pay only when you win</h3><p>The curator's fee comes from your profit above your high-water mark, only when you withdraw. No profit, no fee, no yearly charge.</p></div>
          <div className="stackv"><h3>Receipts for everything</h3><p>Every deposit and withdrawal gets a receipt with the price you got and any fee, linked to the transaction on Base.</p></div>
        </div>
      </section>
      <section className="slab on-ink">
        <div className="wrap stackv" style={{ gap: 32 }}>
          <h2>What to check before you invest</h2>
          <div className="grid g3" style={{ gap: 28 }}>
            <div className="stackv"><span className="big-num">%</span><h4>Curator's own stake</h4><p>How much of the portfolio belongs to the person running it. Higher means they feel your losses too.</p></div>
            <div className="stackv"><span className="big-num">↗</span><h4>Track record length</h4><p>A month of good numbers is luck. Look at how long the record runs and how it behaved when markets fell.</p></div>
            <div className="stackv"><span className="big-num">⚑</span><h4>Pending changes</h4><p>A yellow banner means the curator has announced a new mix. Read it before you put money in.</p></div>
          </div>
        </div>
      </section>
      <section className="slab"><div className="wrap stackv" style={{ gap: 32 }}><h2>Top portfolios now</h2><TopPortfolios /><div className="row"><Link className="btn yellow" to="/try">Try it with test money</Link><Link className="btn ghost" to="/app/explore">Browse all portfolios</Link></div></div></section>
    </Page>
  )
}

export function Curators() {
  return (
    <Page color="on-ink" title="Get paid for picking well." intro="Publish your portfolio of tokenized stocks, invest in it yourself, and earn a share of every dollar of profit you make for the people who copy you.">
      <section className="slab">
        <div className="wrap grid g2" style={{ gap: 56 }}>
          <div className="stackv steps">
            <h2>Publishing takes five minutes</h2>
            {[
              ['Pick 2 to 8 stocks', 'Choose from the Coinbase tokenized stocks listed on Base and set a weight for each, at least 5%.'],
              ['Write one paragraph', 'Say what the portfolio is for. Investors read this before they put money in.'],
              ['Set your fee', `Anything from 0% to ${FEES.perfMax}% of profit. You earn it only on gains above each investor's high-water mark.`],
              ['Invest your own money', `Seed it with at least $${FEES.minSeed}. It is locked for ${FEES.lockDays} days and is what makes your record believable.`],
              ['Share the link', 'Your portfolio gets a public page and a spot on the leaderboard. Post it on X, in your group chat or your newsletter.'],
            ].map(([t, d], i) => (
              <div className="step" key={t}><span className="n">{i + 1}</span><div><h4>{t}</h4><p className="muted">{d}</p></div></div>
            ))}
            <div style={{ marginTop: 20 }}><Link className="btn yellow" to="/app/create">Publish a portfolio</Link></div>
          </div>
          <div className="stackv" style={{ gap: 24 }}>
            <div className="card on-blue" style={{ background: 'var(--ink)', color: '#fff', padding: 36 }}>
              <h3>What you earn</h3>
              <p style={{ marginTop: 12 }}>Say 200 people invest $500 each, $100,000 in total, and the portfolio gains 15% in a year. That is $15,000 of profit. With a 20% fee, $3,000 is paid when they withdraw. You keep {100 - FEES.stackShare}%, which is $2,400. Stack keeps {FEES.stackShare}%.</p>
            </div>
            <div className="card" style={{ padding: 36 }}>
              <h3>What you can't do</h3>
              <ul style={{ paddingLeft: 20, margin: '12px 0 0' }}>
                <li>Touch investor money. You can only change the mix.</li>
                <li>Change the mix without notice. Changes wait out a public delay.</li>
                <li>Raise your fee. It is fixed when you publish.</li>
                <li>Quietly sell your stake. Pulling out more than half closes the portfolio and flags it.</li>
              </ul>
            </div>
            <div className="card" style={{ padding: 36, background: 'var(--yellow)' }}>
              <h3>Your record is portable</h3>
              <p style={{ marginTop: 12 }}>Your value-per-share history lives on Base under your address. Any app, agent or person can read it without asking us.</p>
            </div>
          </div>
        </div>
      </section>
    </Page>
  )
}

export function Security() {
  const rows = [
    ['Investors can always withdraw', 'withdraw() has no pause switch and no allow-list. It sells your exact share of every holding and pays you in the same transaction.'],
    ['No admin access to funds', 'Neither StackFactory nor StackVault has a function that lets Stack or anyone else move investor assets.'],
    ['Rebalances wait out a notice period', 'queueRebalance() records the new mix and an earliest run time on-chain. executeRebalance() fails before that time.'],
    ['Curator stake is locked', 'The curator cannot withdraw their seed for 7 days. After that, falling below half of it flags the portfolio and blocks new deposits.'],
    ['Fees can only come from profit', 'The fee is computed from each investor\'s own high-water mark at the moment they withdraw, capped at 30% of the gain, and fixed at publish time.'],
    ['Mix rules are checked by the contract', '2 to 8 listed stocks, at least 5% each, weights adding up to exactly 100%, no duplicates.'],
    ['Reentrancy guarded', 'deposit, withdraw and executeRebalance are protected against reentrant calls.'],
    ['Open source and tested', 'Contracts and tests are public. The test suite covers fees, high-water marks, locks, exits and the rebalance delay.'],
  ]
  return (
    <Page color="on-blue" title="Security, in plain words." intro="What the contracts let people do, and what they make impossible.">
      <section className="slab">
        <div className="wrap">
          <table className="table">
            <thead><tr><th style={{ width: '34%' }}>Rule</th><th>How it is enforced</th></tr></thead>
            <tbody>{rows.map(([a, b]) => <tr key={a}><td><h4>{a}</h4></td><td>{b}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="slab on-yellow">
        <div className="wrap grid g2" style={{ gap: 48 }}>
          <h2>Risks we can't code away</h2>
          <div className="stackv">
            <p><b>Stock prices fall.</b> A portfolio can lose money. Past performance does not tell you what happens next.</p>
            <p><b>Prices off-hours.</b> Chainlink NAV feeds for tokenized stocks update while US markets are open. Trades on weekends can happen at prices that move when markets reopen.</p>
            <p><b>Smart contract risk.</b> The code is tested but has not had an external audit yet. Mainnet launch is gated on one.</p>
            <p><b>Issuer and access.</b> Coinbase tokenized stocks are offered only outside the US and can block sanctioned addresses. Check that they are available where you live.</p>
            <p><b>This testnet version</b> uses stand-in tokens with no value and a test market priced from mainnet feeds. It is for trying the product, not investing.</p>
          </div>
        </div>
      </section>
    </Page>
  )
}

export function Pricing() {
  return (
    <Page title="Pay when you profit. That's it." intro="No subscription, no yearly management fee, no deposit or withdrawal fee.">
      <section className="slab">
        <div className="wrap grid g3 cells">
          <div className="stackv on-yellow" style={{ background: 'var(--yellow)' }}><h3>Investors</h3><span className="big-num">$0</span><p>to deposit, hold or withdraw. If you withdraw with a gain above your high-water mark, the curator's fee comes out of that gain.</p></div>
          <div className="stackv"><h3>Curators</h3><span className="big-num">0–{FEES.perfMax}%</span><p>of investors' profit, set by you when you publish and fixed after. You keep {100 - FEES.stackShare}% of every fee.</p></div>
          <div className="stackv on-blue" style={{ background: 'var(--ink)', color: '#fff' }}><h3>Stack</h3><span className="big-num">{FEES.stackShare}%</span><p>of curator fees, and nothing else. We earn only when investors and curators both win.</p></div>
        </div>
        <div className="wrap" style={{ marginTop: 40 }}>
          <p className="muted">Each trade inside a portfolio pays the market's swap fee (0.10% on the test market; on mainnet whatever the Aerodrome pool charges) and Base network fees, which are usually under a cent.</p>
        </div>
      </section>
      <section className="slab on-ink">
        <div className="wrap stackv" style={{ gap: 24 }}>
          <h2>Why no management fee?</h2>
          <p className="lead">A yearly fee pays the curator whether you win or lose, so the safest move for them is to gather money and do nothing. Charging only on profit, above a high-water mark, means the curator is paid to make you money and never paid twice for the same gain.</p>
        </div>
      </section>
    </Page>
  )
}

export function Faq() {
  return (
    <Page color="on-yellow" title="Questions, answered.">
      <section className="slab"><div className="wrap">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><div><p>{f.a}</p></div></details>)}</div></section>
    </Page>
  )
}

export function About() {
  return (
    <Page color="on-red" title="We're building the index fund for everyone else." intro="Stack is made by Diaguren Labs, a software company in Lagos, Nigeria.">
      <section className="slab">
        <div className="wrap grid g2" style={{ gap: 56 }}>
          <Reveal><h2>Why we started</h2></Reveal>
          <div className="stackv">
            <p className="lead">Most people in the world can't open a US brokerage account easily, but plenty of them know which companies they believe in. Tokenized stocks on Base finally put those companies in a normal wallet. We want a good portfolio to be as easy to buy as a single token, and a good investor to be paid fairly for sharing theirs.</p>
            <p>Stack is non-custodial software. We don't hold anyone's money, we don't give investment advice, and we don't pick the stocks. Curators do, with their own money in.</p>
            <p><b>Founder:</b> Oladokun Olumide, lead developer at Diaguren Labs (RC 9187158).<br /><b>Contact:</b> <a className="link" href="mailto:godlydeveloper1@gmail.com">godlydeveloper1@gmail.com</a><br /><b>X:</b> <a className="link" href="https://x.com/DiagurenDev">@DiagurenDev</a> · <b>GitHub:</b> <a className="link" href="https://github.com/GodlyDeveloper1/stack">GodlyDeveloper1/stack</a></p>
          </div>
        </div>
      </section>
      <section className="slab on-yellow">
        <div className="wrap stackv" style={{ gap: 24 }}>
          <h2>Where we are</h2>
          <div className="steps">
            {[
              ['Now', 'Live on Base Sepolia with stand-in tokens priced from mainnet Chainlink NAV feeds.', true],
              ['Next', 'External audit of StackVault and StackFactory, Aerodrome execution adapter with NAV checks, gas covered for investors through a Base paymaster.', false],
              ['Q1 2027', 'Mainnet launch with Coinbase tokenized stocks, curators publishing from X through Bankr.', false],
            ].map(([t, d, done], i) => (
              <div className={`step ${done ? 'done' : ''}`} key={String(t)}><span className="n">{i + 1}</span><div><h4>{t}</h4><p className="muted">{d}</p></div></div>
            ))}
          </div>
        </div>
      </section>
    </Page>
  )
}

export function Terms() {
  return (
    <Page title="Terms of use" intro="Last updated 9 December 2026.">
      <section className="slab"><div className="wrap stackv" style={{ gap: 20 }}>
        <p><b>1. What Stack is.</b> Stack is software made by Diaguren Labs (“we”) that lets you interact with smart contracts on the Base network. We do not hold your assets, execute trades on your behalf, or give investment, legal or tax advice.</p>
        <p><b>2. Who can use it.</b> You must be at least 18, not a US person, not resident in a country or region subject to OFAC sanctions, and permitted under your local law to hold tokenized securities. Coinbase tokenized stocks are offered under Regulation S only to persons in eligible jurisdictions outside the United States.</p>
        <p><b>3. Curators.</b> Curators are independent users. A portfolio is not a recommendation by us. Curators must not misrepresent their identity, their record, or any relationship with Base, Coinbase or listed companies.</p>
        <p><b>4. Risk.</b> Stock prices can fall and you can lose money. Smart contracts can contain bugs. Blockchain transactions are final. You are responsible for your wallet and keys.</p>
        <p><b>5. Testnet.</b> The current app runs on Base Sepolia. Test tokens have no value, are not securities, and confer no rights in any company.</p>
        <p><b>6. Fees.</b> Fees are set out on the pricing page and enforced by the contracts. We may change fees for portfolios published in the future, never for existing ones.</p>
        <p><b>7. No warranty.</b> The software is provided as is. To the extent the law allows, we are not liable for losses from using it.</p>
        <p><b>8. Contact.</b> godlydeveloper1@gmail.com · No. 1, Cool Palace, Agemowo, Lagos State, Nigeria.</p>
      </div></section>
    </Page>
  )
}

export function Privacy() {
  return (
    <Page title="Privacy" intro="Short version: we don't ask who you are, and we don't run trackers.">
      <section className="slab"><div className="wrap stackv" style={{ gap: 20 }}>
        <p><b>No accounts.</b> You sign in by connecting a wallet. We don't collect your name, email or phone number.</p>
        <p><b>Public by design.</b> Your wallet address, deposits, withdrawals and receipts are recorded on the Base blockchain, which anyone can read. Curator handles you choose to publish are stored on-chain too.</p>
        <p><b>No trackers.</b> The site has no analytics, ads or third-party tracking scripts. Fonts load from Google Fonts. Blockchain reads go to public Base RPC endpoints, which see your IP address like any website you visit.</p>
        <p><b>Local storage.</b> We store small settings in your browser, such as your progress through the 3-minute tour. Clearing your browser data removes them.</p>
        <p><b>Contact.</b> Questions go to godlydeveloper1@gmail.com.</p>
      </div></section>
    </Page>
  )
}
