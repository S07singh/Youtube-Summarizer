import { useState } from 'react'
import axios from 'axios'
import './App.css'

function App() {
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [summary, setSummary] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSummarize = async () => {
    if (!youtubeUrl) {
      setError('Please enter a YouTube URL')
      return
    }
    
    setLoading(true)
    setError('')
    setSummary('')
    
    try {
      const response = await axios.post('http://localhost:8000/summarize', {
        youtube_url: youtubeUrl
      })
      setSummary(response.data.result)
    } catch (err) {
      setError('Error generating summary: ' + (err.response?.data?.detail || err.message))
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAskQuestion = async () => {
    if (!youtubeUrl) {
      setError('Please enter a YouTube URL')
      return
    }
    
    if (!question) {
      setError('Please enter a question')
      return
    }
    
    setLoading(true)
    setError('')
    setAnswer('')
    
    try {
      const response = await axios.post('http://localhost:8000/qa', {
        youtube_url: youtubeUrl,
        question: question
      })
      setAnswer(response.data.result)
    } catch (err) {
      setError('Error getting answer: ' + (err.response?.data?.detail || err.message))
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center text-indigo-600 mb-8">YouTube Video Summarizer</h1>
        
        {/* YouTube URL Input */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <label htmlFor="youtube-url" className="block text-sm font-medium text-gray-700 mb-2">YouTube URL</label>
          <div className="flex gap-2">
            <input
              id="youtube-url"
              type="text"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        
        {/* Summarize Section */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Generate Summary</h2>
          <button 
            onClick={handleSummarize}
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Summarize'}
          </button>
          
          {summary && (
            <div className="mt-4">
              <h3 className="text-lg font-medium text-gray-800 mb-2">Summary</h3>
              <div className="p-4 bg-gray-50 rounded-md">
                <p className="whitespace-pre-line">{summary}</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Question Answering Section */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Ask a Question</h2>
          <div className="mb-4">
            <label htmlFor="question" className="block text-sm font-medium text-gray-700 mb-2">Your Question</label>
            <input
              id="question"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What is the main topic of this video?"
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          <button 
            onClick={handleAskQuestion}
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Get Answer'}
          </button>
          
          {answer && (
            <div className="mt-4">
              <h3 className="text-lg font-medium text-gray-800 mb-2">Answer</h3>
              <div className="p-4 bg-gray-50 rounded-md">
                <p className="whitespace-pre-line">{answer}</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Error Display */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-600 mb-6">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default App
