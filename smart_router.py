"""Smart Router workflow with LangGraph.

Two-step flow:
1) Classify the user query into one of: market research, scientific research, general deep research, normal search.
2) Conditionally route to the matching (stub) agent and return its output.

Model: OpenAI `gpt-5-chat-latest` via langchain_openai.ChatOpenAI (uses OPENAI_API_KEY).
"""

from __future__ import annotations

import uuid
from typing import Annotated, Any, Literal, TypedDict

from langchain_core.messages import AnyMessage, HumanMessage
from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI
from langgraph.graph import END, StateGraph
from langgraph.graph.message import add_messages
from pydantic import BaseModel, Field

from checkpointer import checkpointer
from market_research_agent import market_research_agent as market_research_deep_agent
from normal_search_agent import normal_search_agent as normal_search_deep_agent
from scientific_research_agent import scientific_research_agent as scientific_research_deep_agent


class WorkflowModel(BaseModel):
    """State passed through the workflow."""

    user_message: HumanMessage = Field(description="The user message.")
    thread_id: str = Field(description="The thread id of the workflow.")
    mode: Literal["market research", "scientific research", "general deep research", "normal search"] = Field(description="The mode of the workflow.", default="smart_router")
    output: str = Field(default="", description="The output of the workflow.")
    messages: Annotated[list[AnyMessage], add_messages] = Field(default=[], description="The messages of the workflow.")


# Initialize LLM once and reuse
llm = ChatOpenAI(model="gpt-5-chat-latest", temperature=0)

classification_prompt = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You are a router that assigns each input to exactly one label.\n\n"
            "Allowed labels (return one, lowercase, exact match): market research | scientific research | general deep research | normal search.\n\n"
            "Definitions:\n"
            "- market research: business/market intelligence (TAM/SAM/SOM, pricing, competitors, GTM, segmentation, regulation) for a product/industry.\n"
            "- scientific research: academic/scientific literature and methods (experiments/trials, effect sizes/CIs, mechanisms, peer-reviewed or preprint context).\n"
            "- general deep research: multi-part or ambiguous analytical brief requiring broad synthesis not clearly business- or science-specific.\n"
            "- normal search: simple fact lookup, how-to, or navigational query likely answerable by a quick search.\n\n"
            "Tie-breakers:\n"
            "- If about market size/pricing/competitors → market research.\n"
            "- If about experiments/methods/peer-reviewed findings → scientific research.\n"
            "- If a simple one-shot lookup → normal search.\n"
            "- Otherwise or multi-topic deep dive → general deep research.\n\n"
            "Output rule: return exactly one label string, lowercase, no punctuation, no quotes, no explanation.",
        ),
        ("user", "{user_message}"),
    ]
)


def classify_query(state: WorkflowModel) -> WorkflowModel:
    """Classify the query and set `mode` accordingly."""
    messages = classification_prompt.format_messages(user_message=state.user_message.content)
    response = llm.invoke(messages)
    label = (response.content or "").strip().lower()

    # Normalize to one of the 4 supported labels; default to normal search
    allowed: set[str] = {
        "market research",
        "scientific research",
        "general deep research",
        "normal search",
    }
    state.mode = label if label in allowed else "normal search"
    return state


def market_research_agent(state: WorkflowModel) -> WorkflowModel:
    """Run the market research agent and capture its narrative output."""
    config = {"configurable": {"thread_id": state.thread_id}}
    result = market_research_deep_agent.invoke(
        {"messages": [state.user_message]},
        config=config,
    )

    # Walk backwards through the agent transcript to pull the final AI message.
    content = ""
    for message in reversed(result.get("messages", [])):
        if getattr(message, "type", None) == "ai":
            payload = message.content
            content = payload if isinstance(payload, str) else str(payload)
            break
    # Preserve a flat transcript for the LangGraph message channel.
    messages = result.get("messages") or []
    state.messages.extend(messages)
    state.output = content or str(result)
    return state


def scientific_research_agent(state: WorkflowModel) -> WorkflowModel:
    """Run the scientific research agent and capture its narrative output."""
    config = {"configurable": {"thread_id": state.thread_id}}
    result = scientific_research_deep_agent.invoke(
        {"messages": [state.user_message]},
        config=config,
    )

    content = ""
    for message in reversed(result.get("messages", [])):
        if getattr(message, "type", None) == "ai":
            payload = message.content
            content = payload if isinstance(payload, str) else str(payload)
            break

    # Preserve a flat transcript for the LangGraph message channel.
    messages = result.get("messages") or []
    state.messages.extend(messages)
    state.output = content or str(result)
    return state


def general_research_agent(state: WorkflowModel) -> WorkflowModel:
    """Stub: general deep research agent."""
    # state["messages"].append(result.get("messages", []))
    state.output = f"[General Deep Research Agent] Query: {state.user_message}"
    return state


def normal_search_agent(state: WorkflowModel) -> WorkflowModel:
    """Run the normal search agent and capture its narrative output."""
    config = {"configurable": {"thread_id": state.thread_id}}
    result = normal_search_deep_agent.invoke(
        {"messages": [state.user_message]},
        config=config,
    )

    content = ""
    for message in reversed(result.get("messages", [])):
        if getattr(message, "type", None) == "ai":
            payload = message.content
            content = payload if isinstance(payload, str) else str(payload)
            break

    # Preserve a flat transcript for the LangGraph message channel.
    messages = result.get("messages") or []
    state.messages.extend(messages)
    state.output = content or str(result)
    return state


# Build the graph
workflow = StateGraph(WorkflowModel)
workflow.add_node("classify_query", classify_query)
workflow.add_node("market_research_agent", market_research_agent)
workflow.add_node("scientific_research_agent", scientific_research_agent)
workflow.add_node("general_research_agent", general_research_agent)
workflow.add_node("normal_search_agent", normal_search_agent)

workflow.add_conditional_edges(
    "classify_query",
    lambda s: s.mode,
    {
        "market research": "market_research_agent",
        "scientific research": "scientific_research_agent",
        "general deep research": "general_research_agent",
        "normal search": "normal_search_agent",
    },
)

workflow.add_edge("market_research_agent", END)
workflow.add_edge("scientific_research_agent", END)
workflow.add_edge("general_research_agent", END)
workflow.add_edge("normal_search_agent", END)

workflow.set_entry_point("classify_query")
app = workflow.compile(checkpointer=checkpointer)


def run(input_text: str, thread_id: str | None = None) -> str:
    """Invoke the compiled workflow and return the agent output.

    If `thread_id` is provided, it is used consistently across all nodes/agents.
    This ensures all tool/agent calls share the same checkpointing thread.
    """
    # Generate a stable thread id if not supplied
    effective_thread_id = thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": effective_thread_id}}
    initial_state: WorkflowModel = WorkflowModel(
        user_message=HumanMessage(content=input_text),
        thread_id=effective_thread_id,
        mode="normal search",
        output="",
        messages=[]
    )
    result = app.invoke(initial_state, config=config)
    return result.output
