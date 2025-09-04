// Popup script for YouTube Video Summarizer Chrome Extension

class YouTubeSummarizer {
    constructor() {
        this.apiUrl = 'http://localhost:8000';
        this.currentVideoUrl = '';
        this.init();
    }

    init() {
        this.loadSettings();
        this.setupEventListeners();
        this.checkCurrentVideo();
    }

    loadSettings() {
        // Load saved API URL
        chrome.storage.sync.get(['apiUrl'], (result) => {
            if (result.apiUrl) {
                this.apiUrl = result.apiUrl;
                document.getElementById('apiUrl').value = result.apiUrl;
            }
        });
    }

    setupEventListeners() {
        // API URL change
        document.getElementById('apiUrl').addEventListener('change', (e) => {
            this.apiUrl = e.target.value;
            chrome.storage.sync.set({ apiUrl: e.target.value });
        });

        // Use current video button
        document.getElementById('useCurrentVideo').addEventListener('click', () => {
            document.getElementById('youtubeUrl').value = this.currentVideoUrl;
        });

        // Summarize button
        document.getElementById('summarizeBtn').addEventListener('click', () => {
            this.handleSummarize();
        });

        // Ask question button
        document.getElementById('askBtn').addEventListener('click', () => {
            this.handleAskQuestion();
        });

        // Enter key support for question input
        document.getElementById('questionInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleAskQuestion();
            }
        });

        // Enter key support for URL input
        document.getElementById('youtubeUrl').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSummarize();
            }
        });
    }

    async checkCurrentVideo() {
        try {
            // Get current tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (tab.url && tab.url.includes('youtube.com/watch')) {
                this.currentVideoUrl = tab.url;
                
                // Extract video info from the page
                const results = await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    function: this.extractVideoInfo
                });

                if (results[0]?.result) {
                    this.displayCurrentVideo(results[0].result);
                }
            }
        } catch (error) {
            console.log('Error checking current video:', error);
        }
    }

    // Function to be injected into the YouTube page
    extractVideoInfo() {
        try {
            const title = document.querySelector('h1.ytd-video-primary-info-renderer')?.textContent?.trim() ||
                         document.querySelector('h1.title')?.textContent?.trim() ||
                         document.title.replace(' - YouTube', '');
            
            const channel = document.querySelector('#upload-info #channel-name a')?.textContent?.trim() ||
                           document.querySelector('#owner-name a')?.textContent?.trim() ||
                           'Unknown Channel';
            
            const videoId = new URLSearchParams(window.location.search).get('v');
            const thumbnail = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
            
            return {
                title: title || 'Current Video',
                channel,
                thumbnail,
                url: window.location.href
            };
        } catch (error) {
            return null;
        }
    }

    displayCurrentVideo(videoInfo) {
        const currentVideoSection = document.getElementById('currentVideo');
        const thumbnail = document.getElementById('videoThumbnail');
        const title = document.getElementById('videoTitle');
        const channel = document.getElementById('videoChannel');

        thumbnail.src = videoInfo.thumbnail;
        thumbnail.alt = videoInfo.title;
        title.textContent = videoInfo.title;
        channel.textContent = videoInfo.channel;

        currentVideoSection.style.display = 'block';
    }

    getYouTubeUrl() {
        const urlInput = document.getElementById('youtubeUrl').value.trim();
        return urlInput || this.currentVideoUrl;
    }

    showError(message) {
        const errorDiv = document.getElementById('errorMessage');
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }

    hideError() {
        document.getElementById('errorMessage').style.display = 'none';
    }

    setButtonLoading(buttonId, isLoading) {
        const button = document.getElementById(buttonId);
        const spinner = button.querySelector('.loading-spinner');
        const text = button.querySelector('.btn-text');
        
        if (isLoading) {
            spinner.style.display = 'block';
            text.style.display = 'none';
            button.disabled = true;
        } else {
            spinner.style.display = 'none';
            text.style.display = 'block';
            button.disabled = false;
        }
    }

    async handleSummarize() {
        const youtubeUrl = this.getYouTubeUrl();
        
        if (!youtubeUrl) {
            this.showError('Please enter a YouTube URL or use the current video');
            return;
        }

        this.hideError();
        this.setButtonLoading('summarizeBtn', true);
        
        // Hide previous results
        document.getElementById('summaryResult').style.display = 'none';
        
        try {
            const response = await fetch(`${this.apiUrl}/summarize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ youtube_url: youtubeUrl })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ detail: 'Unknown error occurred' }));
                throw new Error(errorData.detail || `HTTP ${response.status}`);
            }

            const data = await response.json();
            
            // Display summary
            document.getElementById('summaryContent').textContent = data.result;
            document.getElementById('summaryResult').style.display = 'block';
            
        } catch (error) {
            console.error('Summarize error:', error);
            this.showError(`Error generating summary: ${error.message}`);
        } finally {
            this.setButtonLoading('summarizeBtn', false);
        }
    }

    async handleAskQuestion() {
        const youtubeUrl = this.getYouTubeUrl();
        const question = document.getElementById('questionInput').value.trim();
        
        if (!youtubeUrl) {
            this.showError('Please enter a YouTube URL or use the current video');
            return;
        }
        
        if (!question) {
            this.showError('Please enter a question');
            return;
        }

        this.hideError();
        this.setButtonLoading('askBtn', true);
        
        // Hide previous results
        document.getElementById('answerResult').style.display = 'none';
        
        try {
            const response = await fetch(`${this.apiUrl}/qa`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    youtube_url: youtubeUrl,
                    question: question 
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ detail: 'Unknown error occurred' }));
                throw new Error(errorData.detail || `HTTP ${response.status}`);
            }

            const data = await response.json();
            
            // Display answer
            document.getElementById('answerContent').textContent = data.result;
            document.getElementById('answerResult').style.display = 'block';
            
            // Clear question input for next question
            document.getElementById('questionInput').value = '';
            
        } catch (error) {
            console.error('Ask question error:', error);
            this.showError(`Error getting answer: ${error.message}`);
        } finally {
            this.setButtonLoading('askBtn', false);
        }
    }
}

// Initialize the extension when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new YouTubeSummarizer();
});