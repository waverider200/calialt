// All the words on the site live here. Edit this file to change text; no page code needs touching.
// Anything left blank ('') is hidden instead of showing an empty label.

export const SITE = {
  name: 'Calialt',
  phone: '',     // e.g. '555-123-4567'
  email: '',     // contact email
  address: '',   // drop-off address
  hours: ''      // e.g. 'Mon to Sat, 7am to 6pm'
}

// Policy numbers. They appear in the questions below. Change them here (and in admin Settings).
export const POLICY = { warrantyDays: 30, unclaimedDays: 20, storageFee: 15 }

// Where the tag's QR code points: the back office, which opens the repair when staff scan it.
// On GitHub Pages the back office sits at /admin/ next to this site. Set VITE_ADMIN_SITE_URL if it lives somewhere else.
const ADMIN_URL = import.meta.env.VITE_ADMIN_SITE_URL || new URL(import.meta.env.BASE_URL + 'admin/', location.origin).href
export const tagUrl = code => `${ADMIN_URL}${ADMIN_URL.includes('?') ? '&' : '?'}order=${encodeURIComponent(code)}`
export const TAG_WARNING = 'Attach this tag to the alternator before you drop it off. A unit that arrives without its tag cannot be processed.'

export const HERO = {
  eyebrow: 'FARM EQUIPMENT ALTERNATOR REPAIR',
  title: 'Farm equipment down?',
  titleAccent: 'Pull the alternator, we repair it.',
  text: 'Tractors, combines, farm trucks and other farm equipment. Take the alternator off your machine, bring it to our drop location, approve the quote, and follow your repair online.'
}

export const SERVICES = [
  { icon: 'alt', title: 'Alternator repair', text: 'Alternators from tractors, combines and farm trucks, repaired and tested before they go back to you.' },
  { icon: 'bolt', title: 'Regulators and rectifiers', text: 'Voltage regulator and rectifier problems, diagnosed and repaired where it makes sense.' },
  { icon: 'chip', title: 'Alternator electronics', text: 'Diagnosis and repair of the electronics inside the alternator. Not sure what failed? Describe the symptoms and we will find out.' },
  { icon: 'people', title: 'One customer ID', text: 'Use the same customer ID and PIN for every repair, so you can see all your repairs in one place.' }
]

export const HOW = {
  lead: 'You take the alternator off and bring it to us. We never come to your farm. You see every step online.',
  steps: [
    { title: 'Request a repair', text: 'Sign in or create an account, tell us the machine and what it is doing, then print your repair tag.' },
    { title: 'Pull it and bring it in', text: 'You remove the alternator from your machine and bring it to our drop location with the printed tag attached. A unit without its tag cannot be processed. We confirm when it arrives.' },
    { title: 'We open it and quote', text: 'We take it apart, find the problem, and send you a quote. Nothing is repaired until you approve it.' },
    { title: 'Pick it up', text: 'Collect it with your order ID, then put it back on your machine. You see the test result online.' }
  ]
}

export const NO_CHARGE = {
  eyebrow: 'IF IT IS BEYOND REPAIR',
  title: 'No charge to open it up.',
  lead: 'If the alternator has failed badly inside, we do not charge for taking it apart or for finding out what went wrong. Then you choose.',
  options: [
    { title: 'Leave it with us', text: 'We keep it and try to salvage usable parts from it.' },
    { title: 'Pick it up', text: 'Come and collect it. You owe nothing for the teardown or the diagnosis.' }
  ]
}

export const BEFORE = {
  title: 'Before you bring it in',
  lead: 'Three things make the repair faster.',
  items: [
    { title: '1. Remove the alternator', text: 'You pull it off the machine yourself and bring only the alternator. Note the machine make, model and year, and the part number on the alternator label if you can find it.' },
    { title: '2. The symptoms', text: 'Dead battery, dim lights, noise, a warning light, or only fails when it is working hard. The more detail, the better.' },
    { title: '3. Your tag', text: 'Print it after you submit the request and attach it to the unit. It carries your order ID and customer ID.' }
  ]
}

export const FAQ = [
  { q: 'Do you come to my farm or take it off my machine?', a: 'No. You remove the alternator yourself and bring it to our drop location. We never come to your farm.' },
  { q: 'What if it cannot be repaired, or it blew up inside?', a: 'You are not charged for the teardown or the diagnosis. You then decide: leave it with us so we can try to salvage parts, or pick it up.' },
  { q: 'Do I have to pay before you start?', a: 'You approve a quote first. Nothing is repaired until you approve it online.' },
  { q: 'Is there a warranty?', a: `Yes. Every repair is covered for ${POLICY.warrantyDays} days from the day you pick it up. It covers the repair work we did and the parts we replaced. If one of those fails in that time, bring it back and we fix it. It does not cover a failure caused by something else on the machine, such as a bad battery, a worn belt or damaged wiring.` },
  { q: 'What if I lose my tag or PIN?', a: 'Your order is always in your account. If you lose your PIN, contact us and we can issue a new one after confirming who you are. You can change your PIN any time in My details.' },
  { q: 'What if I do not pick it up?', a: `When your repair is done, or you tell us you do not want it repaired, we contact you and the clock starts. You have ${POLICY.unclaimedDays} days from that contact to pick it up. After ${POLICY.unclaimedDays} days a one-time storage fee of $${POLICY.storageFee} is added. We keep trying to reach you. If the unit is still not collected after we have given you written notice, we may treat it as abandoned and sell it or salvage it for parts to cover what is owed. Tell us if you need more time and we will work with you.` }
]

export const STATUS = {
  requested: 'Request received', dropped_off: 'Dropped off', checked_in: 'Checked in', diagnosing: 'Being diagnosed',
  quote_sent: 'Quote ready for your approval', approved: 'Approved, repair queued', in_repair: 'Being repaired',
  bench_tested: 'Repaired and tested', ready_for_pickup: 'Ready for pickup', picked_up: 'Picked up',
  declined: 'Quote declined', beyond_repair: 'Beyond repair, waiting for your decision', left_for_parts: 'Left with us for parts',
  unclaimed: 'Unclaimed', canceled: 'Canceled'
}

export const BUSINESS_TYPES = ['farm', 'dealer', 'shop', 'other']
