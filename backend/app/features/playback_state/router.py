from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser, SessionDep
from app.features.playback_state.schemas import (
    MessageResponse,
    PlaybackState,
    PlaybackStateOut,
)
from app.features.playback_state.service import PlaybackService

router = APIRouter()


def get_playback_service(db: SessionDep) -> PlaybackService:
    return PlaybackService(db)


PlaybackServiceDep = Annotated[PlaybackService, Depends(get_playback_service)]


@router.get("/")
def get_playback_state(
    service: PlaybackServiceDep, current_user: CurrentUser
) -> PlaybackStateOut:
    return service.get_playback_state(user_id=current_user.id)


@router.post("/")
def update_playback_state(
    data: PlaybackState, service: PlaybackServiceDep, current_user: CurrentUser
) -> MessageResponse:
    service.upsert_playback_state(user_id=current_user.id, data=data)
    return MessageResponse(message="Playback state updated")
