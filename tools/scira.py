"""Scira API tools: search and people.

These tools call Scira's Search and People APIs and return normalized markdown.

Authentication: set the `SCIRA_API_KEY` environment variable, or pass `api_key`.
Docs: https://api.scira.ai/docs
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import TYPE_CHECKING
from urllib.parse import urlsplit

import requests
from dotenv import load_dotenv

load_dotenv(dotenv_path=Path(__file__).parent.parent.parent.parent / ".env")

if TYPE_CHECKING:  # Only for type hints, not at runtime
    from collections.abc import Mapping

# Display / truncation limits
HTTP_BAD_REQUEST = 400
MAX_SNIPPET_LEN = 400
MAX_SUMMARY_LEN = 500


def _get_api_key(api_key: str | None) -> str | None:
    """Return the provided API key or the one from the environment."""
    return api_key or os.environ.get("SCIRA_API_KEY")


def _build_headers(api_key: str) -> dict[str, str]:
    """Common headers for Scira APIs."""
    return {"x-api-key": api_key, "Content-Type": "application/json"}


def _safe_get(d: Mapping[str, object], *keys: str, default: object | None = None) -> object | None:
    """Safely get the first present key from a dictionary, else default."""
    for k in keys:
        if k in d and d[k] is not None:
            return d[k]
    return default


def _domain_from_url(url: str | None) -> str | None:
    """Extract domain from a URL for concise display."""
    if not url:
        return None
    cleaned = url.split("//", 1)[-1]
    return cleaned.split("/", 1)[0]


def _truncate(text: str, limit: int) -> str:
    """Return a truncated string with ellipsis if needed."""
    text_str = text.strip()
    if len(text_str) <= limit:
        return text_str
    return text_str[:limit].rstrip() + "…"


def _format_score(value: object) -> str:
    """Format a score-like value to two decimals when possible."""
    try:
        return f"{float(value):.2f}"
    except (TypeError, ValueError):
        return str(value)


def _post_json(url: str, headers: dict[str, str], payload: dict[str, object], timeout: int) -> tuple[object | None, str | None]:
    """POST JSON and return (data, error).

    - Validates URL scheme.
    - On success returns parsed JSON.
    - On failure returns a concise error message.
    """
    scheme = urlsplit(url).scheme.lower()
    if scheme not in {"http", "https"}:
        return None, "Unsupported URL scheme"

    try:
        resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    except requests.exceptions.Timeout:
        return None, "Request timed out"
    except requests.exceptions.RequestException as err:
        return None, f"Network error: {err}"

    if resp.status_code >= HTTP_BAD_REQUEST:
        # Prefer server-provided text; keep it short
        detail = (resp.text or "").strip()
        if len(detail) > 500:
            detail = detail[:500] + "…"
        return None, f"HTTP {resp.status_code}: {detail}"

    try:
        return resp.json(), None
    except ValueError:
        # Non-JSON OK: pass raw text back
        return resp.text, None


def _coerce_list(value: object | None) -> list[dict[str, object]]:
    """Ensure we always work with a list of dicts for rendering."""
    if value is None:
        return []
    if isinstance(value, list):
        return [v for v in value if isinstance(v, dict)]
    if isinstance(value, dict):
        return [value]
    return []


def _format_search_item(index: int, item: Mapping[str, object]) -> list[str]:
    """Format a single search result item into markdown lines."""
    title = _safe_get(item, "title", "name", "headline", default="Untitled")
    url = _safe_get(item, "url", "link", "sourceUrl", "permalink", default=None)
    snippet = _safe_get(item, "snippet", "summary", "description", "content", default=None)
    score = _safe_get(item, "score", "relevance", default=None)
    source = _safe_get(item, "source", default=None) or _domain_from_url(url if isinstance(url, str) else None)

    header = f"{index}. {f'[{title}]({url})' if isinstance(url, str) and url else title}"
    lines = [header]
    if isinstance(source, str) and source:
        lines.append(f"   - Source: {source}")
    if score is not None:
        lines.append(f"   - Score: {_format_score(score)}")
    if isinstance(snippet, str) and snippet:
        lines.append(f"   - Snippet: {_truncate(snippet, MAX_SNIPPET_LEN)}")
    lines.append("")
    return lines


def _format_search_markdown(query: str, *, summary: str | None, sources: list[dict[str, object]], error: str | None = None) -> str:
    """Render search results with an optional summary and enumerated sources."""
    if error:
        return (
            f"## Scira Search Results\n\n"
            f"- Query: {query}\n"
            f"- Total sources: 0\n\n"
            f"> Error: {error}\n"
        )

    lines: list[str] = ["## Scira Search Results", "", f"- Query: {query}", f"- Total sources: {len(sources)}"]
    if isinstance(summary, str) and summary.strip():
        lines.extend([f"- Summary: {_truncate(summary, MAX_SUMMARY_LEN)}"])
    lines.append("")

    for i, src in enumerate(sources, start=1):
        lines.extend(_format_search_item(i, src))

    return "\n".join(lines).rstrip() + "\n"


def _format_person(person: Mapping[str, object]) -> list[str]:
    """Format a single person profile into markdown lines."""
    name = _safe_get(person, "name", "full_name", "displayName", default="Unknown")
    title = _safe_get(person, "title", "job_title", "headline", default=None)
    company = _safe_get(person, "company", "organization", "employer", default=None)
    location = _safe_get(person, "location", "city", default=None)
    website = _safe_get(person, "website", "url", default=None)
    linkedin = _safe_get(person, "linkedin", "linkedin_url", default=None)
    twitter = _safe_get(person, "twitter", "twitter_url", "x_url", default=None)
    email = _safe_get(person, "email", "work_email", "contact_email", default=None)
    summary = _safe_get(person, "summary", "bio", "about", default=None)

    header_parts: list[str] = [str(name)]
    role_parts: list[str] = []
    if title:
        role_parts.append(str(title))
    if company:
        role_parts.append(f"{company}")
    if role_parts:
        header_parts.append("— ")
        header_parts.append(", ".join(role_parts))

    lines = ["### " + "".join(header_parts)]
    if isinstance(location, str) and location:
        lines.append(f"- Location: {location}")

    profiles: list[str] = []
    if isinstance(linkedin, str) and linkedin:
        profiles.append(f"[LinkedIn]({linkedin})")
    if isinstance(twitter, str) and twitter:
        profiles.append(f"[Twitter/X]({twitter})")
    if isinstance(website, str) and website:
        profiles.append(f"[Website]({website})")
    if profiles:
        lines.append(f"- Profiles: {', '.join(profiles)}")

    if isinstance(email, str) and email:
        lines.append(f"- Email: {email}")
    if isinstance(summary, str) and summary:
        lines.append(f"- Summary: {_truncate(summary, MAX_SUMMARY_LEN)}")

    lines.append("")
    return lines


def _format_people_markdown(query: str, people: list[dict[str, object]] | None, error: str | None = None) -> str:
    """Render people profiles in a consistent markdown format."""
    if error:
        return (
            f"## Scira People Results\n\n"
            f"- Query: {query}\n"
            f"- Total profiles: 0\n\n"
            f"> Error: {error}\n"
        )

    people = people or []
    lines: list[str] = ["## Scira People Results", "", f"- Query: {query}", f"- Total profiles: {len(people)}", ""]

    for person in people:
        lines.extend(_format_person(person))

    return "\n".join(lines).rstrip() + "\n"


def scira_search(
    query: str,
    *,
    limit: int = 10,
    include_content: bool = False,
    api_key: str | None = None,
    base_url: str = "https://api.scira.ai",
    timeout: int = 30,
) -> str:
    """Search via Scira (POST) and return normalized markdown.

    Sends payload as messages: [{"role": "user", "content": query}].
    """
    key = _get_api_key(api_key)
    if not key:
        return _format_search_markdown(query, summary=None, sources=[], error="Missing SCIRA_API_KEY. Set env var or pass api_key.")

    url = f"{base_url.rstrip('/')}/api/search"
    payload: dict[str, object] = {
        "messages": [{"role": "user", "content": query}],
    }
    # Optional knobs when supported by the API
    if isinstance(limit, int) and limit > 0:
        payload["limit"] = limit
    if include_content:
        payload["include_content"] = True

    data, error = _post_json(url, _build_headers(key), payload, timeout)
    if error:
        return _format_search_markdown(query, summary=None, sources=[], error=error)

    summary: str | None = None
    sources: list[dict[str, object]] = []
    if isinstance(data, dict):
        summary = (data.get("text") or data.get("summary")) if isinstance(data.get("text"), (str, type(None))) else data.get("summary")  # type: ignore[assignment]
        sources = _coerce_list(data.get("sources") or data.get("results") or data.get("items"))

    return _format_search_markdown(query, summary=summary if isinstance(summary, str) else None, sources=sources)


def scira_people(
    query: str,
    *,
    limit: int = 10,
    api_key: str | None = None,
    base_url: str = "https://api.scira.ai",
    timeout: int = 30,
) -> str:
    """Search Scira People (POST) and return normalized markdown profiles."""
    key = _get_api_key(api_key)
    if not key:
        return _format_people_markdown(query, None, error="Missing SCIRA_API_KEY. Set env var or pass api_key.")

    url = f"{base_url.rstrip('/')}/api/people"
    payload: dict[str, object] = {"query": query}
    if isinstance(limit, int) and limit > 0:
        payload["limit"] = limit

    data, error = _post_json(url, _build_headers(key), payload, timeout)
    if error:
        return _format_people_markdown(query, None, error=error)

    people: list[dict[str, object]] = []
    if isinstance(data, dict):
        # Accept multiple common shapes
        people = _coerce_list(data.get("profiles") or data.get("results") or data.get("data"))
        if not people and isinstance(data.get("profile"), dict):
            people = [data["profile"]]  # type: ignore[index]

    return _format_people_markdown(query, people)


# if __name__ == "__main__":
#     api_key = os.environ.get("SCIRA_API_KEY")  # noqa: ERA001
#     if not api_key:
#         raise ValueError("SCIRA_API_KEY is not set")  # noqa: ERA001
#     print(scira_search("Latest developments in New York City Mayor Elections 2025", api_key=api_key))  # noqa: ERA001
#     print(scira_people("Satya Nadella CEO Microsoft", api_key=api_key))  # noqa: ERA001
