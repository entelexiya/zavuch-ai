import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { log_id } = await request.json();

    if (!log_id) {
       return NextResponse.json({ error: "No log_id provided" }, { status: 400 });
    }

    if (log_id === 9999) {
       // Mock fallback
       return NextResponse.json({ success: true, message: "Mock undo successful" });
    }

    // Помечаем задачу как отмененную
    const { error } = await supabase
      .from('command_logs')
      .update({ status: 'cancelled' })
      .eq('id', log_id);

    if (error) {
       throw error;
    }

    // TODO: Здесь должна быть логика отката (удаление записи из schedule_override и т.д.)

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Command Undo] ❌ Ошибка:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
