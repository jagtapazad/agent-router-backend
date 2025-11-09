"""Parallel Task API Deep Research tool: create and fetch structured research.

Prerequisites:
- pip install parallel
- Set env var: PARALLEL_API_KEY

Docs: https://docs.parallel.ai/task-api/task-deep-research
"""

from __future__ import annotations

import json
import os
import time
import requests
from pathlib import Path

from dotenv import load_dotenv
from parallel import Parallel

# Load project-level .env if present (keeps examples easy to run locally)
load_dotenv(dotenv_path=Path(__file__).parent.parent.parent.parent / ".env")


def _get_api_key(explicit: str | None) -> str | None:
    """Return explicit key or resolve from environment variables."""
    return explicit or os.environ.get("PARALLEL_API_KEY")


def _stringify_output(output: object) -> str:
    """Convert Parallel output into a human-friendly string.

    - Strings pass through as-is.
    - Dicts/Lists are rendered as compact JSON.
    - Other types are stringified.
    """
    if isinstance(output, str):
        return output.strip()
    if isinstance(output, (dict, list)):
        try:
            return json.dumps(output, ensure_ascii=False, indent=2)
        except (TypeError, ValueError):
            return str(output)
    return str(output)


def _format_markdown(
    query: str,
    run_id: str | None,
    output_text: str | None,
    error: str | None,
) -> str:
    """Render a concise markdown block for the deep research result."""
    if error:
        lines = [
            "## Parallel Deep Research",
            "",
            f"- Query: {query}",
            "- Status: error",
            "",
            f"> {error}",
        ]
        return "\n".join(lines).rstrip() + "\n"

    lines: list[str] = [
        "## Parallel Deep Research",
        "",
        f"- Query: {query}",
    ]
    if run_id:
        lines.append(f"- Run ID: {run_id}")
    lines.append("")
    if output_text and output_text.strip():
        # Prefer readable JSON block when output looks structured
        is_probably_json = output_text.lstrip().startswith(("{", "["))
        if is_probably_json:
            lines.extend(["### Output", "", "```json", output_text.strip(), "```"])
        else:
            lines.extend(["### Output", "", output_text.strip()])
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def parallel_deep_research(
    query: str,
    *,
    processor: str = "pro",
    api_timeout: int = 3_600,
    api_key: str | None = None,
) -> str:
    """Run Parallel Task API deep research with the pro processor and auto schema.

    Args:
        query: The research prompt or instructions.
        processor: Parallel processor to use. Defaults to "pro".
        api_timeout: Max seconds to wait for result retrieval. Defaults to 3600.
        api_key: Optional API key; falls back to PARALLEL_API_KEY.

    Returns:
        Markdown string with the research output (or concise error details).
    """
    # Respect user's preference for top-level definitions and clarity [[memory:10987455]]
    key = _get_api_key(api_key)
    if not key:
        return _format_markdown(
            query=query,
            run_id=None,
            output_text=None,
            error="Missing PARALLEL_API_KEY. Set env var or pass api_key.",
        )

    try:

        client = Parallel(api_key=key)

        # Some SDK versions support output_schema="auto".
        # We try with auto schema first, and on TypeError (unexpected kwarg) retry without.
        run_id: str | None = None
        task_run: object | None = None
        try:
            task_run = client.task_run.create(
                input=query,
                processor=processor,
                output_schema="auto",
            )
        except TypeError:
            task_run = client.task_run.create(
                input=query,
                processor=processor,
            )

        run_id = getattr(task_run, "run_id", None) or getattr(task_run, "id", None)

        # Retrieve results by polling status until completion (or failure/timeout)
        rid = str(run_id) if run_id is not None else None
        if not rid:
            return _format_markdown(
                query=query,
                run_id=None,
                output_text=None,
                error="Parallel task did not return a run_id.",
            )

        start_ts = time.monotonic()
        while True:
            status_obj = client.task_run.status(rid)
            status_value = getattr(status_obj, "status", None) or getattr(status_obj, "state", None)
            status_str = str(status_value).lower() if status_value is not None else ""

            if status_str in {"completed", "succeeded", "success"}:
                break
            if status_str in {"failed", "error", "canceled", "cancelled"}:
                err_detail = getattr(status_obj, "error", None) or getattr(status_obj, "message", None) or f"Task ended with status: {status_str}"
                return _format_markdown(
                    query=query,
                    run_id=rid,
                    output_text=None,
                    error=str(err_detail),
                )
            if time.monotonic() - start_ts > api_timeout:
                return _format_markdown(
                    query=query,
                    run_id=rid,
                    output_text=None,
                    error=f"Timed out after {api_timeout}s waiting for task to complete.",
                )
            time.sleep(10.0)

        # Once completed, fetch the final result (shorter wait since it's done)
        result_timeout = api_timeout if api_timeout and api_timeout > 0 else 600
        run_result = client.task_run.result(rid, api_timeout=result_timeout)
        raw_output = getattr(run_result, "output", None)
        output_text = _stringify_output(raw_output) if raw_output is not None else None

        return _format_markdown(
            query=query,
            run_id=str(run_id) if run_id else None,
            output_text=output_text,
            error=None,
        )
    except Exception as err:  # pragma: no cover - network/SDK dependent  # noqa: BLE001
        return _format_markdown(
            query=query,
            run_id=None,
            output_text=None,
            error=f"Parallel deep research failed: {err!s}",
        )


