// Content script for YouTube Video Summarizer Chrome Extension
// This script runs on YouTube pages to add a summarize button

class YouTubeContentScript {
    constructor() {
        this.apiUrl = 'http://localhost:8000';
        this.summarizerButton = null;
        this.init();
    }

    init() {
        // Load API URL from storage
        chrome.storage.sync.get(['apiUrl'], (result) => {
            if (result.apiUrl) {
                this.apiUrl = result.apiUrl;
            }
        });

        // Wait for YouTube page to load and add button
        this.waitForYouTubeLoad();
        
        // Listen for URL changes (YouTube is a SPA)
        this.observeURLChanges();
    }

    waitForYouTubeLoad() {
        const checkForElements = () => {
            const watchPage = window.location.pathname === '/watch';
            const actionsContainer = document.querySelector('#actions-inner') || 
                                   document.querySelector('#menu-container') ||
                                   document.querySelector('#top-level-buttons-computed');
            
            if (watchPage && actionsContainer && !this.summarizerButton) {
                this.addSummarizerButton(actionsContainer);
            }
        };

        // Check immediately
        checkForElements();
        
        // Check periodically in case elements load later
        const interval = setInterval(checkForElements, 1000);
        
        // Stop checking after 10 seconds
        setTimeout(() => clearInterval(interval), 10000);
    }

