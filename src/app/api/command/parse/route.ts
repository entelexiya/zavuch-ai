import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    const openaiKey = process.env.OPENAI_API_KEY;

    // --- MOCK FALLBACK (If no API key provided) ---
    if (!openaiKey) {
      console.warn("[Command Parse API] ⚠️ OPENAI_API_KEY не найден в .env! Имитируем работу AI для демо.");
      
      const lower = message.toLowerCase();
      let mockData: any = {
        intent: "unknown",
        title: "Неизвестная команда",
        description: "Не удалось классифицировать ваш запрос. Я понимаю замены, поручения и вопросы по столовой."
      };

      if (lower.includes("что если") || lower.includes("если")) {
         mockData = {
           intent: "whatif",
           title: "🧠 Симуляция: Что если?",
           description: `Анализ последствий: ${message}`,
           disabled_teachers: ["Бактыгулов Аскар", "Есалина Айзада"],
           day: "Сейсенбі"
         };
      } else if (lower.includes("заболел") || lower.includes("замен") || lower.includes("придет") || lower.includes("аскар") || lower.includes("келмейді")) {
         mockData = {
           intent: "substitute",
           title: "🚨 Экстренная замена преподавателя",
           description: `Алгоритм Smart Substitution запущен для: "${message}". Ищу варианты замен без окон в расписании.`,
           candidates: [
             { name: "Есалина К.", match: "98%", tags: ["Алгебра", "Свободна 2-м уроком"] },
             { name: "Караева А.", match: "85%", tags: ["Математика", "Смежный класс"] },
             { name: "Омаров С.", match: "40%", tags: ["Другой предмет", "Окно"] }
           ]
         };
      } else if (lower.includes("задач") || lower.includes("почини") || lower.includes("кран")) {
         mockData = {
           intent: "task",
           title: "📋 Создание задачи (Инцидент)",
           description: `Исполнителю "Завхоз" будет отправлена задача с высоким приоритетом: починить кран.`,
         };
      } else if (lower.includes("детей") || lower.includes("столов")) {
         mockData = {
           intent: "canteen",
           title: "🍽️ Аналитика Столовой",
           description: "Генерация отчета по посещаемости 7А класса за текущую неделю."
         };
      }
      
      return NextResponse.json(mockData);
    }

    // --- REAL OPENAI CALL ---
    const openai = new OpenAI({ apiKey: openaiKey });

    const systemPrompt = `Ты — суперинтеллектуальный AI-ассистент директора школы (Aqbobek OS).
Твоя задача — извлекать намерения (intent) из сообщений (на русском или казахском) и возвращать JSON, который будет показан директору как карточка-Превью перед выполнением действия.

Допустимые интенты (intent):
1. "substitute" — болезнь учителей, потребность найти реальную замену прямо сейчас.
2. "whatif" — гипотетические сценарии ("Что если..."). Спрашивается о будущем воздействии. Например: "Что если завтра заболеет Аскар и Айгерим?".
3. "task" — поручения персоналу (завхозу, электрику).
4. "canteen" — вопросы по столовой.
5. "unknown" — если запрос непонятен.

Твоя цель вернуть строго JSON объект следующей структуры:
{
  "intent": "строка (один из 5 выше)",
  "title": "Короткий заголовок того, что система собирается сделать (с emoji)",
  "description": "Более подробное описание действия (1-2 предложения), как ты понял команду.",
  "disabled_teachers": ["Имя 1", "Имя 2"], // ТОЛЬКО ЕСЛИ INTENT == "whatif" (массив имен, упомянутых учителей. НИКАКИХ ФЕЙКОВЫХ)
  "day": "день недели (только для whatif или substitute)"
}

ВАЖНО: При intent = "whatif" не выдумывай имена в disabled_teachers. Бери строго из текста пользователя! Пример: "Что если завтра Айгерим и Аскар?". Ответ: ["Айгерим", "Аскар Бактыгулов"]. День недели завтрашний от сегодня (если сегодня пятница -> суббота/Сенбі). Если не знаешь, ставь "Сәрсенбі".`;

    console.log(`[Command Parse API] 🤖 Анализ команды: "${message}"`);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2, // Слегка выше чтобы имена кандидатов генерировались разнообразнее 
    });

    const responseContent = completion.choices[0].message.content;
    
    if (!responseContent) {
      throw new Error("Empty response from OpenAI");
    }

    const parsedData = JSON.parse(responseContent);
    console.log(`[Command Parse API] ✅ Распознано:`, parsedData);

    return NextResponse.json(parsedData);

  } catch (error: any) {
    console.error("[Command Parse API] ❌ Ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
