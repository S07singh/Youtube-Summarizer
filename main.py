from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uvicorn
from transcript_extractor import TranscriptExtractor
from rag_pipeline import RAGPipeline
import os
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

if not os.getenv("GROQ_API_KEY"):
    print("Warning: GROQ_API_KEY not found in environment variables. Please set it to use the LLM.")

app = FastAPI(title="YouTube Video Summarizer", description="A RAG-based YouTube video summarizer and Q&A system")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SummarizeRequest(BaseModel):
    youtube_url: str

class QARequest(BaseModel):
    youtube_url: str
    question: str

class ResponseModel(BaseModel):
    result: str

def get_rag_pipeline():
    return RAGPipeline()

@app.get("/health")
async def health_check():
    return {"alive": True}

@app.post("/summarize", response_model=ResponseModel)
async def summarize_video(request: SummarizeRequest, rag_pipeline: RAGPipeline = Depends(get_rag_pipeline)):
    try:
        transcript_text = TranscriptExtractor.get_transcript_text(request.youtube_url)
        
        chunks = rag_pipeline.process_text(transcript_text)
        rag_pipeline.create_vector_store(chunks)
        
        summary = rag_pipeline.generate_summary(transcript_text)
        
        return {"result": summary}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An error occurred: {str(e)}")

@app.post("/qa", response_model=ResponseModel)
async def qa_on_video(request: QARequest, rag_pipeline: RAGPipeline = Depends(get_rag_pipeline)):
    try:
        transcript_text = TranscriptExtractor.get_transcript_text(request.youtube_url)
        
        chunks = rag_pipeline.process_text(transcript_text)
        rag_pipeline.create_vector_store(chunks)
        
        answer = rag_pipeline.answer_question(request.question)
        
        return {"result": answer}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An error occurred: {str(e)}")

# Run the app
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)