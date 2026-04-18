import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import OpenAI from 'openai';

export async function POST(request: Request) {
  try {
    const { raw_text, source, sender_name } = await request.json();

    if (!raw_text) {
      return NextResponse.json({ error: "Missing raw_text" }, { status: 400 });
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    
    let parsedData = { class_name: "Неизвестно", total_kids: 0, absent_kids: 0 };

    if (!openaiKey) {
      console.warn("[Canteen API] ⚠️ OPENAI_API_KEY не найден! Работает мок-парсер.");
      // Очень примитивный парсинг для заглушки (если нет ключа)
      const parts = raw_text.split('-');
      if (parts.length >= 2) {
         parsedData.class_name = parts[0].trim();
         parsedData.total_kids = parseInt(parts[1].match(/\d+/)?.[0] || "0");
         parsedData.absent_kids = raw_text.includes("болеют") ? parseInt(raw_text.split("детей")[1]?.match(/\d+/)?.[0] || "0") : 0;
      }
    } else {
      const openai = new OpenAI({ apiKey: openaiKey });
      const prompt = `Ты экстрактор данных из грязного текста. Вытащи из текста класс, общее количество детей по списку и количество отсутствующих (болеющих / тех кого нет).
Если не указано общее или отсутствующие, ставь 0.
Верни строго JSON объект с 3 ключами: 
{ "class_name": "Строка", "total_kids": Число, "absent_kids": Число }.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: raw_text }
        ],
        response_format: { type: "json_object" },
        temperature: 0,
      });

      const responseContent = completion.choices[0].message.content;
      if (responseContent) {
        parsedData = JSON.parse(responseContent);
      }
    }

    const portions = (parsedData.total_kids || 0) - (parsedData.absent_kids || 0);

    const newReport = {
      class_name: parsedData.class_name,
      total_kids: parsedData.total_kids,
      absent_kids: parsedData.absent_kids,
      portions: portions,
      source: source || 'dashboard',
      sender_name: sender_name || null
    };

    const { data, error } = await supabase
      .from('canteen_reports')
      .insert([newReport])
      .select();

    if (error) {
      console.error("[Canteen API] Ошибка сохранения:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, report: data[0] });

  } catch (error: any) {
    console.error("[Canteen API] ❌ Критическая ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Получаем записи за сегодня (используем фильтрацию по gte (больше или равно началу дня))
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const { data, error } = await supabase
      .from('canteen_reports')
      .select('*')
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      console.error("[Canteen API] Ошибка получения:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, reports: data || [] });
  } catch (error: any) {
    console.error("[Canteen API] ❌ Критическая ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
