"""Perplexity Web Search and Chat tools.

This provides a thin wrapper around the official Perplexity Python SDK to perform
web searches and return a compact JSON-friendly result structure.

Usage requirements:
- Either `pip install perplexity` (official SDK for search + chat)
- Or `pip install perplexityai` (OpenAI-compatible client for chat)
- Set env var PERPLEXITY_API_KEY or PPLX_API_KEY (or pass api_key explicitly)
"""

from __future__ import annotations

import os
from collections.abc import Mapping
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
# from perplexity.types import SearchResponse, SearchResult, SearchResultSource, SearchResultSourceType

# Load project-level .env if present (keeps examples easy to run locally)
load_dotenv(dotenv_path=Path(__file__).parent.parent.parent.parent / ".env")


def _get_api_key(api_key: str | None) -> str | None:
    """Return explicit key or resolve from common environment variables."""
    return api_key or os.environ.get("PERPLEXITY_API_KEY") or os.environ.get("PPLX_API_KEY")


def _get_attr_or_key(obj: Any, key: str, default: Any = None) -> Any:
    """Safely read attribute or dict key from SDK objects or plain dicts."""
    if obj is None:
        return default
    if isinstance(obj, Mapping) and key in obj:
        return obj.get(key, default)
    return getattr(obj, key, default)


def perplexity_search(
    query: str,
    *,
    max_results: int = 10,
    max_tokens: int = 25_000,
    max_tokens_per_page: int = 1_024,
    country: str | None = None,
    api_key: str | None = None,
) -> dict[str, Any]:
    """Search the web using Perplexity and return a JSON-friendly dict.

    Args:
        query: The search query.
        max_results: Maximum number of results to fetch.
        max_tokens: Global token cap for the search operation.
        max_tokens_per_page: Token cap per source page.
        country: Optional ISO country code for geo bias (e.g., "IN", "US").
        api_key: Optional Perplexity API key. Falls back to env vars.

    Returns:
        Dict with keys:
        - results: List of {title, url, snippet, date, last_updated}
        - id: Optional request id if provided by SDK/API
        - server_time: Optional server timing if provided by SDK/API
        - error: Present only on failure
    """
    key = _get_api_key(api_key)
    if not key:
        return {
            "error": "Missing Perplexity API key. Set PERPLEXITY_API_KEY or PPLX_API_KEY, or pass api_key.",
            "query": query,
        }

    try:
        try:
            # Try official SDK first
            from perplexity import Perplexity  # type: ignore
            client = Perplexity(api_key=key)
        except Exception as err:
            # Fallback to OpenAI-compatible client
            try:
                from openai import OpenAI  # type: ignore
                client = OpenAI(api_key=key, base_url="https://api.perplexity.ai")
            except Exception as err:
                return {
                    "error": "Missing Perplexity API key. Set PERPLEXITY_API_KEY or PPLX_API_KEY, or pass api_key.",
                    "query": query,
                    "error": f"OpenAI search failed: {err!s}",
                }

        # Build request kwargs, omitting Nones to match SDK expectations
        req_kwargs: dict[str, Any] = {
            "query": query,
            "max_results": max_results,
            "max_tokens": max_tokens,
            "max_tokens_per_page": max_tokens_per_page,
        }
        if country:
            req_kwargs["country"] = country

        search = client.search.create(**req_kwargs)

        # Normalize results list
        items: list[dict[str, Any]] = []
        for res in _get_attr_or_key(search, "results", default=[]) or []:
            title = _get_attr_or_key(res, "title")
            url = _get_attr_or_key(res, "url")
            snippet = _get_attr_or_key(res, "snippet")
            date = _get_attr_or_key(res, "date")
            last_updated = _get_attr_or_key(res, "last_updated")

            item: dict[str, Any] = {}
            if title is not None:
                item["title"] = title
            if url is not None:
                item["url"] = url
            if snippet is not None:
                item["snippet"] = snippet
            if date is not None:
                item["date"] = date
            if last_updated is not None:
                item["last_updated"] = last_updated
            if item:
                item["provider"] = "Perplexity"
                items.append(item)

        out: dict[str, Any] = {"results": items}

        # Optional metadata if available
        req_id = _get_attr_or_key(search, "id")
        server_time = _get_attr_or_key(search, "server_time")
        if req_id is not None:
            out["id"] = req_id
        if server_time is not None:
            out["server_time"] = server_time

        return out

    except Exception as err:  # pragma: no cover - network/SDK dependent
        return {"error": f"Perplexity search failed: {err!s}", "query": query}


