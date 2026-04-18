const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');

// Инициализация клиента WhatsApp
const client = new Client({
    authStrategy: new LocalAuth()
});

// Генерация QR-кода в терминале
client.on('qr', (qr) => {
    console.log('📱 ОТСКАНИРУЙ ЭТОТ QR-КОД ЧЕРЕЗ WHATSAPP (Связанные устройства):');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ WHATSAPP УСПЕШНО ПОДКЛЮЧЕН К ZAVUCH.AI!');
    console.log('Слушаю сообщения от учителей...');
});

// Слушаем входящие сообщения
client.on('message', async msg => {
    // Фильтруем: отправляем на наш дашборд только те сообщения, где есть цифры или слова о детях
    const text = msg.body.toLowerCase();
    if (text.includes('класс') || text.includes('детей') || text.includes('порц') || text.includes('болеют') || /\d/.test(text)) {
        console.log(`\n📩 Поймано сообщение WhatsApp от ${msg._data.notifyName || 'Учитель'}: "${msg.body}"`);

        try {
            // Отправляем в наш универсальный Webhook в Next.js (который ты сделал в 7-м промпте)
            await axios.post('http://localhost:3000/api/webhook/chat', {
                source: 'whatsapp',
                sender_name: msg._data.notifyName || 'Учитель WhatsApp',
                raw_text: msg.body
            });
            console.log('🚀 Успешно передано на Dashboard директора!');
        } catch (error) {
            console.error('❌ Ошибка связи с Dashboard:', error.message);
        }
    }
});

client.initialize();