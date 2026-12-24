// Everything you might want to extend lives here: statuses, and which stat cards the dashboard shows.
import { fmt, label, money, yes } from '../../../shared/format.js'

export const STATUSES = ['requested', 'dropped_off', 'checked_in', 'diagnosing', 'quote_sent', 'approved', 'in_repair', 'bench_tested', 'ready_for_pickup', 'picked_up', 'declined', 'beyond_repair', 'left_for_parts', 'unclaimed', 'canceled']
export const CLOSED = ['picked_up', 'canceled', 'left_for_parts']

const col = (key, title, render) => ({ key, title, render })

// To add a stat card: create a view in a new Supabase migration, then add one entry here.
// { title, note?, view, order?: [column, ascending], limit?, cols }
export const DASHBOARD_CARDS = [
  { title: 'Waiting longest', view: 'v_stuck_orders', limit: 10, cols: [col('order_code', 'Order'), col('buyer_code', 'Customer'), col('status', 'Status', label), col('days_in_status', 'Days')] },
  { title: 'Unread messages', view: 'v_unread_messages', cols: [col('order_code', 'Order'), col('unread', 'Unread'), col('latest', 'Latest', fmt)] },
  { title: 'Possibly unclaimed', note: 'Uses the number of days set in Settings.', view: 'v_unclaimed_candidates', cols: [col('order_code', 'Order'), col('buyer_code', 'Customer'), col('days_in_status', 'Days waiting')] },
  { title: 'Revenue by month', view: 'v_revenue_monthly', order: ['month', false], limit: 12, cols: [col('month', 'Month'), col('paid_orders', 'Paid orders'), col('revenue', 'Revenue', money)] },
  { title: 'Turnaround', view: 'v_turnaround_monthly', order: ['month', false], limit: 12, cols: [col('month', 'Month'), col('orders', 'Orders'), col('avg_days_to_ready', 'Avg days to ready')] },
  { title: 'Quotes', view: 'v_quote_stats', order: ['month', false], limit: 12, cols: [col('month', 'Month'), col('quotes', 'Quotes'), col('approved', 'Approved'), col('declined', 'Declined'), col('approval_rate_pct', 'Approval %')] },
  { title: 'Most common units', view: 'v_common_units', limit: 10, cols: [col('part_number', 'Part number'), col('units', 'Units')] },
  { title: 'Failure types', view: 'v_failure_types', limit: 10, cols: [col('failure_type', 'Failure'), col('units', 'Units')] },
  { title: 'Biggest customers', view: 'v_buyer_summary', order: ['total_paid', false], limit: 10, cols: [col('buyer_code', 'ID'), col('name', 'Name'), col('business_name', 'Business'), col('orders', 'Orders'), col('total_paid', 'Paid', money), col('repeat_customer', 'Repeat', yes)] },
  { title: 'Warranty returns', view: 'v_warranty_returns', cols: [col('claim_order', 'Claim'), col('original_order', 'Original'), col('claim_failure', 'Failure')] },
  { title: 'Margin per order', view: 'v_order_margin', order: ['order_code', false], limit: 15, cols: [col('order_code', 'Order'), col('quote_amount', 'Quote', money), col('parts_cost', 'Parts', money), col('margin', 'Margin', money)] }
]

// Shop settings form. Add a field here after adding the column in a migration.
export const SETTINGS_FIELDS = [
  { key: 'shop_name', label: 'Shop name', type: 'text' },
  { key: 'warranty_days', label: 'Warranty (days). Counted from pickup and filled into each unit automatically.', type: 'number', min: 1 },
  { key: 'diagnostic_fee', label: 'Diagnostic fee ($)', type: 'number', min: 0, step: '0.01' },
  { key: 'unclaimed_after_days', label: 'Days after contacting the customer before a unit counts as unclaimed', type: 'number', min: 1 },
  { key: 'final_notice_days', label: 'Days after the unclaimed notice before the final notice goes out', type: 'number', min: 1 },
  { key: 'absorb_after_days', label: 'Days after the final notice that the customer is told the unit will be absorbed', type: 'number', min: 1 },
  { key: 'storage_fee', label: 'Storage fee after that ($). Leave blank until you decide.', type: 'number', min: 0, step: '0.01' }
]

// Set to your customer site address (no trailing slash) so printed tag QR codes open the status page.
// Leave blank and the QR code holds just the order ID.
export const CUSTOMER_SITE_URL = import.meta.env.VITE_CUSTOMER_SITE_URL || ''
