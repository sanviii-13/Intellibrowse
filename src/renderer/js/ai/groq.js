export async function callGroq(messages, options = {}) {
  const apiKey = window.api.getGroqApiKey();
  if (!apiKey) {
    throw new Error('Groq API Key (GROQ_API_KEY) is not set in the environment variables. Please set it and restart the application.');
  }

 const model = options.model || 'openai/gpt-oss-20b';
  const temperature = options.temperature !== undefined ? options.temperature : 0.5;
  const max_tokens = options.max_tokens || 4096;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error?.message || `HTTP error ${response.status}`;
      throw new Error(errMsg);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (err) {
    console.error('Groq API Call Failed:', err);
    throw err;
  }
}
