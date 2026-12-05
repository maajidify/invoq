import os
from unittest import TestCase
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

import auth
import main


class GoogleSignIn(TestCase):
    def setUp(self):
        settings = {"BASE_URL": "https://testserver", "NEON_AUTH_BASE_URL": "https://auth.example/auth",
                    "INVOQ_GOOGLE_SIGN_IN": "true"}
        self.enterContext(patch.dict(os.environ, settings))
        self.client = TestClient(main.app, base_url="https://testserver", follow_redirects=False,
                                 headers={"X-Invoq-Request": "1"})

    def test_challenge_exchange_returns_to_contract(self):
        deal = "sample-deal-123"
        start = httpx.Response(200, request=httpx.Request("POST", "https://auth.example/auth/sign-in/social"), json={"url": "https://accounts.google.com/o/oauth2/auth"},
                               headers={"set-cookie": f"{auth.NEON_CHALLENGE}=challenge; Secure"})
        finish = httpx.Response(200, request=httpx.Request("GET", "https://auth.example/auth/get-session"), json={"user": {"id": "vendor"}},
                                headers={"set-cookie": f"{auth.NEON_COOKIE}=session; Secure"})
        with patch.object(auth, "neon_request", side_effect=[start, finish]) as neon:
            response = self.client.post("/api/auth/google", json={"deal": deal})
            self.assertEqual(response.status_code, 200)
            self.assertIn("HttpOnly", response.headers["set-cookie"])
            self.assertEqual(neon.call_args.kwargs["payload"]["callbackURL"],
                             f"https://testserver/api/auth/google/callback?deal={deal}")
            response = self.client.get("/api/auth/google/callback", params={"deal": deal, auth.VERIFIER: "ticket"})
            neon.assert_called_with("get-session", query={auth.VERIFIER: "ticket"}, challenge="challenge")
        self.assertEqual(response.status_code, 303)
        self.assertEqual(response.headers["location"], f"/?deal={deal}")
        self.assertEqual(self.client.cookies[auth.cookie_name()], "session")
        self.assertNotIn(auth.challenge_cookie(), self.client.cookies)

    def test_unfinished_callback_returns_to_sign_in(self):
        response = self.client.get("/api/auth/google/callback")
        self.assertEqual(response.headers["location"], "/sign-in?error=google")
        self.assertNotIn(auth.cookie_name(), self.client.cookies)
