// Background script for YouTube Video Summarizer Chrome Extension

class BackgroundScript {
    constructor() {
        this.init();
    }

    init() {
        // Handle extension installation
        chrome.runtime.onInstalled.addListener((details) => {
            if (details.reason === 'install') {
                console.log('YouTube Video Summarizer installed');
                this.setDefaultSettings();
            } else if (details.reason === 'update') {
                console.log('YouTube Video Summarizer updated');
            }
        });

        // Handle messages from content script or popup
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // Keep the messaging channel open for async responses
        });

        // Handle action (popup) clicks
        chrome.action.onClicked.addListener((tab) => {
            // This will open the popup, but we can also handle direct clicks here if needed
            console.log('Extension icon clicked on tab:', tab.url);
        });
    }

    setDefaultSettings() {
        // Set default API URL
        chrome.storage.sync.set({
            apiUrl: 'http://localhost:8000'
        });
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'getCurrentTab':
                    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    sendResponse({ success: true, tab: tab });
                    break;

                case 'checkYouTubePage':
                    const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    const isYouTube = currentTab.url && currentTab.url.includes('youtube.com/watch');
                    sendResponse({ success: true, isYouTube: isYouTube, url: currentTab.url });
                    break;

                case 'extractVideoInfo':
                    if (sender.tab) {
                        try {
                            const results = await chrome.scripting.executeScript({
                                target: { tabId: sender.tab.id },
                                function: this.extractVideoInfoFromPage
                            });
                            sendResponse({ success: true, videoInfo: results[0]?.result });
                        } catch (error) {
                            sendResponse({ success: false, error: error.message });
                        }
                    }
                    break;

                case 'openOptionsPage':
                    chrome.runtime.openOptionsPage();
                    sendResponse({ success: true });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Background script error:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    // Function to be injected into YouTube pages for extracting video info
    extractVideoInfoFromPage() {
        try {
            const title = document.querySelector('h1.ytd-video-primary-info-renderer')?.textContent?.trim() ||
                         document.querySelector('h1.title')?.textContent?.trim() ||
                         document.title.replace(' - YouTube', '');
            
            const channel = document.querySelector('#upload-info #channel-name a')?.textContent?.trim() ||
                           document.querySelector('#owner-name a')?.textContent?.trim() ||
                           'Unknown Channel';
            
            const videoId = new URLSearchParams(window.location.search).get('v');
            const thumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : '';
            
            const views = document.querySelector('#count .view-count')?.textContent?.trim() ||
                         document.querySelector('.view-count')?.textContent?.trim() ||
                         '';
            
            const uploadDate = document.querySelector('#upload-info #date')?.textContent?.trim() ||
                              document.querySelector('#date')?.textContent?.trim() ||
                              '';
            
            return {
                title: title || 'Current Video',
                channel,
                thumbnail,
                url: window.location.href,
                videoId,
                views,
                uploadDate,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error('Error extracting video info:', error);
            return null;
        }
    }
}

// Initialize background script
new BackgroundScript();