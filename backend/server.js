const cors = require('cors');
const express = require('express');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const OpenAI = require('openai');
const { toFile } = require('openai/uploads');
const {
	database,
	createPasswordHash,
	ensureStore,
	readStore,
	verifyPassword,
	databasePath
} = require('./db');

const app = express();
const port = process.env.PORT || 8787;

app.use(cors(process.env.FRONTEND_URL ? { origin: process.env.FRONTEND_URL } : {}));
app.use(express.json({ limit: '10mb' }));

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
	response.json({ ok: true, configured: Boolean(client || sarvamApiKey), database: databasePath });
});

app.post('/api/generate-product-image', async (request, response) => {
	if (!client) {
		response.status(503).json({ error: 'OPENAI_API_KEY is not configured on the backend.' });
		return;
	}
	const productName = String(request.body?.name || '').trim();
	const category = String(request.body?.category || 'store product').trim();
	if (!productName) {
		response.status(400).json({ error: 'Product name is required.' });
		return;
	}
	try {
		const image = await client.images.generate({
			model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
			prompt: `Create an accurate photorealistic ecommerce product photo of exactly ${productName}. Category: ${category}. Show one clearly recognizable product centered on a clean white studio background. No text, labels, people, or logos.`,
			size: '1024x1024'
		});
		const base64Image = image.data?.[0]?.b64_json;
		if (!base64Image) throw new Error('Image provider returned no image data.');
		response.json({ image: `data:image/png;base64,${base64Image}` });
	} catch (error) {
		console.error('Product image generation failed:', error.message);
		response.status(502).json({ error: 'The product image could not be generated.' });
	}
});

app.get('/api/stores/:businessId', (request, response) => {
	const store = readStore(request.params.businessId);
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
	const businessId = request.params.businessId;
	ensureStore(businessId, shopName, ownerName || '');
	database.prepare('UPDATE stores SET shop_name = ?, owner_name = ?, website_json = COALESCE(?, website_json) WHERE business_id = ?').run(shopName, ownerName || '', website ? JSON.stringify(website) : null, businessId);
	database.prepare('DELETE FROM products WHERE business_id = ?').run(businessId);
	const insertProduct = database.prepare('INSERT INTO products (id, business_id, name, category, price, stock) VALUES (?, ?, ?, ?, ?, ?)');
	const saveProducts = database.transaction(items => items.forEach(product => insertProduct.run(product.id, businessId, product.name || 'Unnamed product', product.category || 'Other', Number(product.price) || 0, Number(product.stock) || 0)));
	saveProducts(products);
	response.json({ store: readStore(businessId) });
});

