"""Fail fast if a test tries to reach the real network.

Every outbound TCP connection (other than to localhost) raises immediately, so
an un-mocked provider call degrades into the provider's error path instead of
silently depending on the internet.
"""

from __future__ import annotations

import socket
from typing import Any

_LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost"}
_real_connect = socket.socket.connect


class NetworkBlockedError(OSError):
    pass


def _guarded_connect(self: socket.socket, address: Any) -> None:
    host = address[0] if isinstance(address, tuple) else address
    if self.family == socket.AF_UNIX or host in _LOCAL_HOSTS:
        _real_connect(self, address)
        return
    raise NetworkBlockedError(f"Network access blocked in tests: {address!r}")  # noqa: TRY003


def install() -> None:
    socket.socket.connect = _guarded_connect  # type: ignore[method-assign,assignment]
