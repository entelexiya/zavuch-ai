import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { LAWS_CONTEXT } from '@/lib/laws-context';

export async function POST(request: Request) {
  try {
    const { text, mode } = await request.json();

    if (!text || !mode) {
      return NextResponse.json({ error: "Отсутствует текст или режим (mode)" }, { status: 400 });
    }

    const openaiKey = process.env.OPENAI_API_KEY;

    // Временная заглушка если нет ключа
    if (!openaiKey) {
      console.warn("[RAG API] ⚠️ OPENAI_API_KEY не найден. Работает имитация.");
      const isViolation = text.toLowerCase().includes('понедельник') || text.toLowerCase().includes('пятниц') || text.toLowerCase().includes('сдвоен');
      
      if (mode === 'check') {
        return NextResponse.json({ 
          result: isViolation 
            ? "❌ Нарушение (Приказ МЗ РК №76). Данное действие запрещено санитарными нормами." 
            : "✅ Разрешено. Противоречий с приказами не найдено." 
        });
      } else {
        return NextResponse.json({ 
          result: "✅ Чек-лист для скачивания (Имитация)\n- Заполните журнал сегодня\n- Не задавайте ДЗ на выходные" 
        });
      }
    }

    const openai = new OpenAI({ apiKey: openaiKey });

    let instructions = "";
    if (mode === "translate") {
      instructions = "Переведи этот сложный чиновничий текст в простой и понятный Bullet-point список (чек-лист) для учителей. Пиши лаконично, понятным языком, без канцелярита.";
    } else if (mode === "check") {
      instructions = "Проверь описанную ситуацию на соответствие приказам в Базе Знаний. Найди нарушения. Отвечай строго в начале: либо '✅ Разрешено', либо '❌ Нарушение', а затем с новой строки добавь краткое пояснение и сошлись на пункт приказа (например: Приказ МЗ РК №76).";
    }

    const systemPrompt = `Ты опытный методист-завуч школы. Твоя задача помогать администрации.

${LAWS_CONTEXT}

ИНСТРУКЦИЯ К ТЕКУЩЕМУ ЗАПРОСУ:
${instructions}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text }
      ],
      temperature: 0.1, // Низкая креативность для строгих проверок
    });

    return NextResponse.json({ result: completion.choices[0].message.content });

  } catch (error: any) {
    console.error("[RAG API] ❌ Критическая ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
