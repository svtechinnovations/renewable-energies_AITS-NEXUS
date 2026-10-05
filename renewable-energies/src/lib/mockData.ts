import type { Profile, Company, Product, Sale, DeadStockProduct, Warehouse } from './types'

export const MOCK_WAREHOUSE: Warehouse = {
  id: 'wh-1',
  name: 'Main Warehouse',
  location: 'Primary Location',
  created_at: '2024-01-01T00:00:00Z',
}

export const MOCK_COMPANIES: Company[] = [
  { id: 'co-1', name: 'HM', created_at: '2024-01-01T00:00:00Z' },
  { id: 'co-2', name: 'ORG', created_at: '2024-01-01T00:00:00Z' },
  { id: 'co-3', name: 'Pentair', created_at: '2024-01-01T00:00:00Z' },
]

export const MOCK_PRODUCTS: (Product & { company: Company | null })[] = [
  {
    id: 'p-1', name: 'Solar Panel 300W', company_id: 'co-1', warehouse_id: 'wh-1',
    category: 'Solar System', total_quantity: 50, sold_quantity: 38,
    selling_price: 18000, margin: 3500, is_archived: false,
    created_at: '2024-01-10T00:00:00Z', updated_at: '2024-09-20T00:00:00Z',
    company: { id: 'co-1', name: 'HM', created_at: '2024-01-01T00:00:00Z' },
  },
  {
    id: 'p-2', name: 'RO System 75GPD', company_id: 'co-3', warehouse_id: 'wh-1',
    category: 'RO System', total_quantity: 30, sold_quantity: 12,
    selling_price: 12500, margin: 2200, is_archived: false,
    created_at: '2024-02-01T00:00:00Z', updated_at: '2024-10-01T00:00:00Z',
    company: { id: 'co-3', name: 'Pentair', created_at: '2024-01-01T00:00:00Z' },
  },
  {
    id: 'p-3', name: 'Water Softener WS-100', company_id: 'co-2', warehouse_id: 'wh-1',
    category: 'Water Softener', total_quantity: 20, sold_quantity: 20,
    selling_price: 25000, margin: 5000, is_archived: false,
    created_at: '2024-03-01T00:00:00Z', updated_at: '2024-09-15T00:00:00Z',
    company: { id: 'co-2', name: 'ORG', created_at: '2024-01-01T00:00:00Z' },
  },
  {
    id: 'p-4', name: 'Control Panel CP-5', company_id: 'co-1', warehouse_id: 'wh-1',
    category: 'Control Panel', total_quantity: 15, sold_quantity: 3,
    selling_price: 8500, margin: 1500, is_archived: false,
    created_at: '2024-01-15T00:00:00Z', updated_at: '2024-07-10T00:00:00Z',
    company: { id: 'co-1', name: 'HM', created_at: '2024-01-01T00:00:00Z' },
  },
  {
    id: 'p-5', name: 'Scaler Anti-Scale 2L', company_id: 'co-3', warehouse_id: 'wh-1',
    category: 'Scaler', total_quantity: 100, sold_quantity: 22,
    selling_price: 3200, margin: 600, is_archived: false,
    created_at: '2024-04-01T00:00:00Z', updated_at: '2024-10-02T00:00:00Z',
    company: { id: 'co-3', name: 'Pentair', created_at: '2024-01-01T00:00:00Z' },
  },
  {
    id: 'p-6', name: 'Solar Inverter 5kW', company_id: 'co-2', warehouse_id: 'wh-1',
    category: 'Solar System', total_quantity: 10, sold_quantity: 1,
    selling_price: 45000, margin: 8000, is_archived: false,
    created_at: '2024-02-15T00:00:00Z', updated_at: '2024-05-01T00:00:00Z',
    company: { id: 'co-2', name: 'ORG', created_at: '2024-01-01T00:00:00Z' },
  },
]

