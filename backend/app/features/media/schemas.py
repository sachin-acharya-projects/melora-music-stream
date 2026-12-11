from pydantic import BaseModel


class StreamInfo(BaseModel):
    url: str
    title: str
    thumbnail: str | None = None
