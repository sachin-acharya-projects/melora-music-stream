import time
from urllib.parse import urlencode

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse

from app.api.deps import CurrentUser, SessionDep
from app.core.config import settings
from app.core.messages import Messages
from app.schemas.auth import TokenResponse, UserResponse, UserUpdate
from app.services.auth import AuthService
from app.services.users import UserService

router = APIRouter()

oauth = OAuth()
oauth.register(
    name="google",
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)


@router.get("/login", response_model=None)
async def login(request: Request) -> RedirectResponse | HTMLResponse:
    """Initiate Google OAuth login flow."""
    AuthService.require_oauth_configured()
    # Allow the mobile app to request the callback redirect back into the app
    # via a deep link (custom scheme) instead of the web origin. Only our app
    # scheme is honored to avoid an open redirect.
    redirect = request.query_params.get("redirect")
    if redirect and str(redirect).startswith("com.melora.app://"):
        request.session["oauth_redirect"] = str(redirect)
    # Legacy web UI signals itself via ?ui=legacy so the OAuth callback can be
    # built under FRONTEND_LEGACY_PATH (e.g. /legacy/auth/callback).
    if request.query_params.get("ui") == "legacy":
        request.session["oauth_ui"] = "legacy"
    elif "oauth_ui" in request.session:
        del request.session["oauth_ui"]
    pending_url = _pending_oauth_url(request)
    if pending_url:
        google_redirect: RedirectResponse | HTMLResponse = RedirectResponse(
            url=pending_url
        )
    else:
        google_redirect = await oauth.google.authorize_redirect(
            request, settings.GOOGLE_REDIRECT_URI
        )
    # When launched from the app via an external-browser intent, Chrome defers
    # automatic top-level 302 redirects to another origin until a user gesture,
    # so the consent screen never appears on the first load (a refresh "fixes"
    # it). For the mobile deep-link case, return an HTML meta-refresh page
    # instead, which navigates to Google without needing a gesture.
    if redirect and str(redirect).startswith("com.melora.app://"):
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
    another tab) invalidates the state of the in-flight attempt and the
    callback then dies with a "mismatching_state" error. Reusing the pending
    URL (same state + nonce) makes repeated clicks harmless.
    """
    now = time.time()
    for key, value in request.session.items():
        if not key.startswith("_state_google_"):
            continue
        if not isinstance(value, dict):
            continue
        exp = value.get("exp")
        if not isinstance(exp, (int, float)) or exp < now:
            continue
        data = value.get("data")
        if isinstance(data, dict) and data.get("url"):
            url = data["url"]
            return url if isinstance(url, str) else None
    return None


@router.get("/google/callback")
async def google_callback(request: Request, db: SessionDep) -> RedirectResponse:
    """Handle Google OAuth callback."""
    try:
        token = await oauth.google.authorize_access_token(request)
    except Exception as e:
        AuthService.handle_oauth_error(e)

    user_info = AuthService.validate_google_oauth_info(token.get("userinfo"))
    local_avatar = AuthService.save_avatar(
        user_info["google_id"], user_info["avatar_url"]
    )
    # Redirect target: prefer a deep link the mobile app requested (so the
    # system browser can hand control back to the app); otherwise return to the
    # same origin that initiated the flow (web WebView). Either
    # way we never depend on a separately configured FRONTEND_URL.
    custom_redirect = request.session.get("oauth_redirect")

    def build_redirect(query: str) -> str:
        if custom_redirect and str(custom_redirect).startswith("com.melora.app://"):
            return f"{custom_redirect}?{query}"
        origin = f"{request.url.scheme}://{request.url.netloc}"
        frontend = settings.FRONTEND_URL.rstrip("/")
        # Dev: frontend runs on a different port (:5173) than backend (:8000),
        # so FRONTEND_URL must be used for the callback. Prod: same origin,
        # so frontend == origin and the request origin is used (unchanged).
        base = frontend if frontend and frontend != origin else origin
        # Legacy UI: prepend FRONTEND_LEGACY_PATH so the callback lands on
        # /legacy/auth/callback (or drop it for the current/new UI).
        if request.session.get("oauth_ui") == "legacy":
            legacy = settings.FRONTEND_LEGACY_PATH.rstrip("/")
            if legacy:
                base = f"{base}{legacy}"
        return f"{base}/auth/callback?{query}"

    try:
        user = AuthService.upsert_google_user(
            db,
            google_id=user_info["google_id"],
            email=user_info["email"],
            name=user_info["name"],
            avatar_url=local_avatar or user_info["avatar_url"],
        )
    except HTTPException as exc:
        if exc.detail == Messages.ACCOUNT_DEACTIVATED:
            return RedirectResponse(
                url=build_redirect(urlencode({"error": "account_deactivated"}))
            )
        raise
    tokens = AuthService.create_tokens_for_user(user)
    params = {
        "access_token": tokens["access_token"],
        "refresh_token": tokens["refresh_token"],
    }
    return RedirectResponse(url=build_redirect(urlencode(params)))


@router.get("/me")
async def get_me(current_user: CurrentUser) -> UserResponse:
    """Get current user profile."""
    response = UserResponse.model_validate(current_user)
    response.is_super_admin = AuthService.is_super_admin(current_user)
    return response


@router.patch("/me")
def update_me(
    data: UserUpdate, db: SessionDep, current_user: CurrentUser
) -> UserResponse:
    """Update the current user's profile (display name, bio, favorite genres...)."""
    updated = UserService.update_profile(db, user=current_user, data=data)
    response = UserResponse.model_validate(updated)
    response.is_super_admin = AuthService.is_super_admin(updated)
    return response


@router.post("/refresh")
async def refresh_token_endpoint(request: Request, db: SessionDep) -> TokenResponse:
    """Refresh access token using refresh token."""
    body = await request.json()
    payload = AuthService.validate_refresh_token(body.get("refresh_token"))
    user = AuthService.get_user_by_id(db, user_id=payload["sub"])
    tokens = AuthService.create_tokens_for_user(user)
    return TokenResponse(**tokens)


@router.post("/logout")
async def logout() -> dict[str, str]:
    """Logout (client should clear tokens)."""
    return {"message": "Logged out successfully"}
