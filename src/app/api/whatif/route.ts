import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { findSubstitutes } from '@/lib/substitution';

export async function POST(request: Request) {
  try {
    const { disabled_teachers, day } = await request.json();

    if (!disabled_teachers || !Array.isArray(disabled_teachers)) {
      return NextResponse.json({ error: "Необходим массив учителей" }, { status: 400 });
    }

    console.log(`[WhatIf API] === Старт Симуляции ===`);
    console.log(`[WhatIf API] Выбывают: ${disabled_teachers.join(", ")} на день: ${day}`);

    // 1. Ищем всех указанных учителей
    const disabledTeacherRecords = [];
    for (const name of disabled_teachers) {
       const { data } = await supabase
         .from('teachers')
         .select('id, full_name, subject')
         .ilike('full_name', `%${name}%`)
         .order('full_name', { ascending: true })
         .limit(1)
         .single();
         
       if (data) disabledTeacherRecords.push(data);
    }

    if (disabledTeacherRecords.length === 0) {
      return NextResponse.json({ error: "Ни один из указанных учителей не найден" }, { status: 404 });
    }
    
    const disabledIds = disabledTeacherRecords.map(t => t.id);
    let totalLessonsAtRisk = 0;
    let totalCovered = 0;
    let totalCanceled = 0;
    const canceledLessonsList: any[] = [];
    const classImpact: Record<string, number> = {};

    // 2. Для каждого прогоняем алгоритм
    const details = [];
    
    for (const teacher of disabledTeacherRecords) {
        try {
           const { results } = await findSubstitutes(supabase, teacher.id, day, disabledIds);
           
           details.push({
               teacher_name: teacher.full_name,
               lessons: results
           });
           
           for (const res of results) {
               totalLessonsAtRisk++;
               if (res.topCandidates && res.topCandidates.length > 0) {
                   totalCovered++;
                   classImpact[res.lesson.class_name] = (classImpact[res.lesson.class_name] || 0) + 1;
               } else {
                   totalCanceled++;
                   canceledLessonsList.push({
                       class_name: res.lesson.class_name,
                       lesson_number: res.lesson.lesson_number
                   });
               }
           }
        } catch(e) {
           console.log(`[WhatIf API] Ошибка при симуляции для ${teacher.full_name}`, e);
        }
    }

    // Найдем наиболее пострадавший класс
    let worstClass = "Нет";
    let worstClassCount = 0;
    for (const [cls, count] of Object.entries(classImpact)) {
       if (count > worstClassCount) {
          worstClassCount = count;
          worstClass = cls;
       }
    }

    // Подсчет стоимости (примерная формула: 1500 тг за замену 1 урока)
    const cost = totalCovered * 1500;
    const formattedCost = new Intl.NumberFormat('kk-KZ').format(cost);

    // Подготовка списка отмененных текстом
    const canceledText = canceledLessonsList.map(c => `${c.class_name} — ${c.lesson_number} урок`).join(', ');

    // Альтернативные сценарии
    const alternatives = [];
    if (totalCanceled > 0) {
       alternatives.push({
          id: "A",
          text: `Перенести отменяемые уроки (${totalCanceled} шт.) на резервный день или Дистанционное Обучение.`
       });
       if (canceledLessonsList.length > 1) {
           alternatives.push({
               id: "B",
               text: `Объединить пострадавшие классы (поточные лекции в актовом зале)`
           });
       }
    } else {
       alternatives.push({
          id: "A",
          text: `Утвердить все ${totalCovered} замен сейчас, отправив push-уведомления`
       });
    }

    // Формирование итогового отчета
    const simulationReport = {
        scenario_description: `${disabledTeacherRecords.map(t => t.full_name.split(' ')[0]).join(' + ')} болеют 1 день`,
        metrics: {
            at_risk: totalLessonsAtRisk,
            covered: totalCovered,
            canceled: totalCanceled,
            canceled_details: canceledText || "Нет",
            cost_kz: `${formattedCost} тг`,
            worst_class: worstClassCount > 0 ? `${worstClass} (${worstClassCount} урока с заменой)` : "Нет"
        },
        alternatives,
        details
    };

    return NextResponse.json({
      success: true,
      simulation: simulationReport
    });

  } catch (error: any) {
    console.error("[WhatIf API] ❌ Ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
