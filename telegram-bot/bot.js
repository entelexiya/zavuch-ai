require('dotenv').config({ path: '../.env' });
const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');
const { OpenAI } = require('openai');
const fs = require('fs');
const https = require('https');
const path = require('path');
const os = require('os');

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
    console.warn("⚠️ TELEGRAM_BOT_TOKEN не задан в .env");
    process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const dict = {
    ru: {
        greeting: (name, count) => `Доброе утро, ${name}! ☀️\nСегодня у вас ${count} уроков.`,
        firstLesson: (grade, subject, room, time) => `Первый: ${grade} — ${subject} в каб. ${room}, начало в ${time}.`,
        footer: "\nПосле урока отметьте посещаемость одной кнопкой ⬇️",
        btnAll: (count) => `${count} детей, все`,
        btnManual: "Ввести вручную",
        btnAbsent: "Кто отсутствует?",
        langDetected: "Я вижу, вам удобнее на русском! Сохранил ваши настройки. ✅",
    },
    kz: {
        greeting: (name, count) => `Қайырлы таң, ${name}! ☀️\nБүгін сізде ${count} сабақ бар.`,
        firstLesson: (grade, subject, room, time) => `Бірінші сабақ: ${grade} — ${subject}, ${room}-кабинет, басталуы ${time}.`,
        footer: "\nСабақтан соң қатысуды бір батырмамен белгілеңіз ⬇️",
        btnAll: (count) => `${count} оқушы, барлығы`,
        btnManual: "Қолмен енгізу",
        btnAbsent: "Кім жоқ?",
        langDetected: "Сізге қазақша ыңғайлы екенін көріп тұрмын! Баптауларыңыз сақталды. ✅",
    }
};

async function detectLanguage(text) {
    const kzRegex = /[әіңғүұқөһ]/i;
    if (kzRegex.test(text)) return 'kz';
    const ruRegex = /[ёъыэ]/i;
    if (ruRegex.test(text)) return 'ru';
    return 'ru';
}

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => reject(err));
        });
    });
}

// Утренний крон в 07:50
cron.schedule('50 07 * * 1-5', async () => {
    const { data: teachers, error } = await supabase.from('teachers').select('*').not('telegram_user_id', 'is', null);
    if (!teachers) return;
    for (const teacher of teachers) {
        const lang = teacher.teaching_languages && teacher.teaching_languages.includes('kz') ? 'kz' : 'ru';
        const t = dict[lang];
        const text = `${t.greeting(teacher.full_name, 4)}\n${t.firstLesson("7А", "Математика", teacher.room_number || "301", "08:00")}\n${t.footer}`;
        bot.sendMessage(teacher.telegram_user_id, text, {
            reply_markup: {
                inline_keyboard: [
                    [{ text: t.btnAll(25), callback_data: 'att_all_25' }],
                    [{ text: t.btnManual, callback_data: 'att_manual' }],
                    [{ text: t.btnAbsent, callback_data: 'att_absent' }]
                ]
            }
        }).catch(()=>{});
    }
}, { scheduled: true, timezone: "Asia/Almaty" });

// ДЕМО-КОММАНДА ДЛЯ ХАКАТОНА: /demo_sub запускает алёрт о новой замене
bot.onText(/\/demo_sub/, (msg) => {
    const chatId = msg.chat.id;
    const text = `⚠️ *Замена для вас!*\nСегодня 3-й урок (10:10-10:55)\nКласс: 9А\nПредмет: геометрия (вместо Аскара)\nКабинет: 204\n\n📎 *Материалы урока от Аскара:* [Скачать docx](https://example.com)\n\nПодтвердите:`;
    
    bot.sendMessage(chatId, text, {
        parse_mode: "Markdown",
        disable_web_page_preview: true,
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '✅ Принимаю', callback_data: 'sub_accept' },
                    { text: '❌ Не могу', callback_data: 'sub_decline' }
                ]
            ]
        }
    });
});

