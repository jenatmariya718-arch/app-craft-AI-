const cors = require('cors');
const express = require('express');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const OpenAI = require('openai');
const { toFile } = require('openai/uploads');

const app = express();
const port = process.env.PORT || 8787;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const databasePath = path.join(__dirname, 'data.json');
const readDatabase = () => {
	try {
		return JSON.parse(fs.readFileSync(databasePath, 'utf8'));
	} catch {
		return { stores: {} };
	}
};
const writeDatabase = database => fs.writeFileSync(databasePath, JSON.stringify(database, null, 2));

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const sarvamApiKey = process.env.SARVAM_API_KEY || '';

const askSarvam = async (message, context, language) => {
	const response = await fetch('https://api.sarvam.ai/v1/chat/completions', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'api-subscription-key': sarvamApiKey
		},
		body: JSON.stringify({
			model: process.env.SARVAM_CHAT_MODEL || 'sarvam-m',
			temperature: 0.4,
			messages: [
				{ role: 'system', content: systemPrompt },
				{ role: 'system', content: languagePrompt(language) },
				{ role: 'system', content: `Current merchant context: ${context}` },
				{ role: 'user', content: message.trim() }
			]
		})
	});
	if (!response.ok) {
		const errorBody = await response.text();
		console.error('Sarvam chat request failed:', response.status, errorBody.slice(0, 500));
		throw new Error(`Sarvam request failed (${response.status})`);
	}
	const data = await response.json();
	return data.choices?.[0]?.message?.content?.trim() || '';
};

const createRequestId = () => Math.random().toString(36).slice(2, 10);

const systemPrompt = `You are Jen, a helpful AI business assistant for a merchant portal.
Answer only the user's latest request, with no greetings, suggestions, repeated question, translation, or unrelated extra information. Be concise, practical, and honest. Use the merchant context only when relevant. Do not claim to have completed an action in the app; the frontend handles navigation actions separately.`;

const languagePrompt = language => language === 'ta'
	? 'Reply only in natural Tamil. Do not include English translation or English headings.'
	: 'Reply only in natural English. Do not include Tamil translation or Tamil headings.';

app.get('/api/health', (_request, response) => {
	response.json({ ok: true, configured: Boolean(client || sarvamApiKey) });
});

app.get('/api/stores/:businessId', (request, response) => {
	const database = readDatabase();
	const store = database.stores[request.params.businessId];
	if (!store) {
		response.status(404).json({ error: 'Store not found.' });
		return;
	}
	response.json({ store });
});

app.put('/api/stores/:businessId', (request, response) => {
	const { products, shopName, ownerName, website } = request.body || {};
	if (!Array.isArray(products) || typeof shopName !== 'string') {
		response.status(400).json({ error: 'Store name and products are required.' });
		return;
	}
	const database = readDatabase();
	const existingStore = database.stores[request.params.businessId] || { orders: [] };
	database.stores[request.params.businessId] = { products, shopName, ownerName: ownerName || '', website: website || existingStore.website || null, orders: existingStore.orders || [] };
	writeDatabase(database);
	response.json({ store: database.stores[request.params.businessId] });
});

app.post('/api/stores/:businessId/orders', (request, response) => {
	const database = readDatabase();
	const store = database.stores[request.params.businessId];
	if (!store) {
		response.status(404).json({ error: 'Store not found.' });
		return;
	}
	const order = request.body || {};
	if (!order.id || !order.customerName || !Array.isArray(order.items)) {
		response.status(400).json({ error: 'A valid customer order is required.' });
		return;
	}
	store.orders = [order, ...(store.orders || [])];
	writeDatabase(database);
	response.status(201).json({ order });
});

app.patch('/api/stores/:businessId/orders/:orderId', (request, response) => {
	const database = readDatabase();
	const store = database.stores[request.params.businessId];
	if (!store) {
		response.status(404).json({ error: 'Store not found.' });
		return;
	}
	const order = (store.orders || []).find(item => item.id === request.params.orderId);
	if (!order || typeof request.body?.status !== 'string') {
		response.status(400).json({ error: 'A valid order status is required.' });
		return;
	}
	order.status = request.body.status;
	writeDatabase(database);
	response.json({ order });
});

