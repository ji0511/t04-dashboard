
import { supabase } from './supabase'

export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from('t04_daily_readings')
    .select('record_id')
    .limit(1)

  if (error) {
    console.error('Supabase 연결 실패:', error.message)
    return false
  }

  console.log('Supabase 연결 성공!', data)
  return true
}