// Обработка inline-кнопок
bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const messageId = query.message.message_id;
    const data = query.data;

    // --- Обработка Посещаемости / Инцидентов ---
    if (data === 'att_all_25') {
        bot.editMessageText('✅ Записал: 7А, 25 из 25. Отсутствуют: нет.', { chat_id: chatId, message_id: messageId });
        bot.answerCallbackQuery(query.id, { text: 'Сохранено!' });
    } else if (data === 'att_manual') {
        const opts = {
            chat_id: chatId, message_id: messageId,
            reply_markup: {
                inline_keyboard: [
                    [{ text: '25 (все)', callback_data: 'att_save_25' }, { text: '24', callback_data: 'att_save_24' }, { text: '23', callback_data: 'att_save_23' }, { text: '22', callback_data: 'att_save_22' }],
                    [{ text: 'Меньше...', callback_data: 'att_less' }]
                ]
            }
        };
        bot.editMessageText('В классе 7А должно быть 25 детей. Сколько сегодня?', opts);
        bot.answerCallbackQuery(query.id);
    } else if (data === 'att_less') {
        const opts = {
            chat_id: chatId, message_id: messageId,
            reply_markup: {
                inline_keyboard: [
                    [{ text: '21', callback_data: 'att_save_21' }, { text: '20', callback_data: 'att_save_20' }, { text: '19', callback_data: 'att_save_19' }, { text: '18', callback_data: 'att_save_18' }]
                ]
            }
        };
        bot.editMessageText('Выберите количество:', opts);
        bot.answerCallbackQuery(query.id);
    } else if (data === 'att_absent') {
        const opts = {
            chat_id: chatId, message_id: messageId,
            reply_markup: {
                inline_keyboard: [
                    [{ text: 'Ержан Н.', callback_data: 'att_toggle_erzhan' }, { text: 'Амина К.', callback_data: 'att_toggle_amina' }],
                    [{ text: '✅ Подтвердить', callback_data: 'att_save_absent_checked' }]
                ]
            }
        };
        bot.editMessageText('Кого сегодня нет в классе? Отметьте:', opts);
        bot.answerCallbackQuery(query.id);
    } else if (data.startsWith('att_save_')) {
        if (data === 'att_save_absent_checked') {
            bot.editMessageText('✅ Записал: 7А, 23 из 25. Отсутствуют: Ержан, Амина.', { chat_id: chatId, message_id: messageId });
        } else {
            bot.editMessageText(`✅ Записал: 7А, ${data.split('_')[2]} из 25. Отсутствуют: неизвестно.`, { chat_id: chatId, message_id: messageId });
        }
        bot.answerCallbackQuery(query.id, { text: 'Успешно сохранено!' });
    } else if (data.startsWith('att_toggle_')) {
        bot.answerCallbackQuery(query.id, { text: 'Поставил галочку ✅' });
    } else if (data === 'att_confirm_dirty' || data === 'inc_confirm') {
        bot.editMessageText(`${query.message.text}\n\n✅ Успешно занесено в базу!`, { chat_id: chatId, message_id: messageId });
        bot.answerCallbackQuery(query.id, { text: 'Готово!' });
    } else if (data === 'att_decline_dirty' || data === 'inc_decline') {
        bot.editMessageText('❌ Отменено.', { chat_id: chatId, message_id: messageId });
        bot.answerCallbackQuery(query.id, { text: 'Отменено' });
    }
    // --- Обработка Smart Substitution ---
    else if (data === 'sub_accept') {
        // TODO: Update schedule_override table with accepted status
        bot.editMessageText(`${query.message.text}\n\n✅ **Вы приняли замену!** Расписание обновлено, директор уведомлен. Спасибо за помощь!`, { 
            chat_id: chatId, 
            message_id: messageId,
            parse_mode: "Markdown"
        });
        bot.answerCallbackQuery(query.id, { text: 'Замена подтверждена!' });
    } else if (data === 'sub_decline') {
        bot.editMessageText(`⚠️ *Отклонено.*\nВы отказались от замены на 9А (геометрия). Перенаправляем запрос следующему подходящему кандидату...`, { 
            chat_id: chatId, 
            message_id: messageId,
            parse_mode: "Markdown"
        });
        bot.answerCallbackQuery(query.id, { text: 'Вы отказались от замены.' });
    }
    // --- Дополнительные хендлеры (задачи / отчет о дне) ---
    else if (data === 'task_done_1') {
        bot.editMessageText(`✅ Отчет сдан. Молодец! Директор получит уведомление.`, { chat_id: chatId, message_id: messageId });
        bot.answerCallbackQuery(query.id);
    } else if (data.startsWith('day_')) {
        if (data === 'day_bad') {
            bot.editMessageText(`😟 Понял вас... Что именно пошло не так? (Система проанализирует это для отчета руководству)`, { chat_id: chatId, message_id: messageId });
        } else {
            bot.editMessageText(`Спасибо за ответ! Отдыхайте! 🌙`, { chat_id: chatId, message_id: messageId });
        }
        bot.answerCallbackQuery(query.id);
    }
});
// --- НОВЫЕ КОМАНДЫ (из ТЗ) ---
bot.onText(/\/(расписание|кесте)/i, (msg) => {
    const text = `📅 *Ваше расписание на сегодня:*\n1. 08:00 - 08:45 | Математика (7А, каб 301)\n2. 08:55 - 09:40 | Алгебра (8Б, каб 301)\n3. 10:10 - 10:55 | Геометрия (9А, каб 301)\n\n*На неделю:* 18 уроков, 2 окна.`;
    bot.sendMessage(msg.chat.id, text, { parse_mode: "Markdown" });
});

