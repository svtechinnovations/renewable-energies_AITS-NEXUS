import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export const revalidate = 30 // Cache for 30s

export async function GET() {
  try {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, selling_price, total_quantity, sold_quantity, is_archived, company:companies(name)')
      .eq('is_archived', false)
      .order('name')

    if (error) {
      console.error('Error fetching products for customer:', error)
      return NextResponse.json({ products: [], error: error.message }, { status: 500 })
    }

    return NextResponse.json({ products: data ?? [] })
  } catch (err: any) {
    console.error('API products error:', err)
    return NextResponse.json({ products: [], error: err.message }, { status: 500 })
  }
}
