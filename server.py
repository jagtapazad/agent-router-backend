import json
import traceback
from typing import Any, Dict, List, Union
import uuid

from fastapi import FastAPI, HTTPException
from langchain_core.messages import HumanMessage
from pydantic import BaseModel, Field

from market_research_agent import market_research_agent
from scientific_research_agent import scientific_research_agent
from normal_search_agent import normal_search_agent
from smart_router import app as smart_router
from checkpointer import get_checkpointer

CHECKPOINTER = get_checkpointer()
app = FastAPI(title="DeepAgents API", version="1.0.0", docs_url="/docs")


def _serialize_state_for_response(state_obj: Any) -> Any:
    """Best-effort conversion of LangGraph state objects into JSON-serializable primitives."""
    # Primitive types are already JSON safe.
    if isinstance(state_obj, (str, int, float, bool)) or state_obj is None:
        return state_obj
    # Recursively serialize iterable containers.
    if isinstance(state_obj, (list, tuple, set)):
        return [_serialize_state_for_response(item) for item in state_obj]
    # Dictionaries are serialized key-by-key.
    if isinstance(state_obj, dict):
        return {key: _serialize_state_for_response(value) for key, value in state_obj.items()}
    # Common LangGraph return has a .values attr; prefer that as the user-facing payload.
    try:
        values = getattr(state_obj, "values", None)
        if isinstance(values, dict) and values:
            return _serialize_state_for_response(values)
    except Exception:
        pass
    # Fallbacks: try common serialization helpers exposed by the object.
    for attr in ("model_dump", "dict"):
        if hasattr(state_obj, attr):
            try:
                dumped = getattr(state_obj, attr)()
                return _serialize_state_for_response(dumped)
            except Exception:
                continue
    # Last resort: attempt attribute dict without breaking on failure.
    try:
        return {key: _serialize_state_for_response(value) for key, value in vars(state_obj).items()}
    except Exception:
        return str(state_obj)


class ChatRequest(BaseModel):
    """Request body for chat."""

    agent_name: str = Field(description="Agent to use. Only 'market_research_agent', 'scientific_research_agent', 'normal_search_agent' or 'smart_router' supported.", default="smart_router")
    user_query: str = Field(description="User question to send to the agent.")
    thread_id: str = Field(description="Stable thread id for checkpointing across requests.", default=str(uuid.uuid4()))


class ChatResponse(BaseModel):
    """Response body for chat."""

    agent_name: str
    thread_id: str
    user_query: str
    result: Union[Dict[str, Any], List[Any], str]
    source: List[Any]


# Supported agents (extend here as you add more)
AGENTS = {
    "market_research_agent": market_research_agent,
    "market-research-agent": market_research_agent,  # convenience alias
    "scientific_research_agent": scientific_research_agent,
    "scientific-research-agent": scientific_research_agent,  # convenience alias
    "normal_search_agent": normal_search_agent,
    "normal-search-agent": normal_search_agent,  # convenience alias
    "smart_router": smart_router,
    "smart-router": smart_router,  # convenience alias
}

@app.post("/api/v1/chat")
async def chat(request: ChatRequest) -> ChatResponse:
    """Invoke the requested agent with the user query and return the final AI message."""
    agent = AGENTS.get(request.agent_name)
    if agent is None:
        agent = smart_router

    try:
        # Pass thread_id through config so the agent/checkpointer can resume the same conversation.
        config = {"configurable": {"thread_id": request.thread_id}}
        invoke_result: dict[str, Any] = await agent.ainvoke(
            {"messages": [HumanMessage(content=request.user_query)], "user_message": HumanMessage(content=request.user_query), "thread_id": request.thread_id},
            config=config,
        )
        print(invoke_result)
    except Exception as exc:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Agent invocation failed: {exc}") from exc

    # Extract last AI message content; return as dict/list/str for JSON safety.
    messages = invoke_result.get("messages", [])
    output = invoke_result.get("output", "")
    if isinstance(output, dict):
        if "result" in output:
            content = output.get("result", "")
        elif "report" in output:
            content = output.get("report", "")
        else:
            content = output
    elif isinstance(output, str):
        content = json.loads(output)
    else:
        content = output
    source = content.get("sources", [])
    return ChatResponse(agent_name=request.agent_name, thread_id=request.thread_id, user_query=request.user_query, result=content, source=source)


@app.get("/api/v1/state/{thread_id}")
async def get_thread_state(thread_id: str, checkpoint_id: str | None = None) -> Dict[str, Any]:
    """Return the latest (or requested) checkpoint-backed state for a conversation thread."""
    # Build the LangGraph checkpoint config, optionally scoping to a specific checkpoint id.
    config: Dict[str, Any] = {"configurable": {"thread_id": thread_id}}
    if checkpoint_id:
        config["configurable"]["checkpoint_id"] = checkpoint_id

    try:
        checkpoint_tuple = await CHECKPOINTER.aget_tuple(config)
    except Exception as exc:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load checkpoint: {exc}") from exc

    if checkpoint_tuple is None:
        raise HTTPException(status_code=404, detail=f"No state found for thread_id={thread_id}")

    checkpoint = checkpoint_tuple.checkpoint
    raw_metadata = checkpoint_tuple.metadata or {}
    serialized_channels = {
        channel: _serialize_state_for_response(value)
        for channel, value in checkpoint.get("channel_values", {}).items()
    }
    metadata_payload = _serialize_state_for_response(raw_metadata)
    pending_writes_payload = _serialize_state_for_response(checkpoint_tuple.pending_writes or [])
    parent_payload = (
        _serialize_state_for_response(checkpoint_tuple.parent_config)
        if checkpoint_tuple.parent_config
        else None
    )
    agent_name = (
        metadata_payload.get("source")  # type: ignore[union-attr]
        if isinstance(metadata_payload, dict)
        else None
    )

    state_payload = {
        "checkpoint_id": checkpoint.get("id"),
        "timestamp": checkpoint.get("ts"),
        "channels": serialized_channels,
        "metadata": metadata_payload,
        "parent_config": parent_payload,
        "pending_writes": pending_writes_payload,
    }

    return {
        "thread_id": thread_id,
        "agent_name": agent_name or "smart_router",
        "state": state_payload,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)  # noqa: S104