def _get_attr_or_key(obj: object, key: str, default: object | None = None) -> object | None:
    """Safely read attribute or dict key from SDK objects or plain dicts."""
    if obj is None:
        return default
    if isinstance(obj, dict) and key in obj:  # type: ignore[truthy-bool]
        return obj.get(key, default)  # type: ignore[union-attr]
    return getattr(obj, key, default)  # type: ignore[attr-defined]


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


def _format_search_item(index: int, item: object) -> list[str]:
    """Format a single search result item into markdown lines."""
    title = _get_attr_or_key(item, "title", default="Untitled")
    url = _get_attr_or_key(item, "url")
    excerpt = (
        _get_attr_or_key(item, "excerpt", default=None)
        or _get_attr_or_key(item, "excerpts", default=None)
        or _get_attr_or_key(item, "summary", default=None)
        or _get_attr_or_key(item, "text", default=None)
    )
    if isinstance(excerpt, list) and excerpt:
        excerpt = excerpt[0]
    score = _get_attr_or_key(item, "score", default=None)
    source = _domain_from_url(url if isinstance(url, str) else None)

    header = f"{index}. {f'[{title}]({url})' if isinstance(url, str) and url else str(title)}"
    lines = [header]
    if isinstance(source, str) and source:
        lines.append(f"   - Source: {source}")
    if score is not None:
        try:
            lines.append(f"   - Score: {float(score):.2f}")
        except (TypeError, ValueError):
            lines.append(f"   - Score: {score}")
    if isinstance(excerpt, str) and excerpt:
        lines.append(f"   - Excerpt: {_truncate(excerpt, 1000)}")
    lines.append("")
    return lines


def _format_search_markdown(
    objective: str | None,
    search_queries: list[str] | None,
    mode: str,
    results: list[object],
    error: str | None = None,
) -> str:
    """Render web search results in a normalized markdown format."""
    heading = "## Parallel Web Search Results"
    if error:
        meta: list[str] = []
        if isinstance(mode, str) and mode:
            meta.append(f"- Mode: {mode}")
        if isinstance(objective, str) and objective:
            meta.append(f"- Objective: {objective}")
        if search_queries:
            meta.append(f"- Queries: {len(search_queries)}")
        meta_text = "\n".join([*meta, "- Total results: 0", ""])
        return f"{heading}\n\n{meta_text}> {error}\n"

    lines: list[str] = [heading, ""]
    if isinstance(mode, str) and mode:
        lines.append(f"- Mode: {mode}")
    if isinstance(objective, str) and objective:
        lines.append(f"- Objective: {objective}")
    if search_queries:
        lines.append(f"- Queries: {len(search_queries)}")
    lines.append(f"- Total results: {len(results)}")
    lines.append("")

    for i, item in enumerate(results, start=1):
        lines.extend(_format_search_item(i, item))

    return "\n".join(lines).rstrip() + "\n"


