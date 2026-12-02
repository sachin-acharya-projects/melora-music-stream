import time
from typing import Annotated
from urllib.parse import urlencode

from authlib.integrations.base_client.errors import MismatchingStateError, OAuthError
from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from starlette.concurrency import run_in_threadpool

from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.core.messages import Messages
from app.features.auth.oauth import oauth
from app.features.auth.schemas import (
    CodeExchangeRequest,
    MessageResponse,
    RefreshRequest,
    TokenResponse,
    UserResponse,
    UserUpdate,
)
from app.features.auth.service import AccountDeactivatedError, AuthService
from app.features.users.service import UserService

router = APIRouter()

# Deep-link scheme of the (out of scope) mobile app.
MOBILE_SCHEME = "com.melora.app://"


def get_auth_service(db: SessionDep) -> AuthService:
    return AuthService(db)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


@router.get("/login", response_model=None)
async def login(request: Request) -> RedirectResponse | HTMLResponse:
    """Initiate Google OAuth login flow."""
    AuthService.require_oauth_configured()
    # Allow the mobile app to request the callback redirect back into the app
    # via a deep link (custom scheme). Only our app scheme is honored to avoid
    # an open redirect.
    redirect = request.query_params.get("redirect")
    if redirect and str(redirect).startswith(MOBILE_SCHEME):
        request.session["oauth_redirect"] = str(redirect)
    pending_url = _pending_oauth_url(request)
    google_redirect: RedirectResponse = (
        RedirectResponse(url=pending_url)
        if pending_url
        else await oauth.google.authorize_redirect(
            request, settings.GOOGLE_REDIRECT_URI
        )
    )
    # When launched from the app via an external-browser intent, Chrome defers
    # automatic top-level 302 redirects to another origin until a user gesture.
    # For the mobile deep-link case return an HTML meta-refresh page instead.
    if redirect and str(redirect).startswith(MOBILE_SCHEME):
        target = google_redirect.headers.get("location", "")
        safe_target = target.replace("&", "&amp;")
        html = (
            "<!DOCTYPE html><html><head>"
            f'<meta http-equiv="refresh" content="0;url={safe_target}">'
            "</head><body>Redirecting to Google&hellip;</body></html>"
        )
        return HTMLResponse(content=html, status_code=200)
    return google_redirect


def _pending_oauth_url(request: Request) -> str | None:
    """Return a still-valid in-flight Google authorization URL, if any.

    authlib wipes every previously stored OAuth state on each call to
    ``authorize_redirect``, so a second hit to /login (double-click, refresh,
    another tab) invalidates the state of the in-flight attempt. Reusing the
    pending URL (same state + nonce) makes repeated clicks harmless.
    """
    now = time.time()
    for key, value in request.session.items():
        if not key.startswith("_state_google_") or not isinstance(value, dict):
            continue
        exp = value.get("exp")
        if not isinstance(exp, (int, float)) or exp < now:
            continue
        data = value.get("data")
        if isinstance(data, dict) and data.get("url"):
            return str(data["url"])
    return None


def _callback_url(request: Request, params: dict[str, str]) -> str:
    query = urlencode(params)
    custom_redirect = request.session.get("oauth_redirect")
    if custom_redirect and str(custom_redirect).startswith(MOBILE_SCHEME):
        return f"{custom_redirect}?{query}"
    origin = f"{request.url.scheme}://{request.url.netloc}"
    return f"{origin}/auth/callback?{query}"


@router.get("/google/callback")
async def google_callback(
    request: Request, service: AuthServiceDep
) -> RedirectResponse:
    """Handle the Google OAuth callback.

    Web clients receive a one-time ``code`` (exchanged via ``POST /exchange``)
    so tokens never appear in the URL, browser history or server logs.
    """
    try:
        token = await oauth.google.authorize_access_token(request)
    except MismatchingStateError as exc:
        raise BadRequestError(Messages.OAUTH_LOGIN_EXPIRED) from exc
    except OAuthError as exc:
        raise BadRequestError(Messages.OAUTH_AUTH_FAILED) from exc

    user_info = AuthService.validate_google_oauth_info(token.get("userinfo"))
    # Blocking network + disk work runs off the event loop.
    local_avatar = await run_in_threadpool(
        AuthService.save_avatar, user_info["google_id"], user_info["avatar_url"]
    )
    try:
        user = await run_in_threadpool(
            lambda: service.upsert_google_user(
                google_id=user_info["google_id"],
                email=user_info["email"],
                name=user_info["name"],
                avatar_url=local_avatar or user_info["avatar_url"],
            )
        )
    except AccountDeactivatedError:
        return RedirectResponse(
            url=_callback_url(request, {"error": "account_deactivated"})
        )

    custom_redirect = request.session.get("oauth_redirect")
    if custom_redirect and str(custom_redirect).startswith(MOBILE_SCHEME):
        # DEPRECATED: legacy mobile flow still receives tokens in the deep
        # link. Mobile is out of scope; migrate it to the code exchange.
        tokens = AuthService.create_tokens_for_user(user)
        return RedirectResponse(url=_callback_url(request, tokens))
    code = service.issue_login_code(user)
    return RedirectResponse(url=_callback_url(request, {"code": code}))


@router.post("/exchange")
def exchange_code(body: CodeExchangeRequest, service: AuthServiceDep) -> TokenResponse:
    """Swap a single-use login code (TTL 60s) for an access/refresh token pair."""
    return TokenResponse(**service.exchange_login_code(body.code))


@router.get("/me")
def get_me(current_user: CurrentUser) -> UserResponse:
    """Get current user profile."""
    response = UserResponse.model_validate(current_user)
    response.is_super_admin = AuthService.is_super_admin(current_user)
    return response


@router.patch("/me")
def update_me(
    data: UserUpdate, db: SessionDep, current_user: CurrentUser
) -> UserResponse:
    """Update the current user's profile (display name, bio, favorite genres...)."""
    updated = UserService(db).update_profile(user=current_user, data=data)
    response = UserResponse.model_validate(updated)
    response.is_super_admin = AuthService.is_super_admin(updated)
    return response


@router.post("/refresh")
def refresh_token_endpoint(
    body: RefreshRequest, service: AuthServiceDep
) -> TokenResponse:
    """Refresh access token using refresh token."""
    return TokenResponse(**service.refresh(body.refresh_token))


@router.post("/logout")
def logout(current_user: CurrentUser, service: AuthServiceDep) -> MessageResponse:
    """Revoke every token issued to the current user so far."""
    service.logout(current_user)
    return MessageResponse(message="Logged out successfully")
