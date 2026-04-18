import { SupabaseClient } from '@supabase/supabase-js'

const subjectGraph: Record<string, string[]> = {
  'алгебра': ['геометрия', 'мат.сауаттылық', 'математика'],
  'геометрия': ['алгебра', 'мат.сауаттылық', 'математика'],
  'математика': ['алгебра', 'геометрия', 'физика', 'информатика', 'мат.сауаттылық'],
  'физика': ['математика', 'алгебра', 'информатика'],
  'химия': ['биология', 'жаратылыстану'],
  'биология': ['химия', 'жаратылыстану', 'география'],
  'қазақ тілі': ['қазақ әдебиеті'],
  'қазақ әдебиеті': ['қазақ тілі'],
  'орыс тілі': ['орыс әдебиеті'],
  'орыс әдебиеті': ['орыс тілі'],
  'тарих': ['дүниежүзі тарихы', 'құқық негіздері', 'география', 'қазақстан тарихы'],
  'география': ['тарих', 'жаратылыстану', 'биология'],
  "қазақстан тарихы": ['тарих', 'дүниежүзі тарихы', 'құқық негіздері'],
  'ағылшын тілі': [],
  'информатика': ['математика', 'физика']
}

function areSubjectsClose(subj1: string, subj2: string) {
  const s1 = subj1.toLowerCase().trim()
  const s2 = subj2.toLowerCase().trim()
  if (s1 === s2) return true
  
  const adj1 = subjectGraph[s1] || []
  if (adj1.includes(s2)) return true
  
  const adj2 = subjectGraph[s2] || []
  if (adj2.includes(s1)) return true
  
  return false
}

export async function findSubstitutes(supabase: SupabaseClient, missingTeacherId: string, dayOfWeek: string, excludedTeacherIds: string[] = []) {
  // 1. Кто выбыл?
  const { data: missingTeacher, error: err1 } = await supabase
    .from('teachers')
    .select('*')
    .eq('id', missingTeacherId)
    .single()
    
  if (err1 || !missingTeacher) throw new Error("Учитель не найден")

  // 2. Какие у него уроки в этот день?
  const { data: missingLessons } = await supabase
    .from('schedule')
    .select('*')
    .eq('teacher_id', missingTeacherId)
    .eq('day_of_week', dayOfWeek)
    .order('lesson_number', { ascending: true })
  
  if (!missingLessons || missingLessons.length === 0) {
    return { missingTeacher, dayOfWeek, results: [] }
  }

  // 3. Доступные кандидаты (не болеют, не в отпуске)
  const { data: allTeachers } = await supabase
    .from('teachers')
    .select('*')
    .neq('id', missingTeacherId)
    .eq('is_sick', false)
    .eq('is_on_vacation', false)
  
  // Filter out any explicitly excluded teachers (e.g. for multi-teacher simulations)
  const availableTeachers = allTeachers?.filter(t => !excludedTeacherIds.includes(t.id)) || []
  
  // 4. Расписание всех остальных на этот день (для проверки занятости)
  const { data: allSchedule } = await supabase
    .from('schedule')
    .select('*')
    .eq('day_of_week', dayOfWeek)
    
  const resultsByLesson = []

  for (const lesson of missingLessons) {
     const languageNeeded = missingTeacher.teaching_languages || ['kz', 'ru']
     
     let candidates = []
     for (const candidate of availableTeachers) {
         // === ЖЕСТКИЕ ФИЛЬТРЫ ===
         
         // 1. Расписание свободно?
         const isBusy = allSchedule?.some(s => s.teacher_id === candidate.id && s.lesson_number === lesson.lesson_number)
         if (isBusy) continue;
         
         // 2. Подходит ли предмет? (точно или близко)
         const matchExact = candidate.subject?.toLowerCase().trim() === missingTeacher.subject?.toLowerCase().trim()
         const matchClose = areSubjectsClose(candidate.subject || "", missingTeacher.subject || "")
         if (!matchExact && !matchClose) continue;
         
         // 3. Подходит ли язык?
         const canSpeak = candidate.teaching_languages?.some((l: string) => languageNeeded.includes(l))
         if (!canSpeak && candidate.teaching_languages?.length > 0) continue;
         
         // === СОФТ-ФАКТОРЫ ===
         let score = 0
         let reasons: string[] = []
         
         // Квалификация
         if (matchExact) {
             score += 10
             reasons.push(`Совпадает предмет (${candidate.subject})`)
         } else if (matchClose) {
             score += 5
             reasons.push(`Смежный предмет (${candidate.subject})`)
         }
         
         // Локация
         if (candidate.room_floor === missingTeacher.room_floor) {
             score += 8
             reasons.push(`Свой кабинет на том же этаже (${candidate.assigned_room_number})`)
         }
         
         // Нагрузка (уроки сегодня)
         const lessonsToday = allSchedule?.filter(s => s.teacher_id === candidate.id).length || 0
         if (lessonsToday >= 5) {
             score -= 5
             reasons.push(`Перегруз (${lessonsToday} ур. сегодня)`)
         } else if (lessonsToday === 0) {
             score += 2
             reasons.push('Нет уроков сегодня')
         }
         
         // Знакомство с классом
         const knowsClass = candidate.assigned_classes?.includes(lesson.class_name)
         if (knowsClass) {
             score += 3
             reasons.push(`Ведёт у ${lesson.class_name}`)
         }
         
         // Равномерное распределение
         if (candidate.is_substituting) {
             score -= 3
             reasons.push('Уже был на замене на этой неделе')
         }

         candidates.push({
             teacher: candidate,
             score,
             reasons
         })
     }
     
     // Сортируем: высший скор первый
     candidates.sort((a, b) => b.score - a.score)
     
     resultsByLesson.push({
         lesson,
         topCandidates: candidates.slice(0, 3) // TOP 3
     })
  }

  return { missingTeacher, dayOfWeek, results: resultsByLesson }
}