    observeURLChanges() {
        let currentURL = window.location.href;
        
        const observer = new MutationObserver(() => {
            if (currentURL !== window.location.href) {
                currentURL = window.location.href;
                this.summarizerButton = null; // Reset button reference
                setTimeout(() => this.waitForYouTubeLoad(), 1000); // Wait for new page to load
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    addSummarizerButton(container) {
        // Create the summarizer button
        const button = document.createElement('button');
        button.className = 'yt-summarizer-btn';
        button.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
            </svg>
            <span>Summarize</span>
        `;

        // Add styles
        this.addButtonStyles();

        // Add click handler
        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleSummarizeClick();
        });

        // Insert button into the actions container
        try {
            // Try to insert after like/dislike buttons
            const likeButton = container.querySelector('[aria-label*="like"]') || 
                             container.querySelector('like-button-view-model');
            
            if (likeButton) {
                likeButton.parentNode.insertBefore(button, likeButton.nextSibling);
            } else {
                // Fallback: prepend to container
                container.insertBefore(button, container.firstChild);
            }
            
            this.summarizerButton = button;
            console.log('YouTube Summarizer button added successfully');
        } catch (error) {
            console.error('Failed to add summarizer button:', error);
        }
    }

    addButtonStyles() {
        if (document.getElementById('yt-summarizer-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'yt-summarizer-styles';
        styles.textContent = `
            .yt-summarizer-btn {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 16px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border: none;
                border-radius: 18px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
                margin: 0 8px;
                height: 36px;
                min-width: auto;
                box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
            }
            
            .yt-summarizer-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            }
            
            .yt-summarizer-btn:active {
                transform: translateY(0);
            }
            
            .yt-summarizer-btn svg {
                width: 18px;
                height: 18px;
            }
            
            .yt-summarizer-btn.loading {
                opacity: 0.7;
                cursor: not-allowed;
            }
            
            .yt-summarizer-btn.loading svg {
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            
            /* Modal styles */
            .yt-summarizer-modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                z-index: 10000;
                display: flex;
                align-items: center;
                justify-content: center;
                animation: fadeIn 0.3s ease-out;
            }
            
            .yt-summarizer-modal-content {
                background: white;
                border-radius: 16px;
                padding: 24px;
                max-width: 600px;
                max-height: 80vh;
                overflow-y: auto;
                margin: 20px;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
                animation: slideUp 0.3s ease-out;
            }
            
            .yt-summarizer-modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
                padding-bottom: 12px;
                border-bottom: 1px solid #e5e7eb;
            }
            
            .yt-summarizer-modal-title {
                font-size: 20px;
                font-weight: 600;
                color: #1f2937;
                margin: 0;
            }
            
            .yt-summarizer-close-btn {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #6b7280;
                padding: 4px;
                border-radius: 4px;
                transition: all 0.2s ease;
            }
            
            .yt-summarizer-close-btn:hover {
                background: #f3f4f6;
                color: #374151;
            }
            
            .yt-summarizer-result {
                background: #f8fafc;
                border-radius: 12px;
                padding: 20px;
                margin: 16px 0;
                border-left: 4px solid #667eea;
            }
            
            .yt-summarizer-result h3 {
                margin: 0 0 12px 0;
                color: #1f2937;
                font-size: 16px;
                font-weight: 600;
            }
            
            .yt-summarizer-result-content {
                color: #374151;
                line-height: 1.6;
                white-space: pre-line;
                font-size: 14px;
            }
            
            .yt-summarizer-qa-section {
                margin-top: 20px;
                padding-top: 20px;
                border-top: 1px solid #e5e7eb;
            }
            
            .yt-summarizer-qa-input {
                width: 100%;
                padding: 12px 16px;
                border: 2px solid #e5e7eb;
                border-radius: 8px;
                font-size: 14px;
                outline: none;
                transition: border-color 0.2s ease;
                margin-bottom: 12px;
            }
            
            .yt-summarizer-qa-input:focus {
                border-color: #667eea;
            }
            
            .yt-summarizer-qa-btn {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                border: none;
                border-radius: 8px;
                padding: 10px 20px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            
            .yt-summarizer-qa-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
            }
            
            .yt-summarizer-qa-btn:disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none;
            }
            
            .yt-summarizer-loading {
                text-align: center;
                padding: 40px 20px;
                color: #6b7280;
            }
            
            .yt-summarizer-error {
                background: #fef2f2;
                color: #dc2626;
                padding: 16px;
                border-radius: 8px;
                border-left: 4px solid #dc2626;
                margin: 16px 0;
                font-size: 14px;
            }
            
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            @keyframes slideUp {
                from {
                    opacity: 0;
                    transform: translateY(30px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        `;
        
        document.head.appendChild(styles);
    }

    async handleSummarizeClick() {
        if (this.summarizerButton.classList.contains('loading')) return;
        
        // Get current video URL
        const videoUrl = window.location.href;
        
        // Show modal
        this.showSummaryModal(videoUrl);
    }

    showSummaryModal(videoUrl) {
        // Remove existing modal if any
        this.closeSummaryModal();
        
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'yt-summarizer-modal';
        modal.innerHTML = `
            <div class="yt-summarizer-modal-content">
                <div class="yt-summarizer-modal-header">
                    <h2 class="yt-summarizer-modal-title">📹 Video Summary & Q&A</h2>
                    <button class="yt-summarizer-close-btn" onclick="this.closest('.yt-summarizer-modal').remove()">&times;</button>
                </div>
                
                <div class="yt-summarizer-loading">
                    <div style="display: inline-block; width: 20px; height: 20px; border: 3px solid #f3f3f3; border-top: 3px solid #667eea; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 12px;"></div>
                    <p>Generating summary...</p>
                </div>
                
                <div id="yt-summarizer-summary-result" style="display: none;"></div>
                <div id="yt-summarizer-error" style="display: none;"></div>
                
                <div class="yt-summarizer-qa-section" style="display: none;" id="yt-summarizer-qa-section">
                    <h3 style="margin: 0 0 16px 0; color: #1f2937; font-size: 16px;">Ask a Question</h3>
                    <input type="text" class="yt-summarizer-qa-input" placeholder="What is this video about?" id="yt-summarizer-question-input">
                    <button class="yt-summarizer-qa-btn" id="yt-summarizer-ask-btn">Get Answer</button>
                    <div id="yt-summarizer-answer-result" style="display: none;"></div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
        // Set up Q&A functionality
        this.setupQAFunctionality(videoUrl);
        
        // Start summarizing
        this.generateSummary(videoUrl);
    }

    setupQAFunctionality(videoUrl) {
        const askBtn = document.getElementById('yt-summarizer-ask-btn');
        const questionInput = document.getElementById('yt-summarizer-question-input');
        
        const askQuestion = async () => {
            const question = questionInput.value.trim();
            if (!question) return;
            
            askBtn.textContent = 'Loading...';
            askBtn.disabled = true;
            
            try {
                const response = await fetch(`${this.apiUrl}/qa`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        youtube_url: videoUrl,
                        question: question 
                    })
                });
                
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                
                const data = await response.json();
                
                // Show answer
                const answerResult = document.getElementById('yt-summarizer-answer-result');
                answerResult.innerHTML = `
                    <div class="yt-summarizer-result">
                        <h3>Answer:</h3>
                        <div class="yt-summarizer-result-content">${data.result}</div>
                    </div>
                `;
                answerResult.style.display = 'block';
                
                // Clear input
                questionInput.value = '';
                
            } catch (error) {
                this.showModalError(`Error getting answer: ${error.message}`);
            } finally {
                askBtn.textContent = 'Get Answer';
                askBtn.disabled = false;
            }
        };
        
        askBtn.addEventListener('click', askQuestion);
        questionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') askQuestion();
        });
    }

    async generateSummary(videoUrl) {
        try {
            const response = await fetch(`${this.apiUrl}/summarize`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ youtube_url: videoUrl })
            });
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json();
            
            // Hide loading
            document.querySelector('.yt-summarizer-loading').style.display = 'none';
            
            // Show summary
            const summaryResult = document.getElementById('yt-summarizer-summary-result');
            summaryResult.innerHTML = `
                <div class="yt-summarizer-result">
                    <h3>Summary:</h3>
                    <div class="yt-summarizer-result-content">${data.result}</div>
                </div>
            `;
            summaryResult.style.display = 'block';
            
            // Show Q&A section
            document.getElementById('yt-summarizer-qa-section').style.display = 'block';
            
        } catch (error) {
            this.showModalError(`Error generating summary: ${error.message}`);
        }
    }

    showModalError(message) {
        // Hide loading
        const loading = document.querySelector('.yt-summarizer-loading');
        if (loading) loading.style.display = 'none';
        
        // Show error
        const errorDiv = document.getElementById('yt-summarizer-error');
        errorDiv.innerHTML = `<div class="yt-summarizer-error">${message}</div>`;
        errorDiv.style.display = 'block';
    }

    closeSummaryModal() {
        const existingModal = document.querySelector('.yt-summarizer-modal');
        if (existingModal) {
            existingModal.remove();
        }
    }
}

// Initialize content script when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new YouTubeContentScript();
    });
} else {
    new YouTubeContentScript();
}