def parallel_web_search(
    objective: str | None,
    *,
    search_queries: list[str] | None = None,
    mode: str = "agentic",
    max_results: int | None = None,
    source_policy: dict[str, object] | None = None,
    excerpts: dict[str, object] | None = None,
    fetch_policy: dict[str, object] | None = None,
    api_key: str | None = None,
    timeout: int = 60,
    beta_version: str | None = "search-extract-2025-10-10",
) -> str:
    """Search the web using Parallel's Search API (best practices).

    Provide both objective and search_queries for best results.
    Docs: https://docs.parallel.ai/search/best-practices
    """
    key = _get_api_key(api_key)
    if not key:
        return _format_search_markdown(objective, search_queries, mode, results=[], error="Missing PARALLEL_API_KEY. Set env var or pass api_key.")
    if not (objective or search_queries):
        return _format_search_markdown(objective, search_queries, mode, results=[], error="Provide at least one of objective or search_queries.")

    try:
        # Use REST Quickstart endpoint for parity with documentation
        url = "https://api.parallel.ai/v1beta/search"
        headers: dict[str, str] = {"Content-Type": "application/json", "x-api-key": key}
        if isinstance(beta_version, str) and beta_version:
            headers["parallel-beta"] = beta_version

        payload: dict[str, object] = {}
        if isinstance(objective, str) and objective:
            payload["objective"] = objective
        if search_queries:
            payload["search_queries"] = search_queries
        if isinstance(max_results, int) and max_results > 0:
            payload["max_results"] = max_results
        if isinstance(mode, str) and mode:
            payload["mode"] = mode
        if source_policy:
            payload["source_policy"] = source_policy
        if excerpts:
            payload["excerpts"] = excerpts
        if fetch_policy:
            payload["fetch_policy"] = fetch_policy

        resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
        resp.raise_for_status()
        data = resp.json()
        results = data.get("results", []) if isinstance(data, dict) else []
        if not isinstance(results, list):
            results = []
        return _format_search_markdown(objective, search_queries, mode, results=results, error=None)
    except Exception as err:  # pragma: no cover - network/SDK dependent  # noqa: BLE001
        return _format_search_markdown(objective, search_queries, mode, results=[], error=f"Parallel web search failed: {err!s}")


__all__ = ["parallel_deep_research", "parallel_web_search"]


# if __name__ == "__main__":
    # Example run: market research with the pro processor and auto schema
    # example_query = (
    #     "Create a comprehensive market research report on the HVAC industry in the USA, "
    #     "including an analysis of recent M&A activity and other relevant details."
    # )
    # print(parallel_deep_research(example_query, processor="pro", api_timeout=3600))

    # Example Parallel web search using best practices (objective + search_queries)
    # example_objective = (
    #     "I'm preparing Q1 2025 investor materials for a fintech startup. Find recent announcements "
    #     "(past 3 months) from the Federal Reserve and SEC about digital asset regulations and banking "
    #     "partnerships with crypto firms."
    # )
    # example_queries = ["Federal Reserve crypto guidance 2025", "SEC digital asset policy", "bank crypto partnership regulations"]
    # print(
    #     parallel_web_search(
    #         example_objective,
    #         search_queries=example_queries,
    #         mode="agentic",
    #         max_results=10,
    #         excerpts={"max_chars_per_result": 10000},
    #         beta_version="search-extract-2025-10-10",
    #     )
    # )