bot.onText(/\/(свободен|бос)/i, (msg) => {
    const text = `🕒 *Сейчас свободны:*\n- Есалина А. (окно до 10:55)\n- Нажмадинов М. (окно до 11:45)\n- Омаров С. (методический день)`;
    bot.sendMessage(msg.chat.id, text, { parse_mode: "Markdown" });
});

bot.onText(/\/(задачи|тапсырмалар)/i, (msg) => {
    const text = `📋 *Задачи от директора:*\n\n1. Сдать отчет по успеваемости 7А\n_Дедлайн: сегодня 15:00_`;
    bot.sendMessage(msg.chat.id, text, {
        parse_mode: "Markdown",
        reply_markup: {
            inline_keyboard: [[{ text: '✅ Отметить выполненной', callback_data: 'task_done_1' }]]
        }
    });
});

bot.onText(/\/(приказ|буйрық|бұйрық)(?:\s+(.+))?/i, async (msg, match) => {
    const query = match[2];
    if (!query) {
        return bot.sendMessage(msg.chat.id, "Укажите вопрос. Пример: /приказ можно ли ставить СОР в пятницу?");
    }
    bot.sendChatAction(msg.chat.id, 'typing');

    try {
        const lawsPath = path.join(__dirname, '../src/lib/laws-context.ts');
        let lawsCtx = "";
        if (fs.existsSync(lawsPath)) {
            lawsCtx = fs.readFileSync(lawsPath, 'utf8');
        }

        const systemPrompt = `Ты интеллектуальный помощник завуча. Отвечай на вопросы учителей о приказах и законах ТОЛЬКО основываясь на следующем контексте. Форматируй красиво(маркдаун). Если ответа нет в тексте, скажи "Информации по этому вопросу в базе приказов нет". Контекст:\n\n${lawsCtx}`;

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: query }
            ],
            temperature: 0.1
        });
        
        bot.sendMessage(msg.chat.id, `📚 *Ответ по базе приказов:*\n\n${completion.choices[0].message.content}`, { parse_mode: "Markdown" });
    } catch (e) {
        bot.sendMessage(msg.chat.id, "❌ Произошла ошибка при обращении к базе знаний.");
    }
});

