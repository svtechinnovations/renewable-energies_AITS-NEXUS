export type Role = 'owner' | 'worker' | 'technician'

export interface Profile {
  id: string
  email: string
  name: string
  role: Role
  warehouse_id: string | null
  created_at: string
}

export interface Warehouse {
  id: string
  name: string
  location: string | null
  created_at: string
}

export interface Company {
  id: string
  name: string
  created_at: string
}

export interface Product {
  id: string
  name: string
  company_id: string | null
  warehouse_id: string | null
  category: string
  total_quantity: number
  sold_quantity: number
  selling_price: number
  margin: number
  is_archived: boolean
  created_at: string
  updated_at: string
  company?: Company
  warehouse?: Warehouse
}

export interface Sale {
  id: string
  product_id: string | null
  sold_by: string | null
  warehouse_id: string | null
  customer_name: string
  customer_phone: string
  customer_address?: string | null
  quantity_sold: number
  sale_date: string
  payment_mode: 'Cash' | 'Online'
  total_amount: number | null
  created_at: string
  product?: Product | { name: string; selling_price?: number } | null
  seller?: Profile | { name: string } | null
  warehouse?: Warehouse | { name: string } | null
}

export interface ServiceJob {
  id: string
  sale_id: string | null
  product_id: string | null
  customer_name: string
  customer_phone: string
  customer_address: string | null
  product_name: string | null
  status: 'Pending' | 'Done'
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Review {
  id: string
  service_job_id: string | null
  customer_name: string
  rating: number
  review_text: string
  is_visible: boolean
  created_at: string
}

export interface DeadStockProduct {
  id: string
  name: string
  company_name: string | null
  category: string
  total_quantity: number
  sold_quantity: number
  available_quantity: number
  selling_price: number
  margin: number
  last_sale_date: string | null
  total_sales_count: number
  total_sold_last_90_days: number
  days_since_last_sale: number
  risk_score: number
  risk_level: 'Healthy' | 'Slow Moving' | 'At Risk' | 'Dead Stock'
  capital_locked: number
}

export interface InventoryItem {
  id: string
  product_id: string
  token: string
  status: 'IN_STOCK' | 'SOLD' | 'INSTALLED'
  sale_id: string | null
  sold_at: string | null
  installed_at: string | null
  created_at: string
  product?: Product | null
}
