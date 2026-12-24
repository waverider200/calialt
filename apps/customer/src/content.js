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
export const POLICY = { warrantyDays: 30, unclaimedDays: 20, storageFee: 15, windowMinutes: 20 }

// What happens next, in plain words, for each status. ACTION_STATUSES are the ones where the customer has something to do.
export const NEXT = {
  requested: 'Book a drop-off time, put the tagged alternator in the trailer, then press "I dropped it off".',
  dropped_off: 'We have it. We will check it in and find the problem next.',
  checked_in: 'We checked it in. Finding the problem is next.',
  diagnosing: 'We are finding the problem. Your quote will appear here.',
  quote_sent: 'Your quote is ready. Open it to approve or decline.',
  approved: 'Approved. Your repair is in line.',
  in_repair: 'We are repairing it now.',
  bench_tested: 'Repaired. We will mark it ready for pickup.',
  ready_for_pickup: 'It is ready. Book a time to pick it up.',
  picked_up: 'Picked up. Your warranty runs from the pickup day.',
  declined: 'You declined the quote. Choose to pick up your alternator and book a time. Opening and assessing it was free.',
  beyond_repair: 'We could not repair it. Choose to pick it up or leave it with us. There is no charge for opening it or assessing it.',
  left_for_parts: 'You left it with us for parts. Nothing more to do.',
  unclaimed: 'Your alternator was not picked up in time. Book a pickup time now or message us. If no action is taken, it will be absorbed by Calialt.',
  canceled: 'This repair was canceled.'
}
export const ACTION_STATUSES = ['requested', 'quote_sent', 'beyond_repair', 'declined', 'ready_for_pickup', 'unclaimed']

// Where the tag's QR code points: the back office, which opens the repair when staff scan it.
// On GitHub Pages the back office sits at /admin/ next to this site. Set VITE_ADMIN_SITE_URL if it lives somewhere else.
const ADMIN_URL = import.meta.env.VITE_ADMIN_SITE_URL || new URL(import.meta.env.BASE_URL + 'admin/', location.origin).href
export const tagUrl = code => `${ADMIN_URL}${ADMIN_URL.includes('?') ? '&' : '?'}order=${encodeURIComponent(code)}`
export const TAG_WARNING = 'Attach this tag to the alternator before you drop it off. We may not meet you at drop-off, so the tag is how we know whose it is. A unit that arrives without its tag cannot be processed.'

export const APPOINTMENT = 'Drop-off is by appointment only, as an anti-theft measure. You book a 20-minute window. During your window, put the alternator, with its printed tag attached, in the drop trailer. We may not be there to meet you.'
export const NO_BENCH = 'We do not bench test repaired alternators, because we do not have a bench tester.'

export const HERO = {
  eyebrow: 'FARM EQUIPMENT ALTERNATOR REPAIR',
  title: 'Calialt.',
  titleAccent: 'Alternator repair for farm equipment.',
  text: 'You take the alternator off your machine and drop it off by appointment. We find the problem, send you a quote, and repair it once you approve. Follow every step online.'
}

export const SERVICES = [
  { icon: 'alt', title: 'Alternator repair', text: 'Alternators from tractors, combines and farm trucks, repaired and returned to you. We do not bench test.' },
  { icon: 'bolt', title: 'Regulators and rectifiers', text: 'Voltage regulator and rectifier problems, diagnosed and repaired where it makes sense.' },
  { icon: 'chip', title: 'Alternator electronics', text: 'Diagnosis and repair of the electronics inside the alternator. Not sure what failed? Describe the symptoms and we will find out.' },
  { icon: 'people', title: 'One customer ID', text: 'Use the same customer ID and PIN for every repair, so you can see all your repairs in one place.' }
]

export const HOW = {
  lead: 'You take the alternator off and bring it to us. We never come to your farm. You see every step online.',
  steps: [
    { title: 'Request a repair', text: 'Sign in or create an account, tell us the machine and what it is doing, then print your repair tag.' },
    { title: 'Book a time and bring it in', text: 'Drop-off is by appointment only, as an anti-theft measure. Pick a 20-minute drop-off time in your account. You remove the alternator from your machine and, during your window, put it in the drop trailer with the printed tag attached. We may not be there to meet you. A unit without its tag cannot be processed. You then press "I dropped it off" and take a photo. We confirm here when it arrives.' },
    { title: 'We open it and quote', text: 'We take it apart, find the problem, and send you a quote. Nothing is repaired until you approve it.' },
    { title: 'Pick it up', text: 'Collect it with your order ID, then put it back on your machine. We do not bench test repaired alternators, because we do not have a bench tester.' }
  ]
}

export const NO_CHARGE = {
  eyebrow: 'IF IT IS BEYOND REPAIR',
  title: 'No charge to open it up.',
  lead: 'We never charge for opening your alternator or assessing it. If it has failed badly inside, you pay nothing for taking it apart or finding out what went wrong. Then you choose.',
  options: [
    { title: 'Leave it with us', text: 'We keep it and try to salvage usable parts from it.' },
    { title: 'Pick it up', text: 'Come and collect it. You owe nothing for opening it or assessing it.' }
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

export const INFO_URL = import.meta.env.BASE_URL + 'info/'

export const FAQ = [
  { q: 'Do I need an appointment to drop it off?', a: 'Yes. Drop-off is by appointment only, as an anti-theft measure. You book a 20-minute window and put the tagged alternator in our drop trailer.', more: 'drop-off' },
  { q: 'Do you bench test the alternator after repair?', a: 'No. We do not have a bench tester, so we do not bench test repaired alternators.', more: 'testing' },
  { q: 'Do you come to my farm or take it off my machine?', a: 'No. You remove the alternator yourself and bring it to our drop location.', more: 'drop-off' },
  { q: 'What if it cannot be repaired, or it blew up inside?', a: 'You are not charged for opening it or assessing it. You decide: leave it with us for parts, or pick it up.', more: 'beyond-repair' },
  { q: 'Do I have to pay before you start?', a: 'You approve a quote first. Nothing is repaired until you approve it online.', more: 'quotes' },
  { q: 'Is there a warranty?', a: `Yes. ${POLICY.warrantyDays} days from pickup, covering our repair work and the parts we replaced.`, more: 'warranty' },
  { q: 'What if I lose my tag or PIN?', a: 'Your order is always in your account. If you lose your PIN, contact us and we can issue a new one.', more: 'account' },
  { q: 'What if I do not pick it up?', a: `${POLICY.unclaimedDays} days after we contact you, a one-time $${POLICY.storageFee} storage fee applies.`, more: 'unclaimed' }
]

export const STATUS = {
  requested: 'Request received', dropped_off: 'Dropped off', checked_in: 'Checked in', diagnosing: 'Being diagnosed',
  quote_sent: 'Quote ready for your approval', approved: 'Approved, repair queued', in_repair: 'Being repaired',
  bench_tested: 'Repaired', ready_for_pickup: 'Ready for pickup', picked_up: 'Picked up',
  declined: 'Quote declined', beyond_repair: 'Beyond repair, waiting for your decision', left_for_parts: 'Left with us for parts',
  unclaimed: 'Unclaimed', canceled: 'Canceled'
}

export const BUSINESS_TYPES = ['farm', 'dealer', 'shop', 'other']
