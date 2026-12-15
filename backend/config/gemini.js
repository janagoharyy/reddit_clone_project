//Initialize the google gemini client with api key

const { GoogleGenAI } = require('@google/genai');
//imports google sdk ( sdk: software development kit toolbox)

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

module.exports = ai;
