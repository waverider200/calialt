// All the words on the site live here. Edit this file to change text; no page code needs touching.
// Anything left blank ('') is hidden instead of showing an empty label.
export const SITE = {
  name: 'Calialt',
  phone: '',     // e.g. '555-123-4567'
  email: '',     // contact email
  address: '',   // drop-off address
  hours: '',     // e.g. 'Mon to Sat, 7am to 6pm'
  area: '',      // e.g. 'Serving customers within 70 miles of Town'
  warranty: '',  // e.g. '12 months on rebuilt units'
  unclaimed: ''  // e.g. 'Units left more than 60 days after we notify you may be sold to cover charges.'
}

export const HERO = {
  eyebrow: 'HEAVY-DUTY ALTERNATOR AND CHARGING-SYSTEM REPAIR',
  title: 'Your alternator back on the machine, tested under load.',
  text: 'We repair alternators and charging electronics for tractors, large trucks and heavy equipment. Request a repair online, drop your unit off, and follow it here.'
}

export const SERVICES = [
  { title: 'Alternator rebuilds', text: 'Full teardown, new bearings and brushes, cleaned housings, and a bench test before it goes back to you. 12 V and 24 V units.' },
  { title: 'Regulators and rectifiers', text: 'Voltage regulator, diode and rectifier-bridge repair or replacement, tested for output.' },
  { title: 'Charging electronics', text: 'Diagnosis and repair of charging-related electronics. Tell us the part number and symptoms and we will tell you if it can be repaired.' },
  { title: 'Fleet and farm accounts', text: 'Save your equipment list, keep every repair in one place, and request approved account terms.' }
]

export const STEPS = [
  { title: 'Request a repair', text: 'Tell us the equipment and what it is doing. Print your repair tag.' },
  { title: 'Drop it off', text: 'Leave it in our secure drop area with the tag attached.' },
  { title: 'We test and quote', text: 'We bench test it and send you a quote. You approve it here before any repair work starts.' },
  { title: 'Pick it up', text: 'Collect it with your order ID. Every unit goes back with its own test sheet.' }
]

export const STATUS = {
  requested: 'Request received', dropped_off: 'Dropped off', checked_in: 'Checked in', diagnosing: 'Being diagnosed',
  quote_sent: 'Quote ready for your approval', approved: 'Approved, repair queued', in_repair: 'Being repaired',
  bench_tested: 'Repaired and tested', ready_for_pickup: 'Ready for pickup', picked_up: 'Picked up',
  declined: 'Quote declined', unclaimed: 'Unclaimed', canceled: 'Canceled'
}

export const BUSINESS_TYPES = ['farm', 'fleet', 'dealer', 'shop', 'other']