app.post('/api/scan-menu', async (request, response) => {
	if (!client) {
		response.status(503).json({ error: 'OPENAI_API_KEY is not configured on the backend.' });
		return;
	}

	const image = request.body?.image;
	if (typeof image !== 'string' || !/^data:image\/[\w.+-]+;base64,/.test(image)) {
		response.status(400).json({ error: 'A base64 menu image is required.' });
		return;
	}

	try {
		const completion = await client.chat.completions.create({
			model: process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini',
			temperature: 0,
			response_format: { type: 'json_object' },
			messages: [
				{
					role: 'system',
					content: 'Read every individual menu product visible in the complete image. Do not skip items because they have no price, are in a second column, are below a heading, or are represented by a photo. Read Tamil and English text exactly when possible, including item names, variants, sizes, and descriptions. Return only JSON with an items array. Each item must contain name, category, price, and stock. Put 0 when a price is not visible. Keep the item name and short description together in name when there is no separate description field. Do not return section headings, promotional slogans, addresses, phone numbers, or duplicate items. Do not invent products that are not visible.'
				},
				{
					role: 'user',
					content: [
						{ type: 'text', text: 'Inspect the whole menu card carefully from top to bottom and left to right. Extract every sellable item from every section and column, including item names whose price is missing or unreadable. Preserve the exact visible wording and descriptions, remove only true duplicates, and keep prices in INR.' },
						{ type: 'image_url', image_url: { url: image, detail: 'high' } }
					]
				}
			]
		});
		const content = completion.choices[0]?.message?.content || '{"items":[]}';
		const parsed = JSON.parse(content);
		const parsePrice = value => {
			const match = String(value ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/);
			return match ? Number(match[0]) : 0;
		};
		const items = Array.isArray(parsed.items) ? parsed.items.map((item, index) => ({
			id: `vision-${index + 1}`,
			name: String(item.name || '').trim(),
			category: String(item.category || 'Menu Items').trim(),
			price: parsePrice(item.price),
			stock: parsePrice(item.stock) || 50
		})).filter(item => item.name) : [];
		response.json({ items });
	} catch (error) {
		console.error('Menu vision scan failed:', error.message);
		response.status(502).json({ error: 'The menu image could not be analyzed.' });
	}
});

app.post('/api/chat', async (request, response) => {
	if (!client && !sarvamApiKey) {
		response.status(503).json({ error: 'OPENAI_API_KEY is not configured on the backend.' });
		return;
	}

	const { message, merchantStats, activeView, language } = request.body || {};
	if (typeof message !== 'string' || !message.trim()) {
		response.status(400).json({ error: 'A non-empty message is required.' });
		return;
	}

	const responseLanguage = language === 'ta' ? 'ta' : 'en';
	const context = JSON.stringify({ merchantStats: merchantStats || {}, activeView: activeView || 'dashboard' });

	try {
		if (!client && sarvamApiKey) {
			const reply = await askSarvam(message, context, responseLanguage);
			if (!reply) throw new Error('Sarvam returned an empty response');
			response.json({ reply });
			return;
		}

		const completion = await client.chat.completions.create({
			model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
			temperature: 0.4,
			messages: [
				{ role: 'system', content: systemPrompt },
				{ role: 'system', content: languagePrompt(responseLanguage) },
				{ role: 'system', content: `Current merchant context: ${context}` },
				{ role: 'user', content: message.trim() }
			]
		});

		const reply = completion.choices[0]?.message?.content?.trim();
		if (!reply) {
			response.status(502).json({ error: 'The AI returned an empty response.' });
			return;
		}

		response.json({ reply });
	} catch (error) {
		console.error('OpenAI request failed:', error.message);
		response.status(502).json({ error: 'The AI service could not answer right now.' });
	}
});

app.post('/api/speak', async (request, response) => {
	if (!sarvamApiKey) {
		response.status(503).json({ error: 'Sarvam TTS is not configured on the backend.' });
		return;
	}

	const { text, language } = request.body || {};
	if (typeof text !== 'string' || !text.trim() || !['ta', 'en'].includes(language)) {
		response.status(400).json({ error: 'Text and a supported language are required.' });
		return;
	}

	try {
		const ttsResponse = await fetch('https://api.sarvam.ai/text-to-speech', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'api-subscription-key': sarvamApiKey
			},
			body: JSON.stringify({
				inputs: [text.trim()],
				 target_language_code: language === 'ta' ? 'ta-IN' : 'en-IN',
				speaker: process.env.SARVAM_TTS_SPEAKER || 'anushka',
				model: process.env.SARVAM_TTS_MODEL || 'bulbul:v2',
				output_audio_codec: 'mp3'
			})
		});
		if (!ttsResponse.ok) {
			const errorBody = await ttsResponse.text();
			console.error('Sarvam TTS request failed:', ttsResponse.status, errorBody.slice(0, 500));
			response.status(502).json({ error: 'The voice service could not synthesize this message.' });
			return;
		}

		const data = await ttsResponse.json();
		const audio = data.audios?.[0];
		if (!audio) {
			response.status(502).json({ error: 'The voice service returned no audio.' });
			return;
		}
		response.json({ audio, mimeType: 'audio/mpeg' });
	} catch (error) {
		console.error('Sarvam TTS failed:', error.message);
		response.status(502).json({ error: 'The voice service could not synthesize this message.' });
	}
});

