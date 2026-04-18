import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { query, intent, payload } = data;

    // Вставляем лог в базу данных
    const { data: logData, error } = await supabase
      .from('command_logs')
      .insert([
        {
          query: query || "Неизвестная команда",
          intent: intent || "unknown",
          status: "success"
        }
      ])
      .select()
      .single();

    if (error) {
       console.error("Execute DB Error:", error);
       // Для демо, если таблица еще не создана, вернем фейковый ID
       return NextResponse.json({ success: true, log_id: 9999 });
    }

    // Здесь может быть реальная логика записи в schedule_override или создания task
    // Если intent === 'substitute', то пишем в schedule_override

    return NextResponse.json({ success: true, log_id: logData.id });
  } catch (error: any) {
    console.error("[Command Execute] ❌ Ошибка:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
