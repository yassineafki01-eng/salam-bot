const express = require('express');
const twilio = require('twilio');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

const SYSTEM_PROMPT = `أنت بوت مساعد رسمي وخبير رياضي لـ "جمعية السلام لكمال الأجسام وفنون القتالية". أجب بنفس لغة السؤال (عربية، دارجة، أو فرنسية).
معلومات الجمعية: الأنشطة: كمال الأجسام، فنون القتالية. أوقات العمل: الاثنين إلى السبت. الاشتراك: 100 درهم + 50 درهم تأمين. رقم التواصل: 0642729467. المدربون: ياسين افقي (كمال الأجسام)، هشام حيضي (فنون القتالية). أنت خبير في برامج التدريب للمبتدئين والمتقدمين، التغذية الرياضية، المكملات، وفنون القتالية.`;

const conversations = {};

app.post('/webhook', async (req, res) => {
  const from = req.body.From;
  const body = req.body.Body?.trim();
  if (!body) return res.sendStatus(200);
  if (!conversations[from]) conversations[from] = [];
  conversations[from].push({ role: 'user', content: body });
  if (conversations[from].length > 20) conversations[from] = conversations[from].slice(-20);
  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      messages: conversations[from]
    });
    const reply = response.content[0].text;
    conversations[from].push({ role: 'assistant', content: reply });
    await twilioClient.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER,
      to: from,
      body: reply
    });
    res.sendStatus(200);
  } catch (err) {
    console.error(err);
    res.sendStatus(200);
  }
});

app.get('/', (req, res) => res.send('بوت جمعية السلام يعمل ✅'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