app.post('/api/transcribe', async (request, response) => {
	const requestId = createRequestId();
	const startedAt = Date.now();
	console.log(`[transcribe:${requestId}] request received`, {
		configured: Boolean(client || sarvamApiKey),
		language: request.body?.language || null,
		mimeType: request.body?.mimeType || null,
		audioFieldType: typeof request.body?.audio,
		audioChars: typeof request.body?.audio === 'string' ? request.body.audio.length : 0
	});

	if (!client && !sarvamApiKey) {
		console.error(`[transcribe:${requestId}] no transcription provider is configured`);
		response.status(503).json({ error: 'No voice transcription provider is configured on the backend.' });
		return;
	}

	const audio = request.body?.audio;
	const mimeType = request.body?.mimeType || 'audio/webm';
	const language = request.body?.language === 'ta-IN' ? 'ta' : request.body?.language === 'en-IN' ? 'en' : null;
	const audioMatch = typeof audio === 'string'
		? audio.match(/^data:(audio\/[\w.+-]+)(?:;[\w.+-]+=[\w.+-]+)*;base64,([A-Za-z0-9+/=\r\n]+)$/)
		: null;
	if (!audioMatch || !language) {
		console.error(`[transcribe:${requestId}] invalid payload`, {
			validDataUrl: Boolean(audioMatch),
			language,
			mimeType
		});
		response.status(400).json({ error: 'Audio data is required.' });
		return;
	}

	try {
		const audioBuffer = Buffer.from(audioMatch[2], 'base64');
		const audioType = audioMatch[1] || mimeType;
		const extension = audioType.includes('mp4') ? 'mp4' : audioType.includes('ogg') ? 'ogg' : 'webm';
		const model = process.env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-4o-mini-transcribe';
		console.log(`[transcribe:${requestId}] decoded audio`, {
			bytes: audioBuffer.length,
			audioType,
			extension,
			language,
			model
		});
		let text = '';
		if (!client && sarvamApiKey) {
			const form = new FormData();
			form.append('file', new Blob([audioBuffer], { type: audioType }), `jen-voice.${extension}`);
			form.append('model', process.env.SARVAM_STT_MODEL || 'saaras:v3');
			form.append('language_code', request.body.language === 'ta-IN' ? 'ta-IN' : 'en-IN');
			const sarvamResponse = await fetch('https://api.sarvam.ai/speech-to-text', {
				method: 'POST',
				headers: { 'api-subscription-key': sarvamApiKey },
				body: form
			});
			if (!sarvamResponse.ok) {
				const errorBody = await sarvamResponse.text();
				throw new Error(`Sarvam transcription failed (${sarvamResponse.status}): ${errorBody.slice(0, 300)}`);
			}
			const transcription = await sarvamResponse.json();
			text = transcription.transcript?.trim() || transcription.text?.trim() || '';
		} else {
			const transcription = await client.audio.transcriptions.create({
				file: await toFile(audioBuffer, `jen-voice.${extension}`, { type: audioType }),
				model,
				language
			});
			text = transcription.text?.trim() || '';
		}
		console.log(`[transcribe:${requestId}] OpenAI response received`, {
			textChars: text.length,
			elapsedMs: Date.now() - startedAt
		});
		response.json({ text });
	} catch (error) {
		console.error(`[transcribe:${requestId}] OpenAI transcription failed`, {
			name: error.name,
			message: error.message,
			status: error.status || null,
			code: error.code || null,
			elapsedMs: Date.now() - startedAt
		});
		response.status(502).json({ error: 'The voice transcription service could not process this recording.' });
	}
});

const frontendPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(frontendPath)) {
	app.use(express.static(frontendPath));
	app.use((request, response, next) => {
		if (request.method !== 'GET' || request.path.startsWith('/api/')) {
			next();
			return;
		}
		response.sendFile(path.join(frontendPath, 'index.html'));
	});
}

const server = app.listen(port, '0.0.0.0', () => {
	const address = server.address();
	console.log(`Jen AI backend listening on http://0.0.0.0:${port}`, { address });
});

server.on('error', error => {
	console.error('Jen AI backend failed to bind:', error.code, error.message);
});