app.post('/api/stores/:businessId/orders', (request, response) => {
	const businessId = request.params.businessId;
	const store = readStore(businessId);
	if (!store) {
		response.status(404).json({ error: 'Store not found.' });
		return;
	}
	const order = request.body || {};
	if (!order.id || !order.customerName || !Array.isArray(order.items)) {
		response.status(400).json({ error: 'A valid customer order is required.' });
		return;
	}
	database.prepare('INSERT INTO orders (id, business_id, customer_name, customer_phone, total_amount, timestamp, payment_method, status, items_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(order.id, businessId, order.customerName, order.customerPhone || '', Number(order.totalAmount) || 0, new Date(order.timestamp || Date.now()).toISOString(), order.paymentMethod || 'cash', order.status || 'pending', JSON.stringify(order.items));
	response.status(201).json({ order });
});

app.patch('/api/stores/:businessId/orders/:orderId', (request, response) => {
	const businessId = request.params.businessId;
	const store = readStore(businessId);
	if (!store) {
		response.status(404).json({ error: 'Store not found.' });
		return;
	}
	const order = (store.orders || []).find(item => item.id === request.params.orderId);
	if (!order || typeof request.body?.status !== 'string') {
		response.status(400).json({ error: 'A valid order status is required.' });
		return;
	}
		const completedBy = request.body.status === 'completed'
			? String(request.body.completedBy || '').trim().toLowerCase() || null
			: null;
		database.prepare('UPDATE orders SET status = ?, completed_by = ? WHERE business_id = ? AND id = ?').run(request.body.status, completedBy, businessId, request.params.orderId);
	order.status = request.body.status;
		order.completedBy = completedBy;
	response.json({ order });
});

app.post('/api/auth/register', (request, response) => {
	const { email, password, name } = request.body || {};
	const normalizedEmail = String(email || '').trim().toLowerCase();
	if (!name?.trim() || !normalizedEmail || String(password || '').length < 6) {
		response.status(400).json({ error: 'Name, email, and a password of at least 6 characters are required.' });
		return;
	}
	const businessId = `business-${normalizedEmail}`;
	try {
		database.prepare('INSERT INTO accounts (email, password_hash, name, role, business_id) VALUES (?, ?, ?, ?, ?)').run(normalizedEmail, createPasswordHash(password), name.trim(), 'owner', businessId);
		ensureStore(businessId, 'Daily Harvest Grocery', name.trim());
		response.status(201).json({ account: { email: normalizedEmail, name: name.trim(), role: 'owner', businessId } });
	} catch (error) {
		if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') response.status(409).json({ error: 'An account with this email already exists.' });
		else response.status(500).json({ error: 'The account could not be created.' });
	}
});

app.post('/api/auth/login', (request, response) => {
	const email = String(request.body?.email || '').trim().toLowerCase();
	const account = database.prepare(`SELECT accounts.email, accounts.password_hash, accounts.name, accounts.role,
		accounts.business_id AS businessId, stores.owner_name AS ownerName, stores.shop_name AS shopName
		FROM accounts LEFT JOIN stores ON stores.business_id = accounts.business_id
		WHERE accounts.email = ?`).get(email);
	if (!account || !verifyPassword(String(request.body?.password || ''), account.password_hash)) {
		response.status(401).json({ error: 'Email or password is incorrect.' });
		return;
	}
	delete account.password_hash;
	response.json({ account });
});

app.post('/api/auth/reset-password', (request, response) => {
	const email = String(request.body?.email || '').trim().toLowerCase();
	const password = String(request.body?.password || '');
	if (password.length < 6) {
		response.status(400).json({ error: 'Your new password must be at least 6 characters.' });
		return;
	}
	const result = database.prepare('UPDATE accounts SET password_hash = ? WHERE email = ?').run(createPasswordHash(password), email);
	if (!result.changes) response.status(404).json({ error: 'No AppCraft account was found for this email.' });
	else response.json({ ok: true });
});

app.get('/api/stores/:businessId/staff', (request, response) => {
	const staff = database.prepare("SELECT email, name, role, business_id AS businessId FROM accounts WHERE business_id = ? AND role = 'staff' ORDER BY name").all(request.params.businessId);
	response.json({ staff });
});

app.post('/api/stores/:businessId/staff', (request, response) => {
	const { email, password, name } = request.body || {};
	const normalizedEmail = String(email || '').trim().toLowerCase();
	if (!name?.trim() || !normalizedEmail || String(password || '').length < 6) {
		response.status(400).json({ error: 'Name, email, and a password of at least 6 characters are required.' });
		return;
	}
	try {
		database.prepare("INSERT INTO accounts (email, password_hash, name, role, business_id) VALUES (?, ?, ?, 'staff', ?)").run(normalizedEmail, createPasswordHash(password), name.trim(), request.params.businessId);
		response.status(201).json({ account: { email: normalizedEmail, name: name.trim(), role: 'staff', businessId: request.params.businessId } });
	} catch (error) {
		if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') response.status(409).json({ error: 'An account with this email already exists.' });
		else response.status(500).json({ error: 'The staff account could not be created.' });
	}
});

app.delete('/api/stores/:businessId/staff/:email', (request, response) => {
	database.prepare("DELETE FROM accounts WHERE business_id = ? AND role = 'staff' AND email = ?").run(request.params.businessId, request.params.email);
	response.status(204).end();
});

app.post('/api/stores/:businessId/customers/auth', (request, response) => {
	const businessId = request.params.businessId;
	const { email, password, name, phone, mode } = request.body || {};
	const normalizedEmail = String(email || '').trim().toLowerCase();
	if (!normalizedEmail || !password || (mode === 'register' && !name?.trim())) {
		response.status(400).json({ error: 'Name, email, and password are required.' });
		return;
	}
	if (mode === 'register') {
		try {
			database.prepare('INSERT INTO customers (business_id, email, password_hash, name, phone) VALUES (?, ?, ?, ?, ?)').run(businessId, normalizedEmail, createPasswordHash(password), name.trim(), phone || '');
		} catch (error) {
			if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') response.status(409).json({ error: 'An account with this email already exists.' });
			else response.status(500).json({ error: 'The customer account could not be created.' });
			return;
		}
	}
	const customer = database.prepare('SELECT email, name, phone FROM customers WHERE business_id = ? AND email = ?').get(businessId, normalizedEmail);
	if (!customer || !verifyPassword(password, database.prepare('SELECT password_hash FROM customers WHERE business_id = ? AND email = ?').get(businessId, normalizedEmail).password_hash)) {
		response.status(401).json({ error: 'Email or password is incorrect.' });
		return;
	}
	response.json({ customer });
});

app.get('/api/stores/:businessId/customers', (request, response) => {
	const customers = database.prepare(`SELECT customers.email, customers.name, customers.phone,
		COUNT(orders.id) AS ordersCount,
		COALESCE(SUM(CASE WHEN orders.status = 'completed' THEN orders.total_amount ELSE 0 END), 0) AS totalSpent
		FROM customers LEFT JOIN orders ON orders.business_id = customers.business_id AND orders.customer_name = customers.name
		WHERE customers.business_id = ?
		GROUP BY customers.id ORDER BY customers.name`).all(request.params.businessId);
	response.json({ customers });
});

app.get('/api/stores/:businessId/attendance/:email', (request, response) => {
	const record = database.prepare('SELECT clocked_in_at AS clockedInAt FROM attendance WHERE business_id = ? AND staff_email = ?').get(request.params.businessId, request.params.email);
	response.json({ clockedIn: Boolean(record?.clockedInAt), clockedInAt: record?.clockedInAt || null });
});

app.put('/api/stores/:businessId/attendance/:email', (request, response) => {
	const clockedInAt = request.body?.clockedIn ? new Date().toISOString() : null;
	database.prepare('INSERT INTO attendance (business_id, staff_email, clocked_in_at) VALUES (?, ?, ?) ON CONFLICT(business_id, staff_email) DO UPDATE SET clocked_in_at = excluded.clocked_in_at').run(request.params.businessId, request.params.email, clockedInAt);
	response.json({ clockedIn: Boolean(clockedInAt), clockedInAt });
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
