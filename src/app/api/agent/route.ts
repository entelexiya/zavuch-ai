import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    const openaiKey = process.env.OPENAI_API_KEY;

    if (!openaiKey) {
      console.warn("[Agent API] ⚠️ OPENAI_API_KEY не найден в .env! Имитируем работу AI для демо.");
      
      // Имитация (Mock) для хакатона, если нет ключа API:
      let mockIntent = "unknown";
      let mockReply = "Я пока могу помочь только с заменами и задачами!";
      let mockEntities: any = {};
      
      const lower = message.toLowerCase();
      if (lower.includes("заболел") || lower.includes("замен") || lower.includes("substitute")) {
        mockIntent = "substitute";
         mockEntities = { teacher: "Есалина Айзада", day: "Дүйсенбі" }; // пример
         mockReply = `Поняла, ищу замену для ${mockEntities.teacher} на ${mockEntities.day}...`;
      }
      
      return NextResponse.json({
        intent: mockIntent,
        entities: mockEntities,
        reply: mockReply
      });
    }

    const openai = new OpenAI({ apiKey: openaiKey });

    const systemPrompt = `Ты — суперинтеллектуальный AI-ассистент завуча школы (Zavuch.AI).
Твоя задача — извлекать намерения (intent) и сущности (entities) из сообщений директора и возвращать чистый JSON.

Допустимые интенты (intent):
1. "substitute" — всё, что связано с болезнью учителей, отсутствием на работе, потребностью найти замену или перенести урок.
   Для этого интента необходимо извлечь entities:
   - "teacher": Строка (имя/фамилия заболевшего учителя)
   - "day": Строка (день недели: Дүйсенбі, Сейсенбі, Сәрсенбі, Бейсенбі, Жұма, Сенбі) - если не указано, напиши "Сегодня" или ближайший.
2. "whatif" — гипотетические сценарии ("Что если..."). Спрашивается о будущем воздействии.
   Для этого интента извлечь entities:
   - "disabled_teachers": Массив строк (имена учителей, которые выбывают в симуляции, например ["Аскар Бактыгулов", "Айгерим"]). Если не указано, пустой массив [].
   - "day": Строка (день недели). Если контекст типа "завтра", верни "Сәрсенбі". (По умолчанию "Дүйсенбі").
3. "task" — поручения персоналу (завхозу, электрику, дворнику и т.д.), проблемы со зданием.
   Для этого интента извлечь entities:
   - "assignee": Строка.
   - "action": Строка.
4. "canteen" — вопросы по столовой.
5. "unknown" — если запрос не относится к расписанию, проблемам школы, симуляциям или столовой.

Твой ответ (reply) должен быть в дружелюбном деловом тоне, от лица AI-ассистента, например: "Запускаю симуляцию сценария..." или "Поняла, ищу замену..."

ОТВЕЧАЙ ТОЛЬКО В JSON ФОРМАТЕ:
{
  "intent": "...",
  "entities": { ... },
  "reply": "..."
}`;

    console.log(`[Agent API] 🤖 Запрос к AI: "${message}"`);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const responseContent = completion.choices[0].message.content;
    
    if (!responseContent) {
      throw new Error("Empty response from OpenAI");
    }

    const parsedData = JSON.parse(responseContent);
    console.log(`[Agent API] ✅ Распознано:`, parsedData);

    return NextResponse.json(parsedData);

  } catch (error: any) {
    console.error("[Agent API] ❌ Ошибка:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
