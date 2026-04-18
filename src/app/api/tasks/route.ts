import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { action, assignee } = await request.json();

    if (!action) {
      return NextResponse.json({ error: "Необходим параметр 'action'" }, { status: 400 });
    }

    const newTask = {
      title: action,
      description: "",
      assignee: assignee || "Не назначен",
      status: "pending" // или 'Критично', 'Высокая' в зависимости от логики
    };

    const { data, error } = await supabase
      .from('tasks')
      .insert([newTask])
      .select();

    if (error) {
      console.error("[Tasks API] Ошибка при добавлении задачи:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    console.log(`[Tasks API] ✅ Создана новая задача:`, data[0]);

    return NextResponse.json({
      success: true,
      task: data[0]
    });

  } catch (error: any) {
    console.error("[Tasks API] ❌ Критическая ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Получаем все "pending" задачи 
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("[Tasks API] Ошибка при получении задач:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, tasks: data });
  } catch (error: any) {
    console.error("[Tasks API] ❌ Критическая ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
