from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
# from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from langchain_groq import ChatGroq
from typing import List, Dict, Any, Optional
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class RAGPipeline:
    """
    A class to implement the RAG (Retrieval Augmented Generation) pipeline.
    """
    
    def __init__(self):
        """
        Initialize the RAG pipeline with default components.
        """
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len
        )
        
        self.embeddings = GoogleGenerativeAIEmbeddings(
            model="models/gemini-embedding-001",
            google_api_key=os.getenv("GOOGLE_API_KEY"),
            task_type="retrieval_query",
            transport="rest"
        )
        
        self.llm = ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model_name="llama-3.3-70b-versatile"
        )
        
        self.vector_store = None
    
    def process_text(self, text: str) -> List[str]:
        """
        Process text by splitting it into chunks.
        
        Args:
            text: The text to process.
            
        Returns:
            A list of text chunks.
        """
        return self.text_splitter.split_text(text)
    
    def create_vector_store(self, chunks: List[str]) -> None:
        """
        Create a vector store from text chunks.
        
        Args:
            chunks: A list of text chunks.
        """
        self.vector_store = FAISS.from_texts(chunks, self.embeddings)
    
    def get_relevant_chunks(self, query: str, k: int = 3) -> List[str]:
        """
        Get relevant chunks for a query.
        
        Args:
            query: The query to search for.
            k: The number of chunks to retrieve.
            
        Returns:
            A list of relevant text chunks.
        """
        if not self.vector_store:
            raise ValueError("Vector store not initialized. Process text first.")
        
        docs = self.vector_store.similarity_search(query, k=k)
        return [doc.page_content for doc in docs]
    
    def generate_summary(self, text: str) -> str:
        """
        Generate a summary of the text using the LLM.
        
        Args:
            text: The text to summarize.
            
        Returns:
            A summary of the text.
        """
        summary_prompt = PromptTemplate(
            template="""You are a helpful assistant that summarizes YouTube video content.
            
            Please provide a comprehensive summary of the following YouTube video transcript:
            
            {text}
            
            Your summary should:
            1. Capture the main points and key insights
            2. Be well-structured and easy to read
            3. Be around 3-5 paragraphs long
            4. Include any important details or takeaways
            
            Summary:""",
            input_variables=["text"]
        )
        
        # Generate summary
        response = self.llm.invoke(summary_prompt.format(text=text))
        return response.content
    
    def answer_question(self, question: str) -> str:
        """
        Answer a question based on the retrieved chunks.
        
        Args:
            question: The question to answer.
            
        Returns:
            An answer to the question.
        """
        if not self.vector_store:
            raise ValueError("Vector store not initialized. Process text first.")
        
        # Get relevant chunks
        relevant_chunks = self.get_relevant_chunks(question)
        context = "\n\n".join(relevant_chunks)
        
        qa_prompt = PromptTemplate(
            template="""You are a helpful assistant that answers questions about YouTube video content.
            
            Based on the following context from a YouTube video transcript, please answer the question.
            
            Context:
            {context}
            
            Question: {question}
            
            Your answer should:
            1. Be accurate and based only on the provided context
            2. Be comprehensive yet concise
            3. Acknowledge if the context doesn't contain enough information to answer fully
            
            Answer:""",
            input_variables=["context", "question"]
        )
        
        # Generate answer
        response = self.llm.invoke(qa_prompt.format(context=context, question=question))
        return response.content