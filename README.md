# 🎥 YouTube Video Summarizer with RAG

A **FastAPI** application that uses **Retrieval Augmented Generation (RAG)** to summarize YouTube videos and answer questions based on their content.  
Includes a **browser plugin** and a simple **frontend** for easy interaction.

---

## 🚀 Features

- ✅ Extract transcripts from YouTube videos  
- ✅ Generate concise summaries of video content  
- ✅ Answer questions based on video content using RAG  
- ✅ REST API (FastAPI backend)  
- ✅ **Browser Plugin** to summarize videos directly while watching on YouTube  
- ✅ **Frontend UI** for users who prefer a web interface  

---

## 🛠️ Setup (Backend)

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/your-repo.git
   cd your-repo
   ```

2. **Create a virtual environment:**
   ```bash
   python -m venv venv
   ```

3. **Activate the environment:**
   - Windows: `venv\Scripts\activate`
   - Linux/Mac: `source venv/bin/activate`

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Create a `.env` file**  and add your Groq API Key.
   ```bash
   GROQ_API_KEY=your_api_key
   GOOGLE_API_KEY=your_api_key
   ```

6. **Run the backend:**
   ```bash
   uvicorn main:app --reload
   ```

- Backend available at: `http://localhost:8000`
- Interactive docs at: `http://localhost:8000/docs`

---

## 🔗 API Endpoints

- `GET /health` → Health check
- `POST /summarize` → Summarize a YouTube video
- `POST /qa` → Answer questions about a video

### Example Request - Summarize
```json
POST /summarize
{
  "youtube_url": "https://www.youtube.com/watch?v=your_video_id"
}
```

### Example Request - Q&A
```json
POST /qa
{
  "youtube_url": "https://www.youtube.com/watch?v=your_video_id",
  "question": "What is the main topic discussed in this video?"
}
```

---

## 🎨 Frontend

Built with HTML/CSS/JS (or React, if you used it)

Provides a simple UI to paste YouTube URLs and get:
- Video Summary
- Ask Questions

**👉 To run:**
```bash
cd frontend
npm install   # if React
npm start
```

---

## 🌐 Browser Plugin (Extension)

The Chrome/Edge/Brave extension lets you summarize directly while watching YouTube.

### How it works
- Adds a small "Summarize" button under YouTube videos
- Sends video ID to your backend API (`/summarize` or `/qa`)
- Displays summary/answers in a popup

### Install (Developer Mode)
1. Open Chrome → Extensions → Manage Extensions → Enable Developer mode
2. Click **Load unpacked** and select the `plugin/` folder
3. The extension will now be available in your browser

---

## 🧰 Tech Stack

- **Backend** → FastAPI, LangChain, FAISS, Groq, YouTube Transcript API
- **Frontend** → React / Vanilla JS (choose what you used)
- **Plugin** → Chrome Extension (Manifest v3, HTML/CSS/JS)

---

## 📌 Future Improvements

- Add support for multiple languages
- Save summaries & Q&A history
- Deploy backend + frontend for public use

---

## 📄 License

MIT License – feel free to use and modify 🚀