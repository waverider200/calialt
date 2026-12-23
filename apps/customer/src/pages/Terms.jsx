import { Link } from 'react-router-dom'
import { NO_CHARGE, POLICY, SITE } from '../content.js'

export default function Terms() {
  document.title = 'Terms | ' + SITE.name
  return (
    <section className="card prose">
      <h1>How repairs, warranty and pickup work</h1>
      <h3>Quotes</h3>
      <p><strong>Drop-off is by appointment only.</strong> This is an anti-theft measure. You book a 20-minute window, and during that window you put the alternator, with its printed tag attached, in the drop trailer. We may not be there to meet you.</p>
      <p><strong>Your repair tag.</strong> Print the tag after you request a repair and attach it to the alternator before you drop it off. A unit that arrives without its tag cannot be processed.</p>
      <p><strong>No bench testing.</strong> We do not bench test repaired alternators, because we do not have a bench tester.</p>
      <p>We open the alternator, find the problem and send you a quote. Nothing is repaired until you approve it online.</p>
      <h3>If it is beyond repair</h3>
      <p>{NO_CHARGE.lead} You can leave it with us so we can try to salvage parts, or pick it up. You owe nothing for the teardown or the diagnosis.</p>
      <h3>Warranty</h3>
      <p>Every repair is covered for {POLICY.warrantyDays} days from the day you pick it up. It covers the repair work we did and the parts we replaced. It does not cover a failure caused by something else on the machine, such as a bad battery, a worn belt or damaged wiring. If a covered part fails in that time, bring it back and we fix it.</p>
      <h3>Picking up your unit</h3>
      <p>When your repair is done, or you tell us you do not want it repaired, we contact you and the clock starts. You have {POLICY.unclaimedDays} days from that contact to pick it up. After {POLICY.unclaimedDays} days a one-time storage fee of ${POLICY.storageFee} is added. We keep trying to reach you. If the unit is still not collected after we have given you written notice, we may treat it as abandoned and sell it or salvage it for parts to cover what is owed.</p>
      <h3>Contact</h3>
      <p>{[SITE.phone, SITE.email].filter(Boolean).join(' · ') || 'Contact details are on the home page.'}</p>
      <p><Link className="btn" to="/account?tab=new">Start a repair</Link></p>
    </section>
  )
}
