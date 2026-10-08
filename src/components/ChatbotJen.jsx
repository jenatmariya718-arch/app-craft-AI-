import React, { useState, useEffect, useRef } from 'react';
import { formatINR } from '../utils/currency';
import { Mic, MicOff, Send, X, Volume2, VolumeX, Sparkles, HelpCircle } from 'lucide-react';
import { apiUrl } from '../utils/api';

const bilingual = (english, tamil) => `${english}\n\nதமிழ்: ${tamil}`;

const getLocalizedText = (text, language) => {
  if (!text.includes('தமிழ்:')) return text;
  const [english, tamil] = text.split('தமிழ்:');
  const cleanLabel = value => value
    .trim()
    .replace(/^(English response|English|தமிழ் பதில்|Tamil response|Tamil)\s*:?\s*/i, '')
    .trim();
  return cleanLabel(language === 'ta' ? tamil : english);
};

const getOpeningGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return bilingual("Good morning! I'm Jen. How can I help you?", 'காலை வணக்கம்! நான் Jen. உங்களுக்கு எப்படி உதவலாம்?');
  if (hour < 17) return bilingual("Good afternoon! I'm Jen. How can I help you?", 'மதிய வணக்கம்! நான் Jen. உங்களுக்கு எப்படி உதவலாம்?');
  return bilingual("Good evening! I'm Jen. How can I help you?", 'மாலை வணக்கம்! நான் Jen. உங்களுக்கு எப்படி உதவலாம்?');
};

const getLocalFallback = (text, merchantStats, activeView) => getGeneralResponse(text, merchantStats, activeView);

const askOpenAI = async (message, merchantStats, activeView, language) => {
  const response = await fetch(apiUrl('/api/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, merchantStats, activeView, language })
  });

  if (!response.ok) throw new Error('AI request failed');
  const data = await response.json();
  return data.reply;
};

const getGeneralResponse = (text, merchantStats, activeView) => {
  if (text.includes('increase sales') || text.includes('improve sales') || text.includes('more customers') || text.includes('grow my business')) {
    return bilingual(
      `To grow your business, focus on three things: keep your best-selling products in stock, promote them with your website, and make checkout quick on the Customer Ordering App. You currently have ${merchantStats.productsCount} products and ${merchantStats.ordersCount} orders.`,
      `உங்கள் வணிகத்தை வளர்க்க மூன்று விஷயங்களில் கவனம் செலுத்துங்கள்: அதிகம் விற்கும் பொருட்களை stock-ல் வைத்திருங்கள், website மூலம் அவற்றை promote செய்யுங்கள், Customer Ordering App-ல் checkout-ஐ எளிதாக வைத்திருங்கள். தற்போது ${merchantStats.productsCount} பொருட்களும் ${merchantStats.ordersCount} ஆர்டர்களும் உள்ளன.`
    );
  }

  if (text.includes('what should i do') || text.includes('next step') || text.includes('where do i start')) {
    return bilingual(
      'Start by scanning your menu or catalog in Photo to App. Review the products, finalize them, and then open the Customer Ordering App from Active Channels. After that, you can build and publish your website.',
      'Photo to App பகுதியில் உங்கள் menu அல்லது catalog-ஐ scan செய்வதிலிருந்து தொடங்குங்கள். பொருட்களைச் சரிபார்த்து finalize செய்த பிறகு Active Channels-ல் Customer Ordering App-ஐத் திறக்கவும். அதன் பிறகு website-ஐ உருவாக்கி publish செய்யலாம்.'
    );
  }

  if (text.includes('how does this work') || text.includes('how it works') || text.includes('how to use')) {
    return bilingual(
      `You are currently using the Jen Merchant Portal${activeView === 'customer-store' ? ' in the Customer Storefront' : ''}. I can help create your catalog, activate ordering, track ${merchantStats.ordersCount} orders, review ${merchantStats.productsCount} products, and build your public website.`,
      `நீங்கள் தற்போது Jen Merchant Portal-ஐ பயன்படுத்துகிறீர்கள்${activeView === 'customer-store' ? ' Customer Storefront பகுதியில்' : ''}. catalog உருவாக்க, ordering-ஐ activate செய்ய, ${merchantStats.ordersCount} ஆர்டர்களைக் கண்காணிக்க, ${merchantStats.productsCount} பொருட்களைப் பார்க்க மற்றும் public website உருவாக்க நான் உதவுவேன்.`
    );
  }

  if (text.includes('recommend') || text.includes('suggest') || text.includes('best product')) {
    return bilingual(
      'I recommend starting with your products that have the strongest demand and healthy stock. Feature them on your website, add clear prices in INR, and keep one-tap Add and checkout available in the customer app.',
      'அதிக தேவை மற்றும் போதுமான stock உள்ள பொருட்களிலிருந்து தொடங்குங்கள். அவற்றை website-ல் முன்னிலைப்படுத்தி, INR விலைகளைத் தெளிவாகக் காட்டி, customer app-ல் எளிய Add மற்றும் checkout வசதியை வைத்திருங்கள்.'
    );
  }

  return bilingual(
    `I can help with that. I understood your question as: “${text}”. I can answer store, sales, inventory, ordering, website, and customer questions. Tell me what result you want, and I will guide you step by step.`,
    `நான் உதவுகிறேன். உங்கள் கேள்வி: “${text}” என்று புரிந்துகொண்டேன். கடை, விற்பனை, inventory, ordering, website மற்றும் customer தொடர்பான கேள்விகளுக்கு பதிலளிக்க முடியும். நீங்கள் விரும்பும் முடிவைச் சொல்லுங்கள்; படிப்படியாக வழிகாட்டுகிறேன்.`
  );
};

