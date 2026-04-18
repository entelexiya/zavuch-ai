import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

// Хэширование для кэша
function getHash(obj: any): string {
    return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex')
}

type ComplexRuleError = { type: 'complexity' | 'overload' | 'logistics', desc: string } 

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { teacher_id, room_id, class_name, day_of_week, lesson_number, subject_name, action = 'Перенос/Замена' } = body

    if (!teacher_id || !class_name || !day_of_week || !lesson_number) {
        return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }

    const { data: schedule, error: schError } = await supabase
        .from('schedule')
        .select(`*, rooms(room_number), teachers(full_name, subject)`)
        .eq('day_of_week', day_of_week)

    if (schError) {
        console.error("Schedule Fetch Error:", schError)
        return NextResponse.json({ severity: 'critical', summary: 'Ошибка БД', conflicts: [schError.message], solutions: [{ label: 'В', title: 'Всё равно сохранить', description: 'Игнорировать ошибку базы данных', action_type: 'bypass' }] })
    }

    // 1. DETERMINISTIC CHECKS
    const conflicts: string[] = []
    const deterministicSolutions: any[] = []
    
    const teacherConflict = schedule.find(s => s.teacher_id === teacher_id && s.lesson_number === lesson_number)
    const roomConflict = room_id ? schedule.find(s => s.room_id === room_id && s.lesson_number === lesson_number) : null

    if (teacherConflict) {
        conflicts.push(`Учитель ${teacherConflict.teachers?.full_name || 'уже'} ведёт урок ${teacherConflict.class_name} в это время (конфликт учителя)`)
        deterministicSolutions.push({
            label: 'А', title: 'Выбрать другого кандидата', description: 'Вернуться к списку замен и выбрать свободного.', action_type: 'cancel'
        })
    }
    
    if (roomConflict && roomConflict.class_name !== class_name) {
        conflicts.push(`Кабинет ${roomConflict.rooms?.room_number || room_id} занят классом ${roomConflict.class_name} (конфликт кабинета)`)
        deterministicSolutions.push({
            label: 'Б', title: 'Найти свободный кабинет', description: 'Система должна подобрать ближайший свободный кабинет.', action_type: 'reassign_room'
        })
    }

    // Если есть жесткие конфликты, можно сразу возвращать, но проверим всё.
    // 2. COMPLEX & REGULATORY CHECKS (Приказ №130)
    const complexErrors: ComplexRuleError[] = []

    // 2.1 Teacher limits (Max 6 lessons)
    const teacherLessonsCount = schedule.filter(s => s.teacher_id === teacher_id).length
    if (teacherLessonsCount >= 6) {
        complexErrors.push({ type: 'overload', desc: `У учителя переработка (это будет ${teacherLessonsCount + 1}-й урок за день)` })
    }

    // 2.2 Class limits (Max 8 lessons)
    const classLessons = schedule.filter(s => s.class_name === class_name).sort((a,b) => a.lesson_number - b.lesson_number)
    if (classLessons.length >= 8) {
        complexErrors.push({ type: 'overload', desc: `У класса ${class_name} превышен лимит уроков (8+ в день)` })
    }

    // 2.3 Subject complexity and constraints
    let subjectRules = null
    let gradeRules = null
    let isHardSubject = false

    if (subject_name) {
        const [{ data: sData }, { data: gData }] = await Promise.all([
            supabase.from('subjects').select('*').eq('name', subject_name).single(),
            supabase.from('grade_complexity_rules').select('*')
        ])
        
        if (sData) {
            isHardSubject = sData.complexity_level === 'hard'
        }
        
        if (gData && gData.length > 0) {
            // parse class grade (from "7A" get 7)
            const classGradeMatch = class_name.match(/\d+/)
            if (classGradeMatch) {
                const grade = parseInt(classGradeMatch[0], 10)
                // find matching rule
                const matchRule = gData.find((r: any) => {
                    const parts = r.grade_range.split('-')
                    if (parts.length === 2 && grade >= parseInt(parts[0]) && grade <= parseInt(parts[1])) return true
                    if (parts.length === 1 && grade === parseInt(parts[0])) return true
                    return false
                })
                
                if (matchRule && isHardSubject && lesson_number > matchRule.max_hard_lesson_idx) {
                    complexErrors.push({ 
                        type: 'complexity', 
                        desc: `Сложный предмет '${subject_name}' для ${class_name} класса не может быть ${lesson_number}-м уроком (максимум ${matchRule.max_hard_lesson_idx})` 
                    })
                }
            }
        }
    }

    // 2.4 Sequential identical subjects
    const previousLesson1 = classLessons.find(s => s.lesson_number === lesson_number - 1)
    const previousLesson2 = classLessons.find(s => s.lesson_number === lesson_number - 2)
    
    // In our simplified DB, subject is tied to teacher. So we check if it's the exact same teacher (usually implies same subject)
    if (previousLesson1 && previousLesson2) {
        if (previousLesson1.teacher_id === teacher_id && previousLesson2.teacher_id === teacher_id) {
            complexErrors.push({ type: 'complexity', desc: `У класса ${class_name} получается 3 урока подряд с одним преподавателем/предметом` })
        }
    }

    // Aggregate all findings
    complexErrors.forEach(ce => conflicts.push(ce.desc))

    if (conflicts.length === 0) {
        return NextResponse.json({
            severity: 'info',
            summary: 'Конфликтов нет',
            conflicts: [],
            solutions: []
        })
    }

    const hasHardCollisions = !!(teacherConflict || roomConflict)
    let finalSeverity = hasHardCollisions ? 'critical' : 'warning'
    let finalSummary = `Найдено ${conflicts.length} предупреждений`
    let finalSolutions = [...deterministicSolutions]

    // 3. LLM INVOCATION FOR COMPLEX RESOLUTIONS
    if (complexErrors.length > 0) {
        const conflictContextStr = complexErrors.map(c => c.desc).join('; ')
        const hash = getHash({ action, conflictContextStr, day_of_week })
        
        // 3.1 Check Cache
        const { data: cached } = await supabase.from('conflict_solutions_cache').select('resolution_json').eq('conflict_hash', hash).maybeSingle()
        
        if (cached && cached.resolution_json) {
            // Apply cached LLM solutions
            finalSeverity = cached.resolution_json.severity || finalSeverity
            finalSummary = cached.resolution_json.summary || finalSummary
            finalSolutions = [...finalSolutions, ...(cached.resolution_json.solutions?.filter((s:any) => s.action_type !== 'bypass') || [])]
        } else {
            // 3.2 Invoke OpenAI
            try {
                const response = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
                    },
                    body: JSON.stringify({
                        model: 'gpt-4o-mini',
                        response_format: { type: 'json_object' },
                        messages: [
                            { role: 'system', content: `Ти — AI-завуч. Директор вносит изменение в расписание, найдены конфликты сложности/переработки. Предложи 2-3 решения.

ИЗМЕНЕНИЕ: ${action} для класса ${class_name} на ${lesson_number} урок.
КОНФЛИКТЫ: ${conflictContextStr}

Верни JSON:
{
  "severity": "critical|warning|info",
  "summary": "1 короткое предложение",
  "solutions": [
    { "label": "В", "title": "...", "description": "...", "action_type": "reassign_time" }
  ]
}` }
                        ]
                    })
                })
                
                const openaiData = await response.json()
                if (openaiData.choices && openaiData.choices[0].message.content) {
                    const llmRes = JSON.parse(openaiData.choices[0].message.content)
                    
                    // Cache the successful response (non-blocking)
                    Promise.resolve(supabase.from('conflict_solutions_cache').insert({
                        conflict_hash: hash,
                        resolution_json: llmRes
                    })).catch(()=>{})

                    finalSeverity = hasHardCollisions ? 'critical' : (llmRes.severity || finalSeverity)
                    finalSummary = llmRes.summary || finalSummary
                    finalSolutions = [...finalSolutions, ...(llmRes.solutions || [])]
                }
            } catch (err) {
                console.error("OpenAI Fallback Triggered:", err)
                // Fallback deterministic solutions for complexities
                finalSolutions.push({
                    label: 'В', title: 'Перенести на другой день', description: 'Снять урок с расписания', action_type: 'reschedule'
                })
            }
        }
    }

    // В конце всегда добавляем Bypass (если не критическая коллизия)
    if (!hasHardCollisions) {
        finalSolutions.push({
            label: 'В', title: 'Всё равно сохранить', description: 'Проигнорировать предупреждения и назначить (не рекомендуется).', action_type: 'bypass'
        })
    }
    
    // Кнопка Отмены всегда должна быть вариантом
    finalSolutions.push({
        label: 'Г', title: 'Отменить изменение', description: 'Закрыть и не сохранять.', action_type: 'cancel'
    })

    // Переименовываем labels по порядку (А, Б, В, Г...)
    const labels = ['А', 'Б', 'В', 'Г', 'Д', 'Е']
    finalSolutions.forEach((s, idx) => {
        s.label = labels[idx] || '?'
    })

    return NextResponse.json({
        severity: finalSeverity,
        summary: finalSummary,
        conflicts,
        solutions: finalSolutions
    })

  } catch (error: any) {
    console.error("Validate API Error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