def perplexity_chat(
    query: str,
    *,
    model: str = "sonar",
    max_tokens: int = 1024,
    temperature: float = 0.7,
    system_prompt: str | None = None,
    api_key: str | None = None,
) -> str:
    """Chat with Perplexity and return markdown with the answer and citations.

    Args:
        query: The user message content.
        model: Perplexity chat model (e.g., "sonar").
        max_tokens: Maximum tokens in the response.
        temperature: Sampling temperature for generation.
        system_prompt: Optional system instruction to guide responses.
        api_key: Optional Perplexity API key. Falls back to env vars.

    Returns:
        Markdown string containing the assistant's message followed by a Citations section
        when available. On failure, returns a concise error message string.
    """
    key = _get_api_key(api_key)
    if not key:
        return "Perplexity chat error: Missing API key. Set PERPLEXITY_API_KEY or PPLX_API_KEY."

    messages: list[dict[str, str]] = []
    if isinstance(system_prompt, str) and system_prompt.strip():
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": query})

    # Strategy 1: Use official SDK if available
    try:
        from perplexity import Perplexity
        client = Perplexity(api_key=key)
        resp = client.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=max_tokens,
            temperature=temperature,
        )
        # Extract main content
        choices = _get_attr_or_key(resp, "choices", default=[])
        content: str | None = None
        if isinstance(choices, list) and choices:
            first = choices[0]
            message = _get_attr_or_key(first, "message", default={})
            maybe_content = _get_attr_or_key(message, "content", default=None)
            if isinstance(maybe_content, str) and maybe_content.strip():
                content = maybe_content

        # Extract citations from multiple possible locations
        citations: list[str] = []
        raw_citations = _get_attr_or_key(resp, "citations", default=None)
        if isinstance(raw_citations, list):
            for c in raw_citations:
                # Items may be plain URLs or objects with a url field
                url = _get_attr_or_key(c, "url", default=c)
                if isinstance(url, str) and url and url not in citations:
                    citations.append(url)
        # Fallback to search_results if top-level citations are absent
        if not citations:
            search_results = _get_attr_or_key(resp, "search_results", default=[])
            if isinstance(search_results, list):
                for sr in search_results:
                    url = _get_attr_or_key(sr, "url", default=None)
                    if isinstance(url, str) and url and url not in citations:
                        citations.append(url)

        # Build markdown output
        base_text = content if isinstance(content, str) and content else str(resp)
        if citations:
            lines: list[str] = [base_text.rstrip(), "", "### Citations"]
            for i, u in enumerate(citations, start=1):
                lines.append(f"[{i}] {u}")
            return "\n".join(lines).rstrip()
        return base_text
    except Exception:
        from openai import OpenAI
        client = OpenAI(api_key=key, base_url="https://api.perplexity.ai")
        resp = client.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=max_tokens,
            temperature=temperature,
        )
        # Extract content
        choices = _get_attr_or_key(resp, "choices", default=[])
        content: str | None = None
        if isinstance(choices, list) and choices:
            first = choices[0]
            message = _get_attr_or_key(first, "message", default={})
            maybe_content = _get_attr_or_key(message, "content", default=None)
            if isinstance(maybe_content, str) and maybe_content.strip():
                content = maybe_content

        # Extract citations if present on the response
        citations: list[str] = []
        raw_citations = _get_attr_or_key(resp, "citations", default=None)
        if isinstance(raw_citations, list):
            for c in raw_citations:
                url = _get_attr_or_key(c, "url", default=c)
                if isinstance(url, str) and url and url not in citations:
                    citations.append(url)
        if not citations:
            search_results = _get_attr_or_key(resp, "search_results", default=[])
            if isinstance(search_results, list):
                for sr in search_results:
                    url = _get_attr_or_key(sr, "url", default=None)
                    if isinstance(url, str) and url and url not in citations:
                        citations.append(url)

        base_text = content if isinstance(content, str) and content else str(resp)
        if citations:
            lines: list[str] = [base_text.rstrip(), "", "### Citations"]
            for i, u in enumerate(citations, start=1):
                lines.append(f"[{i}] {u}")
            return "\n".join(lines).rstrip()
        return base_text
    except Exception:
        return "Perplexity chat error: OpenAI client failed."

__all__ = ["perplexity_search", "perplexity_chat"]
