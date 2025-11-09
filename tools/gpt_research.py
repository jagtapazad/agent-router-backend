"""GPT Researcher tool: generate AI-powered research reports.

Prerequisites:
- pip install gpt-researcher
- Set env vars: OPENAI_API_KEY, TAVILY_API_KEY

Docs: https://docs.gptr.dev/docs/gpt-researcher/getting-started/introduction
"""

from __future__ import annotations

import asyncio
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from gpt_researcher import GPTResearcher

load_dotenv(dotenv_path=Path(__file__).parent.parent.parent.parent / ".env")

def _missing_env_vars(required: list[str]) -> list[str]:
    """Return a list of missing required environment variables."""
    return [key for key in required if not os.environ.get(key)]


def _extract_source_title_url(item: dict[str, Any]) -> tuple[str, str | None]:
    """Best-effort extraction of a human-friendly title and URL from a source dict."""
    title_keys = ("title", "name", "headline")
    url_keys = ("url", "link", "source", "source_url", "permalink")

    title = next((str(item[k]) for k in title_keys if k in item and item[k]), "Source")
    url = next((str(item[k]) for k in url_keys if k in item and item[k]), None)
    return title, url


async def _run_gpt_research(
    query: str,
    report_type: str,
    tone: str,
    verbose: bool,
    custom_prompt: str | None,
) -> str:
    """Run GPT Researcher and format a markdown report with sources and costs."""
    # Local import so this file remains importable without the optional dependency
    researcher = GPTResearcher(
        query=query,
        report_type=report_type,
        tone=tone,
        verbose=verbose,
    )

    # Conduct research and generate the report
    await researcher.conduct_research()
    if custom_prompt:
        report = await researcher.write_report(custom_prompt=custom_prompt)
    else:
        report = await researcher.write_report()

    # Optional metadata
    costs = researcher.get_costs()
    sources = researcher.get_research_sources()

    # Format output as markdown for easy display/consumption
    lines: list[str] = [
        "## GPT Researcher Report",
        "",
        f"- Query: {query}",
        f"- Report type: {report_type}",
        f"- Tone: {tone}",
    ]

    # Costs, if available
    if isinstance(costs, dict) and costs:
        lines.append("- Costs:")
        for k, v in costs.items():
            lines.append(f"  - {k}: {v}")

    lines.extend(["", report.strip(), ""])

    # Render sources if present
    if isinstance(sources, list) and sources:
        lines.append("### Sources")
        for idx, src in enumerate(sources, start=1):
            if isinstance(src, dict):
                title, url = _extract_source_title_url(src)
            else:
                title, url = (str(src), None)
            if url:
                lines.append(f"[{idx}] {title}: {url}")
            else:
                lines.append(f"[{idx}] {title}")
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def gpt_researcher_report(
    query: str,
    report_type: str = "detailed_report",
    tone: str = "objective",
    custom_prompt: str | None = None,
    verbose: bool = True,
) -> str:
    """Generate a comprehensive research report using GPT Researcher.

    Parameters:
    - query: The research topic or question to investigate.
    - report_type: One of "research_report", "detailed_report", "resource_report",
      "outline_report", "custom_report", or "subtopic_report".
    - tone: Writing tone, e.g. "objective", "formal", "analytical", etc.
    - custom_prompt: Optional custom instructions for the report writer.
    - verbose: Whether GPT Researcher should log verbose progress.

    Returns: Markdown string containing the report, costs, and sources.
    """
    missing = _missing_env_vars(["OPENAI_API_KEY", "TAVILY_API_KEY"])
    if missing:
        missing_list = ", ".join(missing)
        return (
            "## GPT Researcher Error\n\n"
            f"Missing required environment variables: {missing_list}.\n\n"
            "Set them via environment or a .env file and try again.\n"
        )

    try:
        return asyncio.run(
            _run_gpt_research(query, report_type, tone, verbose, custom_prompt)
        )
    except RuntimeError:
        # Fallback for environments with an active running loop (e.g., notebooks)
        loop = asyncio.new_event_loop()
        try:
            return loop.run_until_complete(
                _run_gpt_research(query, report_type, tone, verbose, custom_prompt)
            )
        finally:
            loop.close()


__all__ = ["gpt_researcher_report"]

if __name__ == "__main__":
    print(gpt_researcher_report(query="Latest developments in New York City Mayor Elections 2025", report_type="detailed_report", tone="objective", verbose=True))
