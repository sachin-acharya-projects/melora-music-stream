from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import CurrentUser
from app.features.cache.schemas import CacheInvalidateRequest, CacheInvalidateResponse
from app.features.cache.service import CacheService

router = APIRouter()


def get_cache_service() -> CacheService:
    return CacheService()


CacheServiceDep = Annotated[CacheService, Depends(get_cache_service)]


@router.post("/invalidate")
def invalidate(
    data: CacheInvalidateRequest, service: CacheServiceDep, current_user: CurrentUser
) -> CacheInvalidateResponse:
    """Evict a single cached search/stream entry (rate limited per user/key)."""
    return service.invalidate(user_id=current_user.id, data=data)