const today = new Date()
const daysAgo = (n: number) => {
  const d = new Date(today)
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

export const MOCK_SALES: (Sale & { product: { name: string; selling_price: number } | null; seller: { name: string } | null })[] = [
  {
    id: 's-1', product_id: 'p-1', sold_by: 'worker-1', warehouse_id: 'wh-1',
    customer_name: 'Rahul Sharma', customer_phone: '9876543210',
    quantity_sold: 2, sale_date: daysAgo(1), payment_mode: 'Online',
    total_amount: 36000, created_at: daysAgo(1) + 'T10:00:00Z',
    product: { name: 'Solar Panel 300W', selling_price: 18000 },
    seller: { name: 'Worker 1' },
  },
  {
    id: 's-2', product_id: 'p-2', sold_by: 'worker-2', warehouse_id: 'wh-1',
    customer_name: 'Priya Patel', customer_phone: '9988776655',
    quantity_sold: 1, sale_date: daysAgo(2), payment_mode: 'Cash',
    total_amount: 12500, created_at: daysAgo(2) + 'T11:00:00Z',
    product: { name: 'RO System 75GPD', selling_price: 12500 },
    seller: { name: 'Worker 2' },
  },
  {
    id: 's-3', product_id: 'p-5', sold_by: 'worker-1', warehouse_id: 'wh-1',
    customer_name: 'Amit Verma', customer_phone: '8765432109',
    quantity_sold: 5, sale_date: daysAgo(3), payment_mode: 'Online',
    total_amount: 16000, created_at: daysAgo(3) + 'T09:30:00Z',
    product: { name: 'Scaler Anti-Scale 2L', selling_price: 3200 },
    seller: { name: 'Worker 1' },
  },
  {
    id: 's-4', product_id: 'p-1', sold_by: 'owner-1', warehouse_id: 'wh-1',
    customer_name: 'Sunita Gupta', customer_phone: '7654321098',
    quantity_sold: 3, sale_date: daysAgo(4), payment_mode: 'Cash',
    total_amount: 54000, created_at: daysAgo(4) + 'T14:00:00Z',
    product: { name: 'Solar Panel 300W', selling_price: 18000 },
    seller: { name: 'Owner' },
  },
  {
    id: 's-5', product_id: 'p-2', sold_by: 'worker-2', warehouse_id: 'wh-1',
    customer_name: 'Ravi Kumar', customer_phone: '6543210987',
    quantity_sold: 2, sale_date: daysAgo(5), payment_mode: 'Online',
    total_amount: 25000, created_at: daysAgo(5) + 'T16:00:00Z',
    product: { name: 'RO System 75GPD', selling_price: 12500 },
    seller: { name: 'Worker 2' },
  },
  {
    id: 's-6', product_id: 'p-3', sold_by: 'worker-1', warehouse_id: 'wh-1',
    customer_name: 'Meera Singh', customer_phone: '9123456780',
    quantity_sold: 1, sale_date: daysAgo(6), payment_mode: 'Cash',
    total_amount: 25000, created_at: daysAgo(6) + 'T11:30:00Z',
    product: { name: 'Water Softener WS-100', selling_price: 25000 },
    seller: { name: 'Worker 1' },
  },
  {
    id: 's-7', product_id: 'p-5', sold_by: 'worker-2', warehouse_id: 'wh-1',
    customer_name: 'Deepak Joshi', customer_phone: '8912345670',
    quantity_sold: 10, sale_date: daysAgo(0), payment_mode: 'Online',
    total_amount: 32000, created_at: daysAgo(0) + 'T08:00:00Z',
    product: { name: 'Scaler Anti-Scale 2L', selling_price: 3200 },
    seller: { name: 'Worker 2' },
  },
]

export const MOCK_DEAD_STOCK: DeadStockProduct[] = [
  {
    id: 'p-6', name: 'Solar Inverter 5kW', company_name: 'ORG',
    category: 'Solar System', total_quantity: 10, sold_quantity: 1,
    available_quantity: 9, selling_price: 45000, margin: 8000,
    last_sale_date: daysAgo(150), total_sales_count: 1,
    total_sold_last_90_days: 0, days_since_last_sale: 150,
    risk_score: 90, risk_level: 'Dead Stock', capital_locked: 405000,
  },
  {
    id: 'p-4', name: 'Control Panel CP-5', company_name: 'HM',
    category: 'Control Panel', total_quantity: 15, sold_quantity: 3,
    available_quantity: 12, selling_price: 8500, margin: 1500,
    last_sale_date: daysAgo(75), total_sales_count: 3,
    total_sold_last_90_days: 1, days_since_last_sale: 75,
    risk_score: 70, risk_level: 'At Risk', capital_locked: 102000,
  },
  {
    id: 'p-1', name: 'Solar Panel 300W', company_name: 'HM',
    category: 'Solar System', total_quantity: 50, sold_quantity: 38,
    available_quantity: 12, selling_price: 18000, margin: 3500,
    last_sale_date: daysAgo(35), total_sales_count: 15,
    total_sold_last_90_days: 8, days_since_last_sale: 35,
    risk_score: 40, risk_level: 'Slow Moving', capital_locked: 216000,
  },
  {
    id: 'p-2', name: 'RO System 75GPD', company_name: 'Pentair',
    category: 'RO System', total_quantity: 30, sold_quantity: 12,
    available_quantity: 18, selling_price: 12500, margin: 2200,
    last_sale_date: daysAgo(2), total_sales_count: 12,
    total_sold_last_90_days: 10, days_since_last_sale: 2,
    risk_score: 10, risk_level: 'Healthy', capital_locked: 225000,
  },
  {
    id: 'p-5', name: 'Scaler Anti-Scale 2L', company_name: 'Pentair',
    category: 'Scaler', total_quantity: 100, sold_quantity: 22,
    available_quantity: 78, selling_price: 3200, margin: 600,
    last_sale_date: daysAgo(0), total_sales_count: 22,
    total_sold_last_90_days: 18, days_since_last_sale: 0,
    risk_score: 10, risk_level: 'Healthy', capital_locked: 249600,
  },
]

// Profiles
export const MOCK_PROFILES: Record<string, Profile> = {
  'owner@renewableenergies.com': {
    id: 'owner-1', email: 'owner@renewableenergies.com',
    name: 'Owner', role: 'owner', warehouse_id: 'wh-1',
    created_at: '2024-01-01T00:00:00Z',
  },
  'worker1@renewableenergies.com': {
    id: 'worker-1', email: 'worker1@renewableenergies.com',
    name: 'Worker 1', role: 'worker', warehouse_id: 'wh-1',
    created_at: '2024-01-01T00:00:00Z',
  },
  'worker2@renewableenergies.com': {
    id: 'worker-2', email: 'worker2@renewableenergies.com',
    name: 'Worker 2', role: 'worker', warehouse_id: 'wh-1',
    created_at: '2024-01-01T00:00:00Z',
  },
}

export const MOCK_PASSWORDS: Record<string, string> = {
  'owner@renewableenergies.com': 'Owner@517501',
  'worker1@renewableenergies.com': 'Worker@1',
  'worker2@renewableenergies.com': 'Worker@2',
}
