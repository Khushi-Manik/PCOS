import sys
import json
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

analyzer = SentimentIntensityAnalyzer()

def analyze_sentiment(text):
    scores = analyzer.polarity_scores(text)
    compound = scores['compound']
    if compound >= 0.05:
        sentiment = 'Positive'
    elif compound <= -0.05:
        sentiment = 'Negative'
    else:
        sentiment = 'Neutral'
    confidence = abs(compound)
    return {
        'sentiment': sentiment,
        'confidence': round(confidence, 4),
        'scores': {
            'positive': scores['pos'],
            'negative': scores['neg'],
            'neutral': scores['neu'],
            'compound': scores['compound']
        }
    }

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'No text provided'}))
        sys.exit(1)
    arg = sys.argv[1]
    import os
    if os.path.isfile(arg):
        with open(arg, 'r', encoding='utf-8') as f:
            text = f.read()
    else:
        text = arg
    if len(text) > 5000:
        text = text[:5000]
    result = analyze_sentiment(text)
    print(json.dumps(result))
