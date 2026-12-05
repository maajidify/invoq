"""First-party session cookie backed by Neon Managed Better Auth."""
import os
import re
from urllib.parse import urlencode, urlsplit

import httpx
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, SecretStr

router = APIRouter(prefix="/api/auth")
NEON_COOKIE = "__Secure-neon-auth.session_token"


def secure_cookies():
    return os.getenv("BASE_URL", "").startswith("https://")


def cookie_name():
    return "__Host-invoq_session" if secure_cookies() else "invoq_dev_session"


NEON_CHALLENGE = "__Secure-neon-auth.session_challenge"
VERIFIER = "neon_auth_session_verifier"


def challenge_cookie():
    return "__Host-invoq_oauth" if secure_cookies() else "invoq_dev_oauth"


def google_enabled():
    return os.getenv("INVOQ_GOOGLE_SIGN_IN", "").lower() == "true"


def neon_request(path, *, token=None, payload=None, query=None, challenge=None):
    base = os.getenv("NEON_AUTH_BASE_URL", "").rstrip("/")
    if not base:
        raise HTTPException(503, "Vendor sign-in is awaiting configuration.")
    options = {"headers": {"Origin": os.getenv("BASE_URL", "http://127.0.0.1:8000").rstrip("/")}}
    if token:
        options["cookies"] = {NEON_COOKIE: token}
    if challenge:
        options["cookies"] = {NEON_CHALLENGE: challenge}
    try:
        if payload is None:
            result = httpx.get(f"{base}/{path}", params=query or {"disableCookieCache": "true"}, timeout=12, **options)
        else:
            result = httpx.post(f"{base}/{path}", json=payload, timeout=12, **options)
    except httpx.HTTPError:
        raise HTTPException(503, "The sign-in service is temporarily unavailable.") from None
    if result.status_code == 429:
        raise HTTPException(429, "Too many attempts. Try again shortly.")
    if result.status_code >= 500:
        raise HTTPException(503, "The sign-in service is temporarily unavailable.")
    return result


def session_user(request: Request):
    token = request.cookies.get(cookie_name())
    if not token:
        return None
    result = neon_request("get-session", token=token)
    if result.status_code in (401, 403):
        return None
    if not result.is_success:
        raise HTTPException(503, "Your session could not be checked.")
    session = result.json() or {}
    user = session.get("user")
    if not user or not session.get("session"):
        return None
    return {"id": user["id"], "email": user["email"]}


def vendor_id(request: Request) -> str:
    user = session_user(request)
    if not user:
        raise HTTPException(401, "Sign in to access your contract workspace.")
    return user["id"]


class Credentials(BaseModel):
    email: str
    password: SecretStr


def authenticate(credentials, response, *, signup):
    email = credentials.email.strip()
    password = credentials.password.get_secret_value()
    if len(email) > 254 or not 1 <= len(password) <= 128:
        raise HTTPException(400, "Enter a valid email and password.")
    payload = {"email": email, "password": password}
    if signup:
        payload["name"] = email.split("@", 1)[0] or "Vendor"
    result = neon_request("sign-up/email" if signup else "sign-in/email", payload=payload)
    if not result.is_success:
        if signup:
            raise HTTPException(400, "Account creation failed. Check your email and password, or sign in.")
        raise HTTPException(401, "The email or password is incorrect.")
    token = result.cookies.get(NEON_COOKIE)
    if not token:
        raise HTTPException(403, "Check your email for verification, then sign in.")
    user = result.json()["user"]
    response.set_cookie(cookie_name(), token, httponly=True, secure=secure_cookies(), samesite="lax", path="/")
    return {"id": user["id"], "email": user["email"]}


@router.get("/session")
def session(request: Request):
    return {"user": session_user(request), "google_enabled": google_enabled()}


@router.post("/sign-in")
def sign_in(credentials: Credentials, response: Response):
    return authenticate(credentials, response, signup=False)


@router.post("/sign-up")
def sign_up(credentials: Credentials, response: Response):
    return authenticate(credentials, response, signup=True)


@router.post("/sign-out")
def sign_out(request: Request, response: Response):
    token = request.cookies.get(cookie_name())
    if token:
        result = neon_request("sign-out", token=token, payload={})
        if not result.is_success and result.status_code not in (401, 403):
            raise HTTPException(503, "Sign-out could not be completed. Try again.")
    response.delete_cookie(cookie_name(), path="/", secure=secure_cookies(), httponly=True, samesite="lax")
    return {"signed_out": True}

class GoogleStart(BaseModel):
    deal: str | None = None


def deal_query(deal):
    return {"deal": deal} if deal and re.fullmatch(r"[A-Za-z0-9_-]{12,80}", deal) else {}


@router.post("/google")
def start_google(body: GoogleStart, response: Response):
    if not google_enabled():
        raise HTTPException(503, "Google sign-in is unavailable. Sign in with email.")
    base = os.getenv("BASE_URL", "http://127.0.0.1:8000").rstrip("/")
    context = deal_query(body.deal)
    callback = base + "/api/auth/google/callback"
    if context:
        callback += "?" + urlencode(context)
    result = neon_request("sign-in/social", payload={
        "provider": "google", "callbackURL": callback, "disableRedirect": True,
        "errorCallbackURL": base + "/sign-in?" + urlencode({**context, "error": "google"}),
    })
    if not result.is_success:
        raise HTTPException(502, "Google sign-in could not start. Please try again.")
    challenge = result.cookies.get(NEON_CHALLENGE)
    url = result.json().get("url", "")
    target = urlsplit(url)
    if not challenge or target.scheme != "https" or target.hostname not in {
        "accounts.google.com", urlsplit(os.environ["NEON_AUTH_BASE_URL"]).hostname
    }:
        raise HTTPException(502, "Google sign-in returned an unexpected response.")
    response.set_cookie(challenge_cookie(), challenge, max_age=600, path="/",
                        secure=secure_cookies(), httponly=True, samesite="lax")
    return {"url": url}


@router.get("/google/callback")
def finish_google(request: Request):
    context = deal_query(request.query_params.get("deal"))
    verifier = request.query_params.get(VERIFIER)
    challenge = request.cookies.get(challenge_cookie())
    token = None
    if google_enabled() and challenge and verifier and len(verifier) <= 4096:
        try:
            result = neon_request("get-session", query={VERIFIER: verifier}, challenge=challenge)
            if result.is_success and (result.json() or {}).get("user"):
                token = result.cookies.get(NEON_COOKIE)
        except (HTTPException, ValueError):
            pass
    if token:
        response = RedirectResponse("/" + ("?" + urlencode(context) if context else ""), 303)
        response.set_cookie(cookie_name(), token, path="/", secure=secure_cookies(), httponly=True, samesite="lax")
    else:
        response = RedirectResponse("/sign-in?" + urlencode({**context, "error": "google"}), 303)
    response.delete_cookie(challenge_cookie(), path="/", secure=secure_cookies(), httponly=True, samesite="lax")
    return response
