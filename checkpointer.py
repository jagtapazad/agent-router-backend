"""Initialize and expose an async-friendly Postgres-backed LangGraph checkpointer."""

import asyncio
import os
from typing import Any, AsyncIterator, Sequence

from dotenv import load_dotenv
from langgraph.checkpoint.postgres import (
    ChannelVersions,
    Checkpoint,
    CheckpointMetadata,
    CheckpointTuple,
    PostgresSaver,
    RunnableConfig,
)
from psycopg import Connection


class AsyncPostgresSaver(PostgresSaver):
    """Thin async wrapper around `PostgresSaver` for LangGraph async workflows."""

    async def aget_tuple(self, config: RunnableConfig) -> CheckpointTuple | None:
        """Fetch a checkpoint tuple without blocking the event loop."""
        return await asyncio.to_thread(PostgresSaver.get_tuple, self, config)

    async def alist(
        self,
        config: RunnableConfig | None,
        *,
        filter: dict[str, Any] | None = None,
        before: RunnableConfig | None = None,
        limit: int | None = None,
    ) -> AsyncIterator[CheckpointTuple]:
        """Yield checkpoints asynchronously by delegating to the sync implementation."""
        items: list[CheckpointTuple] = await asyncio.to_thread(
            lambda: list(
                PostgresSaver.list(
                    self,
                    config,
                    filter=filter,
                    before=before,
                    limit=limit,
                )
            )
        )
        for item in items:
            yield item

    async def aput(
        self,
        config: RunnableConfig,
        checkpoint: Checkpoint,
        metadata: CheckpointMetadata,
        new_versions: ChannelVersions,
    ) -> RunnableConfig:
        """Persist a checkpoint asynchronously."""
        return await asyncio.to_thread(
            PostgresSaver.put,
            self,
            config,
            checkpoint,
            metadata,
            new_versions,
        )

    async def aput_writes(
        self,
        config: RunnableConfig,
        writes: Sequence[tuple[str, Any]],
        task_id: str,
        task_path: str = "",
    ) -> None:
        """Persist intermediate writes without blocking the event loop."""
        await asyncio.to_thread(
            PostgresSaver.put_writes,
            self,
            config,
            writes,
            task_id,
            task_path,
        )

    async def adelete_thread(self, thread_id: str) -> None:
        """Delete all checkpoints for a thread asynchronously."""
        await asyncio.to_thread(PostgresSaver.delete_thread, self, thread_id)


load_dotenv()
DATABASE_URL = os.getenv("POSTGRES_URL")

# Establish a persistent connection for the checkpointer.
conn = Connection.connect(conninfo=DATABASE_URL, autocommit=True)
checkpointer = AsyncPostgresSaver(conn=conn)
checkpointer.setup()


def get_checkpointer() -> AsyncPostgresSaver:
    """Return the initialized Postgres-backed checkpointer."""
    return checkpointer
