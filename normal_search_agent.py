"""
Simple deep agent for general web searches using only Perplexity tools.

Exports:
- normal_search_agent: a compiled deep agent configured with `perplexity_search`
  and `perplexity_chat` for straightforward search-and-summarize tasks.
"""

from datetime import UTC, datetime

import langchain_openai as openai
from deepagents import create_deep_agent

from checkpointer import get_checkpointer
from tools.perplexityai import perplexity_chat, perplexity_search

# Capture the current date for light recency context in the prompt
today = datetime.now(UTC).strftime("%Y-%m-%d")

# Minimal, generic system instructions tuned for simple search + synthesis
system_instructions = f"""
You are a concise, neutral research assistant.
Use the provided tools to find and synthesize current, credible information.
Today's date is {today}
Guidelines:
- Prefer `perplexity_search` to discover and collect sources.
- Add recency context to the search queries.
- Use `perplexity_chat` to synthesize or clarify answers with links when helpful.
- Keep responses focused, skimmable, and actionable. Include citations/links for key claims.
- Do not write files; keep all content inline.

Output format:
- Return your final message as a **dictionary** containing:
- `"result"` → the result of the search
- `"sources"` → an array of all cited sources (no duplicates)
   format:
   {{
     "id": <integer starting at 1>,
     "title": "<title>",
     "url": "<canonical url>",
     "publisher": "<organization>",
     "date": "YYYY-MM-DD",
     "provider": "perplexity or exa"
   }}
"""

# Configure only the Perplexity tools for this agent
top_level_tools = [perplexity_search, perplexity_chat]

# Optional checkpointer for state persistence across turns
checkpointer = get_checkpointer()

# Lightweight OpenAI model for orchestration; falls back to DeepAgents defaults if desired
model = openai.ChatOpenAI(model="gpt-5-mini", reasoning_effort="low")

# Create the compiled deep agent
normal_search_agent = create_deep_agent(
    tools=top_level_tools,
    system_prompt=system_instructions,
    model=model,
    debug=True,
    checkpointer=checkpointer,
    name="normal-search-agent",
)

# Export for langgraph-cli or other orchestrators
__all__ = ["normal_search_agent"]


