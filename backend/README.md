# Strategy Marketplace Backend

Simple, clean FastAPI backend with SpoonOS AI agent for trading strategy chat.

## File Structure

```
backend/
├── main.py           # FastAPI app with endpoints
├── agent.py          # SpoonOS agent setup
├── context.py        # Context manager for knowledge
├── context.json      # Centralized platform knowledge
├── requirements.txt  # Python dependencies
├── .env             # Environment variables
└── README.md        # This file
```

## Setup

1. **Install dependencies:**
```bash
pip install -r requirements.txt
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your API keys
```

3. **Run server:**
```bash
python main.py
```

Server runs on `http://localhost:8000`

## API Endpoints

### `POST /chat`
Main chat endpoint with context awareness

**Request:**
```json
{
  "message": "What is CAGR?",
  "chat_type": "general",
  "context_data": {
    "name": "MACD Strategy",
    "stats": {"cagr": 0.15, "sharpe": 1.8}
  },
  "history": [
    {"role": "user", "content": "Previous message"},
    {"role": "assistant", "content": "Previous response"}
  ]
}
```

**Response:**
```json
{
  "response": "CAGR is...",
  "success": true
}
```

### `GET /health`
Health check

### `GET /context/platform`
Get platform information

### `GET /context/metrics`
Get metrics definitions

### `GET /context/indicators`
Get technical indicators info

## Chat Types

- `general` - General platform questions
- `strategy` - Strategy-specific (requires strategy context_data)
- `deck` - Deck management (requires deck context_data)
- `publisher` - Strategy creation (requires form context_data)

## Architecture

**SpoonOS Integration:**
- Uses `SpoonReactAI` agent with ChatBot
- Context-aware system prompts
- No external tools (pure conversational)
- Fallback mode without SpoonOS

**Context Management:**
- All knowledge in `context.json`
- No vector DB / RAG complexity
- Clean, structured JSON
- Easy to update and maintain

**Clean Code:**
- Flat file structure
- Human-readable
- Well-documented
- Type hints throughout
