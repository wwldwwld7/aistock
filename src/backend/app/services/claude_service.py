import json
import logging
import time
from typing import Dict, Optional

try:
    from anthropic import Anthropic, APIError, APITimeoutError, RateLimitError
    ANTHROPIC_AVAILABLE = True
except ImportError:
    ANTHROPIC_AVAILABLE = False

from app.config import get_settings

logger = logging.getLogger(__name__)

# Set to True to use mock responses (avoid API costs during development)
MOCK_MODE = True


class ClaudeAnalysisError(Exception):
    """Custom exception for Claude analysis errors"""
    pass


def _build_analysis_prompt(title: str, content: Optional[str], source: str) -> str:
    """
    Build structured prompt for news analysis.

    Uses XML tags for clear structure and JSON for response format.
    """
    content_text = content if content else "(내용 없음)"

    prompt = f"""당신은 금융 뉴스 분석 전문가입니다. 다음 뉴스 기사를 분석하고 구조화된 JSON 형식으로 결과를 제공하세요.

<article>
<title>{title}</title>
<content>{content_text}</content>
<source>{source}</source>
</article>

다음 기준으로 분석하세요:

1. **sentiment**: 기사의 전반적인 감정 (정확히 "positive", "neutral", "negative" 중 하나)
2. **sentiment_score**: 감정 점수 (-1.0 ~ 1.0, -1.0=매우 부정적, 0=중립, 1.0=매우 긍정적)
3. **impact_level**: 시장 영향도 (정확히 "high", "medium", "low" 중 하나)
4. **key_points**: 핵심 분석 포인트 (문자열 배열, 3-5개)
5. **related_stocks**: 관련 종목 코드 (배열, 예: ["005930", "000660"])
6. **analysis_text**: 상세 분석 설명 (2-3문장)
7. **confidence_score**: 분석 신뢰도 (0.0 ~ 1.0)

반드시 다음 JSON 형식으로만 응답하세요 (다른 텍스트 포함 금지):

{{
  "sentiment": "positive|neutral|negative",
  "sentiment_score": -1.0 to 1.0,
  "impact_level": "high|medium|low",
  "key_points": ["포인트1", "포인트2", "포인트3"],
  "related_stocks": ["종목코드1", "종목코드2"],
  "analysis_text": "상세 분석 내용",
  "confidence_score": 0.0 to 1.0
}}"""

    return prompt


def _parse_claude_response(response_text: str) -> Dict:
    """
    Parse Claude's JSON response and validate structure.

    Args:
        response_text: Raw text response from Claude

    Returns:
        Parsed and validated dictionary

    Raises:
        ClaudeAnalysisError: If parsing fails or validation fails
    """
    try:
        # Try to find JSON in response (in case Claude adds extra text)
        start_idx = response_text.find('{')
        end_idx = response_text.rfind('}') + 1

        if start_idx == -1 or end_idx == 0:
            raise ValueError("No JSON found in response")

        json_text = response_text[start_idx:end_idx]
        data = json.loads(json_text)

        # Validate required fields
        required_fields = [
            "sentiment", "sentiment_score", "impact_level",
            "key_points", "analysis_text"
        ]
        for field in required_fields:
            if field not in data:
                raise ValueError(f"Missing required field: {field}")

        # Validate sentiment
        if data["sentiment"] not in ["positive", "neutral", "negative"]:
            logger.warning(f"Invalid sentiment: {data['sentiment']}, defaulting to neutral")
            data["sentiment"] = "neutral"

        # Validate sentiment_score
        if not isinstance(data["sentiment_score"], (int, float)):
            data["sentiment_score"] = 0.0
        else:
            data["sentiment_score"] = max(-1.0, min(1.0, float(data["sentiment_score"])))

        # Validate impact_level
        if data["impact_level"] not in ["high", "medium", "low"]:
            logger.warning(f"Invalid impact_level: {data['impact_level']}, defaulting to medium")
            data["impact_level"] = "medium"

        # Ensure key_points is array
        if not isinstance(data["key_points"], list):
            data["key_points"] = []

        # Ensure related_stocks is array (can be empty)
        if "related_stocks" not in data or not isinstance(data["related_stocks"], list):
            data["related_stocks"] = []

        # Validate confidence_score
        if "confidence_score" not in data or not isinstance(data["confidence_score"], (int, float)):
            data["confidence_score"] = 0.7  # Default confidence
        else:
            data["confidence_score"] = max(0.0, min(1.0, float(data["confidence_score"])))

        return data

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse JSON from Claude response: {e}")
        raise ClaudeAnalysisError(f"Invalid JSON response from Claude: {str(e)}")
    except Exception as e:
        logger.error(f"Failed to process Claude response: {e}")
        raise ClaudeAnalysisError(f"Failed to process response: {str(e)}")


