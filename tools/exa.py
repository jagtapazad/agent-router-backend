"""Exa API tools: search and contents.

These tools call Exa's Search and Contents APIs and return normalized markdown.

Authentication: set the `EXA_API_KEY` environment variable, or pass `api_key`.
Docs: https://docs.exa.ai/
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import TYPE_CHECKING, Literal
from urllib.parse import urlsplit

import requests
from dotenv import load_dotenv

# Load project-level .env if present (keeps examples easy to run locally)
load_dotenv(dotenv_path=Path(__file__).parent.parent.parent.parent / ".env")

if TYPE_CHECKING:  # Only for type hints, not at runtime
    from collections.abc import Mapping

# Display / truncation limits
HTTP_BAD_REQUEST = 400
MAX_SNIPPET_LEN = 400
MAX_SUMMARY_LEN = 1000


def _get_api_key(api_key: str | None) -> str | None:
    """Return the provided API key or the one from the environment."""
    return api_key or os.environ.get("EXA_API_KEY")


def _build_headers(api_key: str) -> dict[str, str]:
    """Common headers for Exa APIs."""
    # Exa accepts x-api-key; this mirrors the pattern used in scira.py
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
        detail = (resp.text or "").strip()
        if len(detail) > 500:
            detail = detail[:500] + "…"
        return None, f"HTTP {resp.status_code}: {detail}"

    try:
        return resp.json(), None
    except ValueError:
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


def _get_item_url(item: Mapping[str, object]) -> str | None:
    """Extract a canonical URL from a result item if present."""
    value = _safe_get(item, "url", "link", "sourceUrl", "permalink", default=None)
    return value if isinstance(value, str) else None


def _format_search_item(index: int, item: Mapping[str, object]) -> list[str]:
    """Format a single search result item into markdown lines."""
    title = _safe_get(item, "title", "name", "headline", default="Untitled")
    url = _safe_get(item, "url", "link", "sourceUrl", "permalink", default=None)
    snippet = _safe_get(item, "snippet", "summary", "description", "content", "text", default=None)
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
    page_content = _safe_get(item, "pageContent", default=None)
    if isinstance(page_content, str) and page_content:
        lines.append(f"   - Content: {page_content}")
    lines.append("")
    return lines


def _format_search_markdown(query: str, *, summary: str | None, sources: list[dict[str, object]], error: str | None = None) -> str:
    """Render search results with an optional summary and enumerated sources."""
    if error:
        return (
            f"## Exa Search Results\n\n"
            f"- Query: {query}\n"
            f"- Total sources: 0\n\n"
            f"> Error: {error}\n"
        )

    lines: list[str] = ["## Exa Search Results", "", f"- Query: {query}", f"- Total sources: {len(sources)}"]
    if isinstance(summary, str) and summary.strip():
        lines.extend([f"- Summary: {_truncate(summary, MAX_SUMMARY_LEN)}"])
    lines.append("")

    for i, src in enumerate(sources, start=1):
        lines.extend(_format_search_item(i, src))

    return "\n".join(lines).rstrip() + "\n"


def _format_content_item(index: int, item: Mapping[str, object]) -> list[str]:
    """Format a single content item into markdown lines."""
    title = _safe_get(item, "title", "name", default="Untitled")
    url = _safe_get(item, "url", "link", "permalink", default=None)
    published = _safe_get(item, "publishedDate", "published", "date", default=None)
    author = _safe_get(item, "author", default=None)
    text = _safe_get(item, "text", "content", "pageContent", default=None)

    header = f"{index}. {f'[{title}]({url})' if isinstance(url, str) and url else title}"
    lines = [header]
    meta_parts: list[str] = []
    if isinstance(author, str) and author:
        meta_parts.append(f"Author: {author}")
    if isinstance(published, str) and published:
        meta_parts.append(f"Published: {published}")
    domain = _domain_from_url(url if isinstance(url, str) else None)
    if domain:
        meta_parts.append(f"Source: {domain}")
    if meta_parts:
        lines.append("   - " + "; ".join(meta_parts))
    if isinstance(text, str) and text:
        lines.append(f"   - Content: {_truncate(text, MAX_SNIPPET_LEN)}")
    lines.append("")
    return lines


def _format_contents_markdown(targets: list[str], contents: list[dict[str, object]] | None, *, target_type: str, error: str | None = None) -> str:
    """Render contents in a consistent markdown format."""
    heading = "## Exa Contents Results"
    if error:
        return (
            f"{heading}\n\n"
            f"- Targets ({target_type}): {len(targets)}\n"
            f"- Total documents: 0\n\n"
            f"> Error: {error}\n"
        )

    contents = contents or []
    lines: list[str] = [heading, "", f"- Targets ({target_type}): {len(targets)}", f"- Total documents: {len(contents)}", ""]

    for i, doc in enumerate(contents, start=1):
        lines.extend(_format_content_item(i, doc))

    return "\n".join(lines).rstrip() + "\n"


def _post_with_fallbacks(
    base_url: str,
    paths: list[str],
    headers: dict[str, str],
    payload: dict[str, object],
    timeout: int,
) -> tuple[object | None, str | None]:
    """Try multiple endpoint path candidates until one works or all fail."""
    last_error: str | None = None
    for path in paths:
        url = f"{base_url.rstrip('/')}/{path.lstrip('/')}"
        data, error = _post_json(url, headers, payload, timeout)
        if not error:
            return data, None
        last_error = error
    return None, last_error or "All endpoints failed"


def _exa_search_api(
    query: str,
    *,
    num_results: int,
    use_autoprompt: bool,
    include_domains: list[str] | None,
    exclude_domains: list[str] | None,
    api_key: str,
    base_url: str,
    timeout: int,
) -> tuple[str | None, list[dict[str, object]], str | None]:
    """Call Exa search and return (summary, sources, error)."""
    payload: dict[str, object] = {"query": query}
    if isinstance(num_results, int) and num_results > 0:
        payload["numResults"] = num_results
    if isinstance(use_autoprompt, bool):
        payload["useAutoprompt"] = use_autoprompt
    if include_domains:
        payload["includeDomains"] = include_domains
    if exclude_domains:
        payload["excludeDomains"] = exclude_domains

    data, error = _post_with_fallbacks(
        base_url,
        paths=["search", "v1/search", "api/search"],
        headers=_build_headers(api_key),
        payload=payload,
        timeout=timeout,
    )
    if error:
        return None, [], error

    summary: str | None = None
    sources: list[dict[str, object]] = []
    if isinstance(data, dict):
        summary = (_safe_get(data, "summary", "text") or None)  # type: ignore[assignment]
        sources = _coerce_list(data.get("results") or data.get("items") or data.get("sources"))
    return summary if isinstance(summary, str) else None, sources, None


def _exa_contents_api(
    *,
    urls: list[str] | None,
    ids: list[str] | None,
    include_fields: list[str] | None,
    max_chars: int | None,
    api_key: str,
    base_url: str,
    timeout: int,
) -> tuple[list[dict[str, object]], str | None]:
    """Call Exa contents and return (documents, error)."""
    if not urls and not ids:
        return [], "Provide at least one URL or ID."

    payload: dict[str, object] = {}
    if urls:
        payload["urls"] = urls
    if ids:
        payload["ids"] = ids
    if include_fields:
        payload["include"] = include_fields
    if isinstance(max_chars, int) and max_chars > 0:
        payload["maxCharacters"] = max_chars

    data, error = _post_with_fallbacks(
        base_url,
        paths=["contents", "v1/contents", "api/contents"],
        headers=_build_headers(api_key),
        payload=payload,
        timeout=timeout,
    )
    if error:
        return [], error

    docs: list[dict[str, object]] = []
    if isinstance(data, dict):
        docs = _coerce_list(data.get("results") or data.get("data") or data.get("documents") or data.get("contents"))
    return docs, None


def _load_contents_via_webloader(urls: list[str], *, max_chars: int) -> dict[str, str]:
    """Load page text for each URL using LangChain's WebBaseLoader when available.

    Returns a mapping of url -> truncated_text.
    """
    try:
        # Local import to keep this module importable without the optional dependency
        from langchain_community.document_loaders import WebBaseLoader  # type: ignore[import-not-found]
    except Exception:
        return {}

    if not urls:
        return {}
    # WebBaseLoader can take a list of urls; we load once to reduce overhead.
    try:
        loader = WebBaseLoader(urls)  # type: ignore[arg-type]
        docs = loader.load()
    except Exception:
        return {}

    url_to_text: dict[str, list[str]] = {u: [] for u in urls}
    for doc in docs:
        # Best-effort URL retrieval from metadata
        meta = getattr(doc, "metadata", {}) or {}
        source_url = meta.get("source") or meta.get("url")
        text = getattr(doc, "page_content", None)
        if isinstance(source_url, str) and isinstance(text, str) and source_url in url_to_text:
            url_to_text[source_url].append(text.strip())

    # Join and truncate
    out: dict[str, str] = {}
    for u, parts in url_to_text.items():
        if not parts:
            continue
        joined = " ".join(p for p in parts if p)
        out[u] = _truncate(joined, max_chars)
    return out


def _load_contents_via_bs4(urls: list[str], *, max_chars: int, timeout: int = 15) -> dict[str, str]:
    """Load page text for each URL using BeautifulSoup4.

    - Fetches each URL with requests.
    - Parses HTML and extracts human-readable content (paragraphs).
    - Returns a mapping of url -> truncated_text.
    """
    if not urls:
        return {}
    try:
        # Local import keeps module importable without optional dependency
        from bs4 import BeautifulSoup  # type: ignore[import-not-found]
    except Exception:
        return {}

    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; DeepAgents/0.2; +https://docs.langchain.com/oss/python/deepagents/overview)"
    }
    out: dict[str, str] = {}
    for u in urls:
        try:
            resp = requests.get(u, headers=headers, timeout=timeout)
            resp.raise_for_status()
        except requests.RequestException:
            continue

        try:
            soup = BeautifulSoup(resp.text, "html.parser")
            # Prefer content in <article> or <main>; fallback to all paragraphs
            container = soup.find("article") or soup.find("main")
            paragraphs = container.find_all("p") if container else soup.find_all("p")
            text = " ".join(p.get_text(separator=" ", strip=True) for p in paragraphs)
            text = " ".join(text.split())  # normalize whitespace
            if text:
                out[u] = _truncate(text, max_chars)
        except Exception:  # noqa: BLE001, S112
            # Parsing issues should not break overall flow
            continue
    return out


def exa_search(  # noqa: PLR0912
    query: str,
    *,
    num_results: int = 10,
    use_autoprompt: bool = True,
    include_domains: list[str] | None = None,
    exclude_domains: list[str] | None = None,
    include_page_content: bool = True,
    content_provider: Literal["bs4", "webloader", "exa"] = "bs4",
    max_content_chars: int = 512,
    api_key: str | None = None,
    base_url: str = "https://api.exa.ai",
    timeout: int = 60,
) -> str:
    """Search via Exa and return normalized markdown.

    This sends a best-effort payload compatible with Exa's Search API.
    """
    key = _get_api_key(api_key)
    if not key:
        return _format_search_markdown(query, summary=None, sources=[], error="Missing EXA_API_KEY. Set env var or pass api_key.")

    summary, sources, error = _exa_search_api(
        query,
        num_results=num_results,
        use_autoprompt=use_autoprompt,
        include_domains=include_domains,
        exclude_domains=exclude_domains,
        api_key=key,
        base_url=base_url,
        timeout=timeout,
    )
    if error:
        return _format_search_markdown(query, summary=None, sources=[], error=error)

    # Optionally augment each result with page content
    if include_page_content and sources:
        urls: list[str] = []
        for item in sources:
            u = _get_item_url(item)
            if isinstance(u, str) and u:
                urls.append(u)
        # Deduplicate while preserving order
        seen: set[str] = set()
        unique_urls = [u for u in urls if not (u in seen or seen.add(u))]

        url_to_text: dict[str, str] = {}
        if content_provider == "bs4":
            url_to_text = _load_contents_via_bs4(unique_urls, max_chars=max_content_chars, timeout=timeout)
            if not url_to_text:
                # Fallback to Exa contents if bs4 produced nothing
                docs, _err = _exa_contents_api(
                    urls=unique_urls,
                    ids=None,
                    include_fields=["text", "url"],
                    max_chars=max_content_chars,
                    api_key=key,
                    base_url=base_url,
                    timeout=timeout,
                )
                for d in docs:
                    u = _safe_get(d, "url", default=None)
                    t = _safe_get(d, "text", "content", default=None)
                    if isinstance(u, str) and isinstance(t, str):
                        url_to_text[u] = _truncate(t, max_content_chars)
        elif content_provider == "webloader":
            url_to_text = _load_contents_via_webloader(unique_urls, max_chars=max_content_chars)
            # Fallback to Exa contents if webloader produced nothing
            if not url_to_text:
                docs, _err = _exa_contents_api(
                    urls=unique_urls,
                    ids=None,
                    include_fields=["text", "url"],
                    max_chars=max_content_chars,
                    api_key=key,
                    base_url=base_url,
                    timeout=timeout,
                )
                for d in docs:
                    u = _safe_get(d, "url", default=None)
                    t = _safe_get(d, "text", "content", default=None)
                    if isinstance(u, str) and isinstance(t, str):
                        url_to_text[u] = _truncate(t, max_content_chars)
        else:
            docs, _err = _exa_contents_api(
                urls=unique_urls,
                ids=None,
                include_fields=["text", "url"],
                max_chars=max_content_chars,
                api_key=key,
                base_url=base_url,
                timeout=timeout,
            )
            for d in docs:
                u = _safe_get(d, "url", default=None)
                t = _safe_get(d, "text", "content", default=None)
                if isinstance(u, str) and isinstance(t, str):
                    url_to_text[u] = _truncate(t, max_content_chars)

        # Merge back onto items
        if url_to_text:
            for item in sources:
                u = _get_item_url(item)
                if isinstance(u, str) and u in url_to_text:
                    # Pre-truncate and store under a dedicated key so label is 'Content'
                    item["pageContent"] = url_to_text[u]

    return _format_search_markdown(query, summary=summary if isinstance(summary, str) else None, sources=sources)


def exa_contents(
    *,
    urls: list[str] | None = None,
    ids: list[str] | None = None,
    include_fields: list[str] | None = None,
    max_chars: int | None = None,
    api_key: str | None = None,
    base_url: str = "https://api.exa.ai",
    timeout: int = 60,
) -> str:
    """Fetch contents from Exa given URLs or document IDs and return markdown."""
    key = _get_api_key(api_key)
    targets: list[str] = []
    if urls:
        targets.extend(urls)
    if ids:
        targets.extend(ids)
    if not key:
        return _format_contents_markdown(targets, None, target_type="urls/ids", error="Missing EXA_API_KEY. Set env var or pass api_key.")
    if not urls and not ids:
        return _format_contents_markdown([], None, target_type="urls/ids", error="Provide at least one URL or ID.")

    payload: dict[str, object] = {}
    if urls:
        payload["urls"] = urls
    if ids:
        payload["ids"] = ids
    if include_fields:
        payload["include"] = include_fields
    if isinstance(max_chars, int) and max_chars > 0:
        payload["maxCharacters"] = max_chars

    data, error = _post_with_fallbacks(
        base_url,
        paths=["contents", "v1/contents", "api/contents"],
        headers=_build_headers(key),
        payload=payload,
        timeout=timeout,
    )
    if error:
        return _format_contents_markdown(targets, None, target_type="urls/ids", error=error)

    docs: list[dict[str, object]] = []
    if isinstance(data, dict):
        # Accept multiple common shapes
        docs = _coerce_list(data.get("results") or data.get("data") or data.get("documents") or data.get("contents"))

    return _format_contents_markdown(targets, docs, target_type="urls/ids")


__all__ = ["exa_search", "exa_contents"]

# if __name__ == "__main__":
#     api_key = os.environ.get("EXA_API_KEY")
#     if not api_key:
#         raise ValueError("EXA_API_KEY is not set")
#     print(exa_search("Zohram Mamdani", api_key=api_key))


