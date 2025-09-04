import re
from typing import List, Dict
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import TranscriptsDisabled, NoTranscriptFound


class TranscriptExtractor:
    """
    A class to extract transcripts from YouTube videos.
    """

    @staticmethod
    def extract_video_id(youtube_url: str) -> str:
        """
        Extract the video ID from a YouTube URL.
        """
        patterns = [
            r'(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)',  # Standard YouTube URL
            r'(?:youtube\.com\/embed\/)([\w-]+)',                # Embedded YouTube URL
            r'(?:youtube\.com\/v\/)([\w-]+)',                    # Old style YouTube URL
        ]

        for pattern in patterns:
            match = re.search(pattern, youtube_url)
            if match:
                return match.group(1)

        raise ValueError(f"Could not extract video ID from URL: {youtube_url}")

    @staticmethod
    def get_transcript(youtube_url: str) -> List[Dict[str, str]]:
        """
        Get the transcript for a YouTube video.
        """
        try:
            video_id = TranscriptExtractor.extract_video_id(youtube_url)

            #  New API usage
            ytt_api = YouTubeTranscriptApi()
            fetched_transcript = ytt_api.fetch(video_id)
            return fetched_transcript.to_raw_data()  #  convert to list of dicts

        except (TranscriptsDisabled, NoTranscriptFound) as e:
            raise ValueError(f"No transcript available for this video: {str(e)}")
        except Exception as e:
            raise ValueError(f"Error extracting transcript: {str(e)}")

    @staticmethod
    def get_transcript_text(youtube_url: str) -> str:
        """
        Get the transcript text for a YouTube video as a single string.
        """
        transcript = TranscriptExtractor.get_transcript(youtube_url)
        return " ".join([segment["text"] for segment in transcript])
