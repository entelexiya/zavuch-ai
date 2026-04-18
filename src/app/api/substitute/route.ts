import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { sick_teacher_name, day_of_week } = await request.json();

    console.log(`[Sub API] === Старт Алгоритма Замен ===`);
    console.log(`[Sub API] Ищем замены для: ${sick_teacher_name} на день: ${day_of_week}`);

    // 1 & 2. Найди заболевшего учителя по имени
    const { data: sickTeacher, error: teacherError } = await supabase
      .from('teachers')
      .select('id, full_name, subject')
      // Используем ilike для поиска по вхождению (например если написали только фамилию)
      .ilike('full_name', `%${sick_teacher_name}%`)
      .limit(1)
      .single();

    if (teacherError || !sickTeacher) {
      console.log("[Sub API] ❌ Учитель не найден:", teacherError?.message || 'No matching rows');
      return NextResponse.json({ error: "Учитель не найден" }, { status: 404 });
    }

    console.log(`[Sub API] ✅ Учитель найден: ID=${sickTeacher.id}, Имя=${sickTeacher.full_name}, Предмет=${sickTeacher.subject}`);

    // 3. Найди все уроки этого учителя на указанный день
    const { data: scheduleData, error: scheduleError } = await supabase
      .from('schedule')
      .select('*')
      .eq('teacher_id', sickTeacher.id)
      .eq('day_of_week', day_of_week)
      .order('lesson_number', { ascending: true });

    if (scheduleError) {
      console.log("[Sub API] ❌ Ошибка при поиске расписания:", scheduleError.message);
      return NextResponse.json({ error: "Ошибка при получении расписания" }, { status: 500 });
    }

    if (!scheduleData || scheduleData.length === 0) {
      console.log(`[Sub API] ⚠️ У учителя [${sickTeacher.full_name}] нет уроков в день [${day_of_week}].`);
      return NextResponse.json({
        success: true,
        sick_teacher: sickTeacher.full_name,
        day: day_of_week,
        lessons_to_replace: []
      });
    }

    console.log(`[Sub API] 📋 Найдено уроков для замены: ${scheduleData.length}`);

    // Получаем список ВСЕХ уроков в этот день, чтобы узнать кто занят
    const { data: currentDayAllSchedule, error: allSchedError } = await supabase
      .from('schedule')
      .select('teacher_id, lesson_number')
      .eq('day_of_week', day_of_week);

    if (allSchedError) {
       console.log("[Sub API] ❌ Ошибка при получении общего расписания:", allSchedError.message);
    }

    // Получаем ВСЕХ учителей из базы для фильтрации кандидатов
    const { data: allTeachers, error: allTeachersError } = await supabase
      .from('teachers')
      .select('id, full_name, subject, current_hours, max_hours');

    if (allTeachersError || !allTeachers) {
       console.log("[Sub API] ❌ Ошибка при получении учителей:", allTeachersError?.message);
       return NextResponse.json({ error: "Ошибка получения пула учителей" }, { status: 500 });
    }

    // 4. ДЛЯ КАЖДОГО найденного урока формируем список кандидатов
    const lessons_to_replace = [];

    for (const lesson of scheduleData) {
      console.log(`[Sub API] 🔍 Ищем замену на Урок №${lesson.lesson_number} для класса ${lesson.class_name}...`);
      
      // Собираем ID учителей, у которых УЖЕ ЕСТЬ урок в это время
      const busyTeacherIds = new Set(
        currentDayAllSchedule
          ?.filter(s => s.lesson_number === lesson.lesson_number)
          .map(s => s.teacher_id) || []
      );
      
      // Отбираем СВОБОДНЫХ учителей на этот урок
      const freeTeachers = allTeachers.filter(t => 
        !busyTeacherIds.has(t.id) && t.id !== sickTeacher.id
      );

      // Идеальные кандидаты - это те, у кого такой же или смежный предмет
      // В качестве MVP просто сравниваем subject
      let candidates = freeTeachers.filter(t => {
          if (!t.subject || !sickTeacher.subject) return false;
          // Очень примитивный fuzzy-matching (химия, алгебра, математика)
          const sub1 = t.subject.toLowerCase();
          const sub2 = sickTeacher.subject.toLowerCase();
          
          if (sub1 === sub2) return true;
          if ((sub1.includes("алгебра") || sub1.includes("геометрия") || sub1.includes("математика")) && 
              (sub2.includes("алгебра") || sub2.includes("геометрия") || sub2.includes("математика"))) {
              return true;
          }
          if ((sub1.includes("қазақ") || sub1.includes("әдебиет")) && 
              (sub2.includes("қазақ") || sub2.includes("әдебиет"))) {
              return true;
          }
          return false;
      });

      console.log(`[Sub API]    - По профилю найдено: ${candidates.length} кандидатов`);

      // Если нет кандидатов по предмету, берем ЛЮБЫХ свободных учителей
      if (candidates.length === 0) {
        console.log(`[Sub API]    ⚠️ Свободных предметников нет! Берем резерв из ${freeTeachers.length} свободных учителей.`);
        // Для удобства можно отсортировать учителей по их текущей нагрузке (чтобы разгружать занятых)
        candidates = freeTeachers.sort((a, b) => (a.current_hours || 0) - (b.current_hours || 0));
      }

      // 5. Оставляем топ-3 кандидата
      const topCandidates = candidates.slice(0, 3).map(c => ({
         name: c.full_name,
         subject: c.subject
      }));

      lessons_to_replace.push({
        lesson_number: lesson.lesson_number,
        class_name: lesson.class_name,
        room_id: lesson.room_id,
        candidates: topCandidates
      });
    }

    console.log(`[Sub API] ✅ Алгоритм завершен успешно. Отправляем ответ.`);

    return NextResponse.json({
      success: true,
      sick_teacher: sickTeacher.full_name,
      day: day_of_week,
      lessons_to_replace
    });

  } catch (error: any) {
    console.error("[Sub API] ❌ Критическая ошибка на сервере:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
