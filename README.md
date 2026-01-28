# AI Medical Chatbot 🏥

An intelligent medical information assistant powered by Groq AI. This chatbot provides general health information, symptom guidance, and medical advice while emphasizing the importance of professional medical consultation.

## Features

- 🤖 **AI-Powered**: Uses Groq's fast inference with Llama 3.1 70B model
- 💬 **Interactive Chat**: Real-time conversation with medical information assistant
- ⚠️ **Safety First**: Built-in disclaimers and emphasis on professional medical advice
- 🎨 **Modern UI**: Clean, responsive web interface
- ⚡ **Fast Responses**: Leverages Groq's lightning-fast inference

## Tech Stack

- **Backend**: Flask (Python)
- **AI Model**: Groq API with Llama 3.1 70B
- **Frontend**: HTML, CSS, JavaScript
- **Deployment**: Can be deployed on any platform supporting Python

## Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Groq API key (get one at [console.groq.com](https://console.groq.com/keys))

### Installation

1. Clone the repository:
```bash
git clone https://github.com/kjssmanohar/AI_MedCBot.git
cd AI_MedCBot
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up environment variables:
```bash
cp .env.example .env
```

5. Edit `.env` and add your Groq API key:
```
GROQ_API_KEY=your_actual_groq_api_key_here
```

### Running the Application

1. Start the Flask server:
```bash
python app.py
```

2. Open your browser and navigate to:
```
http://localhost:5000
```

## Usage

1. Type your health-related question in the chat input
2. Press Enter or click "Send"
3. The AI assistant will provide information and guidance
4. Always remember to consult healthcare professionals for actual medical decisions

## Important Disclaimers

⚠️ **This chatbot is for informational purposes only**
- NOT a replacement for professional medical advice
- NOT for emergency situations
- Always consult qualified healthcare providers for diagnosis and treatment
- Call emergency services immediately for urgent medical situations

## Project Structure

```
AI_MedCBot/
├── app.py                 # Flask backend application
├── requirements.txt       # Python dependencies
├── .env.example          # Environment variables template
├── .gitignore            # Git ignore rules
├── templates/
│   └── index.html        # Main HTML template
├── static/
│   ├── style.css         # Stylesheet
│   └── script.js         # Frontend JavaScript
└── README.md             # This file
```

## API Endpoints

- `GET /` - Serves the main chat interface
- `POST /chat` - Handles chat messages and returns AI responses

## Customization

### Changing the AI Model

Edit `app.py` and modify the model parameter:
```python
model="llama-3.1-70b-versatile"  # Change to other Groq models
```

Available Groq models:
- `llama-3.1-70b-versatile`
- `llama-3.1-8b-instant`
- `mixtral-8x7b-32768`
- `gemma2-9b-it`

### Adjusting Response Parameters

Modify in `app.py`:
```python
temperature=0.7,      # Lower for more focused, higher for more creative
max_tokens=1024,      # Maximum response length
```

## Deployment

### Deploy to Heroku

1. Create `Procfile`:
```
web: gunicorn app:app
```

2. Deploy:
```bash
heroku create your-app-name
git push heroku main
```

### Deploy to Render, Railway, or similar platforms

- Set environment variable: `GROQ_API_KEY`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Powered by [Groq](https://groq.com/) for fast AI inference
- Built with Flask web framework
- Uses Meta's Llama 3.1 model

## Support

For issues, questions, or contributions, please open an issue on GitHub.

---

**Remember**: Always consult with healthcare professionals for medical advice. This chatbot is a tool for information, not a substitute for professional medical care.