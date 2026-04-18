import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { findSubstitutes } from '@/lib/substitution';

export async function POST(request: Request) {
  try {
    const { sick_teacher_name, day_of_week } = await request.json();

    console.log(`[Sub API] === Старт Smart Substitution ===`);
    console.log(`[Sub API] Запрос для: ${sick_teacher_name} на день: ${day_of_week}`);

    // 1. Найди заболевшего учителя по имени
    const { data: sickTeacher, error: teacherError } = await supabase
      .from('teachers')
      .select('id, full_name, subject')
      .ilike('full_name', `%${sick_teacher_name}%`)
      .limit(1)
      .single();

    if (teacherError || !sickTeacher) {
      console.log("[Sub API] ❌ Учитель не найден:", teacherError?.message || 'No matching rows');
      return NextResponse.json({ error: "Учитель не найден" }, { status: 404 });
    }

    console.log(`[Sub API] ✅ Учитель найден: ID=${sickTeacher.id}, Имя=${sickTeacher.full_name}`);

    try {
      const { missingTeacher, dayOfWeek, results } = await findSubstitutes(supabase, sickTeacher.id, day_of_week);

      console.log(`[Sub API] ✅ Алгоритм завершен успешно. Отправляем ответ.`);

      return NextResponse.json({
        success: true,
        sick_teacher: missingTeacher.full_name,
        day: dayOfWeek,
        lessons_to_replace: results
      });
    } catch(err: any) {
       console.log(`[Sub API] ⚠️ Ошибка при запуске алгоритма: ${err.message}`);
       return NextResponse.json({ error: err.message }, { status: 500 });
    }

  } catch (error: any) {
    console.error("[Sub API] ❌ Критическая ошибка на сервере:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