def analyze_news_with_claude(
    title: str,
    content: Optional[str],
    source: str
) -> Dict:
    """
    Analyze a single news article using Claude API.

    Args:
        title: News article title
        content: News article content (can be None)
        source: News source name

    Returns:
        Dictionary with analysis results including:
        - sentiment: str
        - sentiment_score: float
        - impact_level: str
        - key_points: list[str]
        - related_stocks: list[str]
        - analysis_text: str
        - confidence_score: float
        - model_version: str
        - analysis_duration_ms: int

    Raises:
        ClaudeAnalysisError: If API call fails or response is invalid
    """
    start_time = time.time()

    # MOCK MODE - for development without API costs
    if MOCK_MODE:
        logger.info(f"MOCK MODE: Analyzing news: {title[:50]}...")
        time.sleep(0.1)  # Simulate API delay
        return {
            "sentiment": "positive",
            "sentiment_score": 0.7,
            "impact_level": "medium",
            "key_points": ["시장 전망 긍정적", "주요 지표 상승", "투자 심리 개선"],
            "related_stocks": ["005930", "000660"],
            "analysis_text": "이 뉴스는 시장에 긍정적인 영향을 미칠 것으로 예상됩니다. 주요 기업들의 실적 개선과 투자 확대 소식이 포함되어 있어 관련 종목들의 상승세가 이어질 것으로 보입니다.",
            "confidence_score": 0.85,
            "model_version": "mock",
            "analysis_duration_ms": 100
        }

    # Real API call
    if not ANTHROPIC_AVAILABLE:
        raise ClaudeAnalysisError("Anthropic package not installed. Run: pip install anthropic")

    try:
        settings = get_settings()

        # Initialize Anthropic client
        client = Anthropic(api_key=settings.anthropic_api_key)

        # Build prompt
        prompt = _build_analysis_prompt(title, content, source)

        # Call Claude API
        logger.info(f"Analyzing news: {title[:50]}...")
        message = client.messages.create(
            model=settings.anthropic_model,
            max_tokens=settings.anthropic_max_tokens,
            temperature=settings.anthropic_temperature,
            messages=[
                {"role": "user", "content": prompt}
            ]
        )

        # Extract response text
        response_text = message.content[0].text

        # Parse and validate response
        analysis_result = _parse_claude_response(response_text)

        # Add metadata
        analysis_result["model_version"] = settings.anthropic_model
        analysis_result["analysis_duration_ms"] = int((time.time() - start_time) * 1000)

        logger.info(f"Analysis completed in {analysis_result['analysis_duration_ms']}ms")
        return analysis_result

    except RateLimitError as e:
        logger.error(f"Rate limit exceeded: {e}")
        raise ClaudeAnalysisError("API rate limit exceeded. Please try again later.")

    except APITimeoutError as e:
        logger.error(f"API timeout: {e}")
        raise ClaudeAnalysisError("API request timed out. Please try again.")

    except APIError as e:
        logger.error(f"Anthropic API error: {e}")
        raise ClaudeAnalysisError(f"API error: {str(e)}")

    except Exception as e:
        logger.error(f"Unexpected error in Claude analysis: {e}")
        raise ClaudeAnalysisError(f"Analysis failed: {str(e)}")