export default function ChatbotJen({ 
  onTriggerWebsite, 
  onTriggerPhotoUpload, 
  merchantStats, 
  hasGeneratedApp,
  activeView, 
  setActiveView 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      sender: 'jen', 
      text: bilingual("Hi, I'm Jen, your AI business assistant! 🌟 I can help you build websites, analyze menu photos to build customer ordering systems, or answer questions about your store. Try saying or typing 'create a grocery website'!", 'வணக்கம், நான் உங்கள் AI வணிக உதவியாளர் Jen! 🌟 இணையதளம் உருவாக்கவும், மெனு புகைப்படங்களை ஆய்வு செய்து வாடிக்கையாளர் ஆர்டர் செயலியை உருவாக்கவும், உங்கள் கடை பற்றிய கேள்விகளுக்கு பதிலளிக்கவும் நான் உதவுவேன். “create a grocery website” என்று சொல்லிப் பாருங்கள்!'),
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [chatLanguage, setChatLanguage] = useState('ta');
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef('');
  const recognitionErrorRef = useRef('');
  const messageSequenceRef = useRef(1);

  useEffect(() => {
    if (isMuted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [isMuted]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Text-To-Speech function
  const speak = (text) => {
    if (isMuted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Stop current speech
    
    const voices = window.speechSynthesis.getVoices();
    const englishText = text.includes('தமிழ்:') ? text.split('தமிழ்:')[0].trim() : text;
    const tamilText = text.includes('தமிழ்:') ? text.split('தமிழ்:').pop().trim() : '';
    const clean = value => value
      .replace(/[*_#`~[\]]/g, '')
      .replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g, '');
    const preferredVoice = (language, names) => voices.find(voice => {
      const voiceLanguage = voice.lang?.toLowerCase() || '';
      const voiceName = voice.name?.toLowerCase() || '';
      return voiceLanguage.startsWith(language) && names.some(name => voiceName.includes(name));
    }) || voices.find(voice => voice.lang?.toLowerCase().startsWith(language));
    const englishVoice = preferredVoice('en', ['samantha', 'ava', 'karen', 'moira', 'daniel', 'google us english']);
    const tamilVoice = preferredVoice('ta', ['vani', 'tamil', 'google tamil']);
    const selectedText = chatLanguage === 'ta' ? tamilText || englishText : englishText;
    const selectedLanguage = chatLanguage === 'ta' ? 'ta-IN' : 'en-US';
    const selectedVoice = selectedLanguage === 'ta-IN' ? tamilVoice : englishVoice;

    if (selectedLanguage === 'ta-IN' && !selectedVoice) {
      fetch(apiUrl('/api/speak'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean(selectedText), language: 'ta' })
      })
        .then(response => response.ok ? response.json() : Promise.reject(new Error('Tamil TTS request failed')))
        .then(data => {
          if (isMuted || !data.audio) return;
          const audio = new Audio(`data:${data.mimeType || 'audio/mpeg'};base64,${data.audio}`);
          audio.play().catch(error => console.warn('[Jen voice] Tamil audio playback blocked', error));
        })
        .catch(error => console.warn('[Jen voice] Tamil TTS fallback failed', error));
      return;
    }

    const utterances = [{ text: clean(selectedText), lang: selectedLanguage, voice: selectedVoice }].filter(item => item.text);

    const speakNext = index => {
      if (isMuted || !utterances[index]) return;
      const utterance = new SpeechSynthesisUtterance(utterances[index].text);
      utterance.lang = utterances[index].lang;
      utterance.voice = utterances[index].voice || null;
      utterance.rate = utterances[index].lang === 'ta-IN' ? 0.9 : 0.95;
      utterance.pitch = 1.0;
      utterance.onend = () => speakNext(index + 1);
      window.speechSynthesis.speak(utterance);
    };

    speakNext(0);
  };

  const speakOpeningGreeting = text => {
    if (isMuted) return;
    if (!('speechSynthesis' in window)) {
      speak(text);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text.split('தமிழ்:')[0].trim());
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find(voice => voice.lang?.toLowerCase().startsWith('en')) || null;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const addMessage = (sender, text, { shouldSpeak = true } = {}) => {
    const newMsg = {
      id: `${Date.now()}-${messageSequenceRef.current++}`,
      sender,
      text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMsg]);
    if (sender === 'jen' && shouldSpeak) {
      speak(text);
    }
  };

  const handleSend = (textToSend) => {
    const query = (textToSend || inputValue).trim();
    if (!query) return;

    // Add user message
    addMessage('user', query);
    setInputValue('');

    // Process Bot Response
    setTimeout(() => {
      processCommand(query.toLowerCase());
    }, 800);
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
      return;
    }

    setVoiceTranscript('');
    finalTranscriptRef.current = '';
    recognitionErrorRef.current = '';
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = chatLanguage === 'ta' ? 'ta-IN' : 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = event => {
        let transcript = '';
        let finalTranscript = '';
        for (let index = 0; index < event.results.length; index += 1) {
          const result = event.results[index];
          transcript += result[0].transcript;
          if (result.isFinal) finalTranscript += `${result[0].transcript} `;
        }
        finalTranscriptRef.current = finalTranscript;
        setVoiceTranscript(transcript.trim());
      };
      recognition.onerror = event => {
        if (event.error === 'aborted') return;
        recognitionErrorRef.current = event.error;
        console.warn('[Jen voice] speech recognition failed', event.error);
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        const transcript = finalTranscriptRef.current.trim();
        if (transcript) {
          handleSend(transcript);
          return;
        }
        const error = recognitionErrorRef.current;
        const message = error === 'not-allowed' || error === 'service-not-allowed'
          ? bilingual('Microphone access is blocked. Allow microphone access for this site in your browser settings, then try again.', 'Microphone அணுகல் தடுக்கப்பட்டுள்ளது. Browser settings-ல் இந்த site-க்கு microphone அனுமதி வழங்கி மீண்டும் முயற்சிக்கவும்.')
          : bilingual('I could not hear any words. Check your microphone, speak clearly, and try again.', 'எந்த வார்த்தைகளையும் கேட்க முடியவில்லை. Microphone-ஐ சரிபார்த்து, தெளிவாகப் பேசி மீண்டும் முயற்சிக்கவும்.');
        addMessage('jen', message);
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setIsListening(true);
      } catch (error) {
        recognitionRef.current = null;
        setIsListening(false);
        console.error('Could not start speech recognition', error);
        addMessage('jen', bilingual('Speech recognition could not start. Check microphone permissions and try again.', 'குரல் அறிதலைத் தொடங்க முடியவில்லை. Microphone அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'));
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      addMessage('jen', bilingual('Voice recognition is not supported in this browser. Use the latest Chrome or Safari, or type your message.', 'இந்த browser-ல் குரல் அறிதல் ஆதரிக்கப்படவில்லை. Latest Chrome அல்லது Safari பயன்படுத்தவும் அல்லது செய்தியைத் தட்டச்சு செய்யவும்.'));
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = event => {
          if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach(track => track.stop());
          setIsListening(false);
          const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          if (!audioBlob.size) {
            addMessage('jen', bilingual('No audio was recorded. Check your microphone and try again.', 'குரல் பதிவு ஆகவில்லை. Microphone-ஐ சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'));
            return;
          }
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const response = await fetch(apiUrl('/api/transcribe'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audio: reader.result, mimeType: audioBlob.type, language: chatLanguage === 'ta' ? 'ta-IN' : 'en-IN' })
              });
              const data = await response.json();
              if (!response.ok) throw new Error(data.error || `Transcription failed (${response.status})`);
              if (data.text?.trim()) {
                setVoiceTranscript(data.text.trim());
                handleSend(data.text.trim());
              } else {
                addMessage('jen', bilingual('I could not hear any words. Speak clearly and try again.', 'எந்த வார்த்தைகளையும் கேட்க முடியவில்லை. தெளிவாகப் பேசி மீண்டும் முயற்சிக்கவும்.'));
              }
            } catch (error) {
              console.error('Voice transcription failed', error);
              const errorMessage = error.message?.includes('configured')
                ? bilingual('Voice transcription is not configured on the backend. Configure a speech transcription provider and restart the backend.', 'Backend-ல் குரல் அறிதல் அமைக்கப்படவில்லை. Speech transcription provider-ஐ அமைத்து backend-ஐ மீண்டும் தொடங்கவும்.')
                : error.message === 'Failed to fetch'
                  ? bilingual('Jen backend is not running. Start it with `cd backend && npm start`, then try again.', 'Jen backend இயங்கவில்லை. `cd backend && npm start` கட்டளையை இயக்கி மீண்டும் முயற்சிக்கவும்.')
                  : bilingual('Voice transcription failed. Check microphone access and try again.', 'குரல் அறிதல் தோல்வியடைந்தது. Microphone அணுகலைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.');
              addMessage('jen', errorMessage);
            }
          };
          reader.readAsDataURL(audioBlob);
        };
        recorder.start();
        setIsListening(true);
      })
      .catch(error => {
        console.error('Could not access microphone', error);
        setIsListening(false);
        addMessage('jen', bilingual('Microphone access was denied or unavailable. Allow access for this site and try again.', 'Microphone அணுகல் மறுக்கப்பட்டது அல்லது கிடைக்கவில்லை. இந்த site-க்கு அனுமதி வழங்கி மீண்டும் முயற்சிக்கவும்.'));
      });
  };

  const processCommand = (text) => {
    const asksForOrderingApp = text.includes('ordering app') || text.includes('customer app') || text.includes('customer ordering') || text.includes('active channel');
    const asksToOpenApp = text.includes('open app') || text.includes('open ordering') || text.includes('view storefront') || text.includes('customer storefront');
    const asksForDashboard = text.includes('dashboard') || text.includes('home') || text.includes('merchant portal');
    const asksForSalesInsights = text.includes('sales insights') || text.includes('sales report') || text.includes('best sellers') || text.includes('best-selling') || text.includes('weekly revenue');
    const asksForStaffManagement = text.includes('manage staff') || text.includes('staff management') || text.includes('add staff') || text.includes('employee');
    const asksForStaffOrders = text.includes('staff order desk') || text.includes('process orders') || text.includes('cash received') || text.includes('accept orders');
    const asksAboutOrders = text.includes('order') || text.includes('purchase') || text.includes('checkout');
    const asksAboutCurrency = text.includes('rupee') || text.includes('rupees') || text.includes('inr') || text.includes('currency') || text.includes('dollar');
    const asksAboutWebsite = text.includes('website') || text.includes('web store') || text.includes('online store');

    if (asksForStaffManagement) {
      setActiveView('staff-management');
      addMessage('jen', bilingual('I opened Manage Staff. From there you can add employee accounts and give your team access to orders, stock, and cash confirmation.', 'Manage Staff பகுதியைத் திறந்துள்ளேன். அங்கு ஊழியர் கணக்குகளைச் சேர்த்து, orders, stock மற்றும் cash confirmation அணுகலை வழங்கலாம்.'));
      return;
    }

    if (asksForStaffOrders) {
      setActiveView('staff-orders');
      addMessage('jen', bilingual('I opened the Staff Order Desk. Your team can accept orders, update progress, confirm cash received, and mark orders completed.', 'Staff Order Desk-ஐத் திறந்துள்ளேன். உங்கள் குழு orders-ஐ ஏற்று, நிலையை மாற்றி, cash received-ஐ உறுதிசெய்து, orders-ஐ completed எனக் குறிக்கலாம்.'));
      return;
    }

    if (asksForSalesInsights) {
      setActiveView('sales-insights');
      addMessage('jen', bilingual('I opened Sales Insights. You can review weekly revenue, best-selling products, product order counts, and items with no completed sales.', 'Sales Insights-ஐத் திறந்துள்ளேன். weekly revenue, அதிகம் விற்கும் பொருட்கள், product order counts மற்றும் completed sale இல்லாத பொருட்களைப் பார்க்கலாம்.'));
      return;
    }

    if (asksForDashboard && !asksAboutOrders && !asksAboutWebsite) {
      setActiveView('dashboard');
      addMessage('jen', bilingual('I opened your Dashboard Hub. You can see revenue, orders, customers, products, recent orders, and launch the main store tools from there.', 'உங்கள் Dashboard Hub-ஐத் திறந்துள்ளேன். revenue, orders, customers, products, recent orders மற்றும் முக்கிய store tools-ஐ அங்கிருந்து பார்க்கலாம்.'));
      return;
    }

    if (asksForOrderingApp || asksToOpenApp) {
      if (asksToOpenApp && hasGeneratedApp) {
        setActiveView('customer-store');
        addMessage('jen', bilingual('Your customer ordering app is open now. Customers can browse products, add items to the cart, and place orders from the storefront.', 'உங்கள் வாடிக்கையாளர் ஆர்டர் செயலி இப்போது திறக்கப்பட்டுள்ளது. வாடிக்கையாளர்கள் பொருட்களைப் பார்த்து, கார்ட்டில் சேர்த்து, கடை பக்கத்திலிருந்து ஆர்டர் செய்யலாம்.'));
      } else if (hasGeneratedApp) {
        addMessage('jen', bilingual('Your customer ordering app is active. You can open it from the Active Channels section, or say “open my ordering app”.', 'உங்கள் வாடிக்கையாளர் ஆர்டர் செயலி செயலில் உள்ளது. Active Channels பகுதியில் இருந்து அதைத் திறக்கலாம் அல்லது “open my ordering app” என்று சொல்லலாம்.'));
      } else {
        onTriggerPhotoUpload();
        addMessage('jen', bilingual('Your ordering app is not active yet, so I opened the Photo to App setup. Upload a menu or try the demo catalog, review the products, and finalize it to activate the channel.', 'உங்கள் ஆர்டர் செயலி இன்னும் செயலில் இல்லை. அதனால் Photo to App அமைப்பைத் திறந்துள்ளேன். மெனுவை பதிவேற்றவும் அல்லது demo catalog-ஐ முயற்சிக்கவும், பொருட்களைச் சரிபார்த்து finalize செய்தால் channel செயலில் வரும்.'));
      }
      return;
    }

    if (asksAboutCurrency) {
      addMessage('jen', bilingual('All product prices, cart totals, sales, and order amounts are shown in Indian rupees (INR).', 'அனைத்து பொருட்களின் விலைகள், கார்ட் மொத்தம், விற்பனை மற்றும் ஆர்டர் தொகைகள் இந்திய ரூபாய் (INR) வடிவில் காட்டப்படுகின்றன.'));
      return;
    }

    if (asksAboutOrders) {
      if (activeView === 'customer-store') {
        addMessage('jen', bilingual('To place an order, add a product to the cart, open the cart, enter the checkout details, and choose Confirm & Place Order.', 'ஆர்டர் செய்ய ஒரு பொருளை கார்ட்டில் சேர்த்து, கார்ட்டைத் திறந்து, checkout விவரங்களை உள்ளிட்டு Confirm & Place Order என்பதைத் தேர்ந்தெடுக்கவும்.'));
      } else {
        setActiveView('dashboard');
        addMessage('jen', bilingual(`Your dashboard currently has ${merchantStats.ordersCount} orders. Open the Customer Ordering App to create a new order, and completed orders will appear in Recent Orders.`, `உங்கள் dashboard-ல் தற்போது ${merchantStats.ordersCount} ஆர்டர்கள் உள்ளன. புதிய ஆர்டர் உருவாக்க Customer Ordering App-ஐத் திறக்கவும்; முடிந்த ஆர்டர்கள் Recent Orders பகுதியில் தோன்றும்.`));
      }
      return;
    }

    if (asksAboutWebsite) {
      onTriggerWebsite('grocery');
      addMessage('jen', bilingual('I opened the AI Website Builder. You can customize the store name, content, theme, and extra features, then publish the storefront.', 'AI Website Builder-ஐத் திறந்துள்ளேன். கடை பெயர், உள்ளடக்கம், theme மற்றும் கூடுதல் அம்சங்களை மாற்றி storefront-ஐ publish செய்யலாம்.'));
      return;
    }

    // 1. Create Website command
    const requestsWebsite = /\b(create|build|generate|make)\b(?:\s+(?:me|the|a|an|my|us|our|for|please|\w+)){0,6}\s+website\b/.test(text);
    if (requestsWebsite) {
      let type = 'grocery';
      // Detect shop type from keywords — supports 15+ business types
      if (text.includes('bakery') || text.includes('bread') || text.includes('pastry')) type = 'bakery';
      else if (text.includes('cafe') || text.includes('coffee') || text.includes('tea shop')) type = 'cafe';
      else if (text.includes('fashion') || text.includes('clothing') || text.includes('boutique') || text.includes('apparel') || text.includes('garment')) type = 'clothing';
      else if (text.includes('restaurant') || text.includes('diner') || text.includes('eatery') || text.includes('food')) type = 'restaurant';
      else if (text.includes('pharmacy') || text.includes('medical') || text.includes('medicine') || text.includes('drug store') || text.includes('chemist')) type = 'pharmacy';
      else if (text.includes('electronic') || text.includes('gadget') || text.includes('mobile shop') || text.includes('tech shop') || text.includes('computer')) type = 'electronics';
      else if (text.includes('book') || text.includes('library') || text.includes('stationery')) type = 'bookstore';
      else if (text.includes('hardware') || text.includes('tool') || text.includes('building material') || text.includes('plumbing')) type = 'hardware';
      else if (text.includes('jewel') || text.includes('jewelry') || text.includes('gold') || text.includes('diamond') || text.includes('ornament')) type = 'jewelry';
      else if (text.includes('salon') || text.includes('beauty') || text.includes('hair') || text.includes('spa') || text.includes('parlour') || text.includes('parlor')) type = 'salon';
      else if (text.includes('florist') || text.includes('flower') || text.includes('floral') || text.includes('plant')) type = 'florist';
      else if (text.includes('pet') || text.includes('animal') || text.includes('dog') || text.includes('cat')) type = 'petshop';
      else if (text.includes('toy') || text.includes('game') || text.includes('kids') || text.includes('children')) type = 'toystore';
      else if (text.includes('furniture') || text.includes('home decor') || text.includes('interior') || text.includes('sofa')) type = 'furniture';
      else if (text.includes('sport') || text.includes('fitness') || text.includes('gym') || text.includes('exercise')) type = 'sports';
      else if (text.includes('grocery') || text.includes('supermarket') || text.includes('vegetable') || text.includes('fruit')) type = 'grocery';

      // Parse extra features
      const features = {
        promoBanner: text.includes('promo') || text.includes('banner') || text.includes('announcement') || text.includes('offer'),
        testimonials: text.includes('testimonial') || text.includes('review') || text.includes('rating') || text.includes('recommendation'),
        newsletter: text.includes('newsletter') || text.includes('subscribe') || text.includes('email'),
        businessHours: text.includes('hour') || text.includes('time') || text.includes('contact') || text.includes('address') || text.includes('phone'),
        liveChat: text.includes('chat') || text.includes('message') || text.includes('talk') || text.includes('messenger')
      };

      const activeFeaturesList = Object.keys(features).filter(k => features[k]);

      onTriggerWebsite(type, features);

      const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);
      let responseMsg = `Perfect! I've automatically launched the AI Website Builder. I designed a gorgeous ${typeLabel} shop website for you.`;
      if (activeFeaturesList.length > 0) {
        const featureNames = activeFeaturesList.map(f => {
          if (f === 'promoBanner') return 'Promo Banner';
          if (f === 'testimonials') return 'Customer Testimonials';
          if (f === 'newsletter') return 'Newsletter Signup';
          if (f === 'businessHours') return 'Store Hours & Contact Info';
          if (f === 'liveChat') return 'Live Chat Widget';
          return f;
        });
        responseMsg += ` I have also pre-configured the following features based on your request: ${featureNames.join(', ')}.`;
      }
      responseMsg += ` You can customize all settings on the left panel, and preview the live website (including the automatic QR code at the bottom) immediately!`;
      
      addMessage('jen', bilingual(responseMsg, `உங்களுக்காக ${typeLabel} கடை இணையதளத்தை உருவாக்கியுள்ளேன். இடது பக்கத்தில் அமைப்புகளை மாற்றி, உடனே preview செய்து publish செய்யலாம்.`));
      return;
    }

    // 2. Photo upload command
    if (text.includes('photo') || text.includes('upload') || text.includes('menu') || text.includes('ocr') || text.includes('image')) {
      onTriggerPhotoUpload();
      addMessage('jen', bilingual("Great! I've opened the 'Photo to App' wizard. Please upload a photo of your product menu or inventory list, and my vision AI will generate your customer ordering app and merchant catalog in seconds!", 'சிறப்பு! Photo to App wizard-ஐத் திறந்துள்ளேன். உங்கள் பொருள் மெனு அல்லது inventory பட்டியலின் புகைப்படத்தைப் பதிவேற்றுங்கள்; vision AI சில வினாடிகளில் customer ordering app மற்றும் merchant catalog-ஐ உருவாக்கும்.'));
      return;
    }

    if (text.includes('suggest') || text.includes('recommend') || text.includes('what should i do') || text.includes('improve') || text.includes('advice')) {
      addMessage('jen', bilingual(
        `Here are three practical next steps: promote ${merchantStats.bestSellingProduct || 'your best-selling product'}, review ${merchantStats.leastSellingProduct || 'products with low sales'} and keep the stock ready, and schedule a peak-time offer around ${merchantStats.peakOrderingTime || 'your busiest ordering time'}. Today sales are ${formatINR(merchantStats.todaySales || 0)} from ${merchantStats.customerCount || 0} customers.`,
        `மூன்று பயனுள்ள அடுத்த படிகள்: ${merchantStats.bestSellingProduct || 'அதிகம் விற்கும் பொருளை'} promote செய்யுங்கள், ${merchantStats.leastSellingProduct || 'குறைவாக விற்கும் பொருட்களை'} review செய்து stock வைத்திருங்கள், மேலும் ${merchantStats.peakOrderingTime || 'அதிக ஆர்டர் நேரத்தில்'} offer கொடுக்குங்கள். இன்று ${merchantStats.customerCount || 0} customers-இலிருந்து ${formatINR(merchantStats.todaySales || 0)} sales கிடைத்துள்ளது.`
      ));
      return;
    }

    // 3. Question about sales or dashboard
    if (text.includes('sales') || text.includes('revenue') || text.includes('earn') || text.includes('make money')) {
      addMessage('jen', bilingual(`Your sales snapshot: today ${formatINR(merchantStats.todaySales || 0)}, this week ${formatINR(merchantStats.weeklySales || 0)}, and this month ${formatINR(merchantStats.monthlySales || 0)}. Best seller: ${merchantStats.bestSellingProduct || 'not available'}. Peak ordering time: ${merchantStats.peakOrderingTime || 'not available'}.`, `உங்கள் sales நிலவரம்: இன்று ${formatINR(merchantStats.todaySales || 0)}, இந்த வாரம் ${formatINR(merchantStats.weeklySales || 0)}, இந்த மாதம் ${formatINR(merchantStats.monthlySales || 0)}. Best seller: ${merchantStats.bestSellingProduct || 'தகவல் இல்லை'}. Peak ordering time: ${merchantStats.peakOrderingTime || 'தகவல் இல்லை'}.`));
      return;
    }

    // 4. Question about inventory / stock
    if (text.includes('inventory') || text.includes('stock') || text.includes('items') || text.includes('products')) {
      addMessage('jen', bilingual(`You currently have ${merchantStats.productsCount} products active in your catalog. You can add more manually, or let me scan a photo of your printed menu to import them all at once!`, `உங்கள் catalog-ல் தற்போது ${merchantStats.productsCount} பொருட்கள் செயலில் உள்ளன. மேலும் பொருட்களை கைமுறையாகச் சேர்க்கலாம் அல்லது அச்சிடப்பட்ட மெனு புகைப்படத்தை scan செய்து அனைத்தையும் ஒரே நேரத்தில் import செய்யலாம்!`));
      return;
    }

    // 5. Help / Greeting
    if (text.includes('help') || text.includes('what can you do') || text.includes('features')) {
      addMessage('jen', bilingual("Here's everything I can help you do:\n\n**Build your store**\n• Create a grocery, bakery, cafe, restaurant, pharmacy, clothing, electronics, bookstore, hardware, jewelry, salon, florist, pet shop, toy, furniture, or sports website.\n• Upload or scan a menu photo with Photo to App.\n• Review, edit, add, or remove catalog products, prices, categories, and stock.\n• Activate the customer ordering app from the scanned catalog.\n\n**Run your business**\n• Open the Dashboard Hub and review revenue, orders, customers, and inventory.\n• Open Sales Insights to see weekly revenue, best sellers, and products with no sales.\n• Open the Customer Storefront to browse products, search, filter, use the cart, and place cash orders.\n• Open Staff Order Desk to accept orders, update progress, confirm cash, and complete orders.\n• Open Manage Staff to add employee accounts for orders and stock access.\n\n**Customize and publish**\n• Open the AI Website Builder.\n• Change store name, headings, story, benefits, calls to action, theme, templates, contact details, hours, promotions, testimonials, newsletter, and live chat.\n• Preview on desktop or mobile and publish the storefront.\n\nTry saying: **“open sales insights”**, **“manage staff”**, **“process orders”**, **“upload my menu”**, or **“create a cafe website with promotions.”**", 'நான் செய்யக்கூடிய அனைத்தும்:\n\n**கடையை உருவாக்குதல்**\n• grocery, bakery, cafe, restaurant, pharmacy, clothing, electronics, bookstore, hardware, jewelry, salon, florist, pet shop, toy, furniture அல்லது sports website உருவாக்கலாம்.\n• Photo to App மூலம் menu புகைப்படத்தை upload அல்லது scan செய்யலாம்.\n• catalog products, prices, categories மற்றும் stock-ஐ review, edit, add அல்லது remove செய்யலாம்.\n• scan செய்த catalog-இலிருந்து customer ordering app-ஐ activate செய்யலாம்.\n\n**வணிகத்தை நடத்துதல்**\n• Dashboard Hub-ல் revenue, orders, customers மற்றும் inventory-ஐப் பார்க்கலாம்.\n• Sales Insights-ல் weekly revenue, best sellers மற்றும் sales இல்லாத products-ஐப் பார்க்கலாம்.\n• Customer Storefront-ல் products-ஐத் தேடி, filter செய்து, cart பயன்படுத்தி cash order செய்யலாம்.\n• Staff Order Desk-ல் orders-ஐ ஏற்று, status மாற்றி, cash உறுதிசெய்து complete செய்யலாம்.\n• Manage Staff-ல் employee accounts-ஐச் சேர்க்கலாம்.\n\n**Customize மற்றும் publish**\n• AI Website Builder-ஐத் திறக்கலாம்.\n• store name, text, theme, templates, contact details, promotions, testimonials, newsletter மற்றும் live chat-ஐ மாற்றலாம்.\n• desktop அல்லது mobile preview செய்து storefront-ஐ publish செய்யலாம்.'));
      return;
    }

    // Default conversational responses use the backend AI when configured.
    if (text.includes('hello') || text.includes('hi') || text.includes('hey') || text.includes('jen')) {
      addMessage('jen', bilingual("Hello! I'm ready to help you set up or manage your store. Would you like me to generate a customer storefront website, or upload a menu photo first?", 'வணக்கம்! உங்கள் கடையை அமைக்கவும் நிர்வகிக்கவும் நான் தயாராக இருக்கிறேன். Customer storefront website உருவாக்கவா அல்லது முதலில் மெனு புகைப்படத்தைப் பதிவேற்றவா?'));
      return;
    }

    if (text.includes('thank') || text.includes('awesome') || text.includes('great') || text.includes('cool')) {
      addMessage('jen', bilingual("You're very welcome! I'm happy to help. Let me know if you want to deploy your store online or modify any inventory items!", 'மிக்க நன்றி! உதவுவதில் மகிழ்ச்சி. உங்கள் கடையை online-ல் வெளியிட வேண்டுமா அல்லது inventory பொருட்களை மாற்ற வேண்டுமா என்று சொல்லுங்கள்!'));
      return;
    }

    // Keep the local response available when the backend is unavailable.
    askOpenAI(text, merchantStats, activeView, chatLanguage)
      .then(reply => addMessage('jen', reply))
      .catch(() => addMessage('jen', getLocalFallback(text, merchantStats, activeView)));
  };

  return (
    <>
      {/* Floating Chat Trigger button */}
      {!isOpen && (
        <button
          onClick={() => {
            const greeting = getOpeningGreeting();
            setIsOpen(true);
            addMessage('jen', greeting, { shouldSpeak: false });
            speakOpeningGreeting(greeting);
          }}
          className="voice-assistant-trigger fixed bottom-4 right-4 z-50 flex h-16 w-16 items-center justify-center rounded-full text-white focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 motion-button animate-float sm:bottom-6 sm:right-6 sm:h-20 sm:w-20"
          aria-label="Open Jen AI mentor"
          title="Ask Jen AI mentor"
        >
          <div className="voice-assistant-logo relative flex h-11 w-11 items-center justify-center rounded-full">
            <Sparkles className="h-6 w-6 animate-pulse-slow" strokeWidth={1.8} />
            <span className="voice-orb-typing absolute -right-3 -top-2 flex h-5 items-center gap-0.5 rounded-full px-1.5" aria-hidden="true">
              <i /><i /><i />
            </span>
          </div>
        </button>
      )}

      {/* Main Chat Interface */}
      {isOpen && (
        <div className="fixed bottom-3 right-6 z-50 flex h-[500px] w-96 flex-col rounded-2xl border border-slate-100 bg-white shadow-2xl overflow-hidden animate-fade-in-up">
          
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
            <div className="flex items-center space-x-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-2 ring-white/20">
                <Mic className="h-5 w-5 text-cyan-200 animate-pulse-slow" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-white"></span>
              </div>
              <div>
                <h3 className="font-semibold text-sm">Jen AI Assistant</h3>
                <p className="text-[10px] text-indigo-100">Ready to build your website</p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5">
              <button 
                onClick={() => setIsMuted(!isMuted)} 
                className="rounded-lg p-1.5 hover:bg-white/10 transition-colors"
                title={isMuted ? "Unmute Voice" : "Mute Voice"}
              >
                {isMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
              </button>
              <button 
                onClick={() => setIsOpen(false)} 
                className="rounded-lg p-1.5 hover:bg-white/10 transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Quick suggestions banner */}
          <div className="bg-indigo-50 border-b border-indigo-100/50 px-4 py-2 flex items-center space-x-2 overflow-x-auto whitespace-nowrap">
            <HelpCircle className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
            <span className="text-[10px] text-indigo-700 font-medium">Try:</span>
            <button 
              onClick={() => handleSend("Create a grocery website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              🛒 Grocery
            </button>
            <button 
              onClick={() => handleSend("Create a pharmacy website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              💊 Pharmacy
            </button>
            <button 
              onClick={() => handleSend("Create a cafe website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              ☕ Café
            </button>
            <button 
              onClick={() => handleSend("Create an electronics website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              📱 Electronics
            </button>
            <button 
              onClick={() => handleSend("Create a bakery website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              🍞 Bakery
            </button>
            <button 
              onClick={() => handleSend("Create a salon website")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              💇 Salon
            </button>
            <button 
              onClick={() => handleSend("Upload menu photo")}
              className="text-[10px] bg-white border border-indigo-200 hover:border-indigo-400 rounded px-2 py-0.5 text-indigo-600 transition-colors flex-shrink-0"
            >
              📷 Upload Menu
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex animate-fade-in-up ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    msg.sender === 'user' 
                      ? 'bg-indigo-600 text-white rounded-br-none' 
                      : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none font-normal'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{msg.sender === 'jen' ? getLocalizedText(msg.text, chatLanguage) : msg.text}</p>
                  <span className={`block text-[9px] mt-1 text-right ${
                    msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'
                  }`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Panel */}
          <div className="border-t border-slate-100 p-3 bg-white">
            {isListening && (
              <div className="mb-3 space-y-2">
                <div className="voice-stage">
                  <span className="voice-ripple" />
                  <span className="voice-ripple voice-ripple-delay" />
                  <div className="voice-core" aria-hidden="true"><MicOff className="h-5 w-5" /></div>
                  <div className="voice-wave" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6, 7].map(index => <span key={index} />)}
                  </div>
                </div>
                <div className="voice-transcript rounded-xl px-3 py-2 text-xs text-rose-800">
                  <span className="font-bold">Live transcript</span>
                  <p className="mt-1 min-h-4 leading-relaxed">{voiceTranscript || 'Listening for your next instruction...'}</p>
                </div>
              </div>
            )}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={toggleListening}
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                  isListening 
                    ? 'bg-rose-500 text-white animate-pulse motion-button' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
                }`}
                title={isListening ? "Listening... click to stop" : "Speak to Jen"}
              >
                {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={() => setChatLanguage(language => language === 'ta' ? 'en' : 'ta')}
                className="h-10 flex-shrink-0 rounded-xl bg-slate-100 px-2 text-[10px] font-bold text-slate-600 hover:bg-slate-200"
                title="Switch Jen text, voice, and microphone language"
              >
                {chatLanguage === 'ta' ? 'தமிழ்' : 'EN'}
              </button>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isListening ? "Listening..." : "Ask Jen to create a website..."}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!inputValue.trim()}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 motion-button"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </div>
            {isListening && (
              <div className="text-center text-[10px] text-rose-500 font-semibold animate-pulse mt-1.5">
                Jen is listening... speak clearly now.
              </div>
            )}
          </div>

        </div>
      )}
    </>
  );
}
