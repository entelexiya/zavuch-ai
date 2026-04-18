import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { findSubstitutes } from './src/lib/substitution.js' // We'll map typescript execution

dotenv.config()

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

async function run() {
  console.log("🔍 Ищем первого попавшегося учителя с расписанием...")
  const { data: schedule } = await supabase.from('schedule').select('teacher_id, day_of_week').limit(10)
  
  if (!schedule || schedule.length === 0) {
      return console.log("База данных расписания пуста!")
  }
  
  const target = schedule[0]
  console.log(`👨‍🏫 Учитель: ${target.teacher_id}, День: ${target.day_of_week}`)
  console.log("⚙️ Запуск алгоритма Smart Substitution...\n" + "=".repeat(40))

  const start = Date.now()
  const result = await findSubstitutes(supabase, target.teacher_id, target.day_of_week)
  
  console.log(`🕒 Время выполнения: ${Date.now() - start}ms\n`)
  console.log(`🏫 Выбыл: ${result.missingTeacher.full_name} (${result.missingTeacher.subject}) - Этаж: ${result.missingTeacher.room_floor}`)
  console.log(`📅 День: ${result.dayOfWeek}\n`)

  for (const r of result.results) {
      console.log(`🎓 Урок ${r.lesson.lesson_number}: ${r.lesson.class_name}`)
      if (r.topCandidates.length === 0) {
          console.log(`   ❌ НЕТ ПОДХОДЯЩИХ КАНДИДАТОВ (никто не прошёл жёсткие фильтры!)`)
      } else {
          r.topCandidates.forEach((c: any, index: number) => {
             console.log(`   ${index+1}. ${c.teacher.full_name} [Счет: ${c.score}]`)
             console.log(`      ✓ ${c.reasons.join(', ')}`)
          })
      }
      console.log('-'.repeat(40))
  }
}

run()