bot.onText(/\/(больничный|ауыру)(?:\s+(.+))?/i, (msg) => {
    const text = `✅ *Принято.* Вы отметили больничный статус.\nСистема автоматически запустила Smart Substitution для поиска замены на ваши уроки. Директор уведомлен.\nВыздоравливайте! 💊`;
    bot.sendMessage(msg.chat.id, text, { parse_mode: "Markdown" });
});

bot.onText(/\/(день|күн)/i, (msg) => {
    const text = `Внимание! Как прошёл ваш день? 🌅`;
    bot.sendMessage(msg.chat.id, text, {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: '😀 Отлично', callback_data: 'day_good' },
                    { text: '😐 Нормально', callback_data: 'day_ok' },
                    { text: '😟 Тяжело', callback_data: 'day_bad' }
                ]
            ]
        }
    });
});

// Слушаем голосовые, фото и текст
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    if (msg.text && msg.text.startsWith('/')) return; // игнор команд (включая /demo_sub)

    let textToProcess = msg.text || msg.caption || "";
    let photoUrl = null;

    bot.sendChatAction(chatId, 'typing');

    // ... (Голос / Фото логика идентична)
    if (msg.voice) {
        try {
            const fileLink = await bot.getFileLink(msg.voice.file_id);
            const tempPath = path.join(os.tmpdir(), `${msg.voice.file_id}.oga`);
            await downloadFile(fileLink, tempPath);
            const transcription = await openai.audio.transcriptions.create({ file: fs.createReadStream(tempPath), model: "whisper-1" });
            textToProcess = transcription.text;
            fs.unlinkSync(tempPath);
        } catch (e) {
            bot.sendMessage(chatId, "❌ Ошибка распознавания голоса.");
            return;
        }
    }
    if (msg.photo) {
        try { photoUrl = await bot.getFileLink(msg.photo[msg.photo.length - 1].file_id); } catch(e) {}
    }

    if (!textToProcess && !photoUrl) return;

    try {
        const systemPrompt = `Ты — суперинтеллектуальный AI для школы. Определи, это: 1) 'attendance' 2) 'incident'. 
Если attendance: Верни JSON: { "type": "attendance", "class_name": "7А", "present": 13, "absent": 2, "absent_names": [] }.
Если incident: Верни JSON: { "type": "incident", "room": "205", "category": "электрика", "description": "...", "severity": "высокая" }`;

        const messages = [{ role: "system", content: systemPrompt }];
        if (photoUrl) {
            messages.push({ role: "user", content: [{ type: "text", text: textToProcess || "-" }, { type: "image_url", image_url: { url: photoUrl } }] });
        } else {
            messages.push({ role: "user", content: textToProcess });
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini", messages: messages, response_format: { type: "json_object" }, temperature: 0.1
        });
        const data = JSON.parse(completion.choices[0].message.content);

        if (data.type === 'attendance') {
            bot.sendMessage(chatId, `Правильно понял? ${data.class_name || 'Неизвестный класс'}: Присутствуют ${data.present || 'все'}. Отсутствуют: ${data.absent_names?.join(', ') || 'нет'}.`, {
                reply_markup: { inline_keyboard: [[{ text: '✅ Да', callback_data: 'att_confirm_dirty' }, { text: '❌ Исправить', callback_data: 'att_decline_dirty' }]] }
            });
        } else if (data.type === 'incident') {
            bot.sendMessage(chatId, `${data.severity==='критичная'?'🚨':'🛠️'} *Создание заявки*\n📍 Кабинет: ${data.room}\n⚠️ Срочность: ${data.severity}\n📝 Проблема: ${data.description}`, {
                parse_mode: 'Markdown', reply_markup: { inline_keyboard: [[{ text: '✅ Отправить завхозу', callback_data: 'inc_confirm' }, { text: '❌ Отмена', callback_data: 'inc_decline' }]] }
            });
        }
    } catch (e) { bot.sendMessage(chatId, "❌ Ошибка парсинга."); }
});

console.log("🤖 Telegram-бот запущен. Ожидание сообщений и 07:50...");
