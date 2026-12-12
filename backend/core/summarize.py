import os
from functools import lru_cache

from django.conf import settings
from openai import OpenAI
from pydantic import BaseModel

SYSTEM_PROMPT = """
Summarize the caregiver's note into a short, clear summary for the patient's family.
Be empathetic and concise.
Provide the summary in both English (en) and Japanese (jp).
"""


class Summary(BaseModel):
    en: str
    jp: str


@lru_cache(maxsize=1)
def get_client():
    return OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def summarize_text(text, model=None):
    """Return a Summary with English and Japanese text for a caregiver note."""
    response = get_client().responses.parse(
        model=model or settings.OPENAI_MODEL,
        input=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": text},
        ],
        text_format=Summary,
        max_output_tokens=500,
    )
    parsed = response.output_parsed
    if parsed is None:
        raise ValueError("Model returned no parsable summary.")
    return Summary(en=parsed.en.strip(), jp=parsed.jp.strip())
