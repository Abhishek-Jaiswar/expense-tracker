"""Password hashing and JWT helpers.

Passwords: never stored, only an Argon2id hash (winner of the Password Hashing
Competition, OWASP's first recommendation). The hash string embeds the salt and
cost parameters, so we can raise the cost later and `verify_and_update` will
transparently re-hash old passwords on the next login.

JWT: a signed (not encrypted!) token containing the user id (`sub`) and an
expiry (`exp`). Anyone can *read* it; only we can *create* a valid one, because
creation requires JWT_SECRET_KEY. Never put secrets inside a JWT.
"""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

_password_hash = PasswordHash.recommended()  # Argon2id with sane defaults

# Pre-computed hash used to equalise timing when a login email doesn't exist,
# so attackers can't discover registered emails by measuring response time.
DUMMY_HASH = _password_hash.hash("dummy-password-for-timing")


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, hashed: str) -> tuple[bool, str | None]:
    """Return (is_valid, new_hash_if_rehash_needed)."""
    return _password_hash.verify_and_update(password, hashed)


def create_access_token(subject: str) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": subject,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
        "type": "access",
    }
    return jwt.encode(
        payload, settings.jwt_secret_key.get_secret_value(), algorithm=settings.jwt_algorithm
    )


def decode_access_token(token: str) -> str | None:
    """Return the subject (user id) if the token is valid and unexpired, else None."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key.get_secret_value(),
            # Always pass an explicit allow-list: never trust the token's own "alg" header.
            algorithms=[settings.jwt_algorithm],
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError:
        return None
    if payload.get("type") != "access":
        return None
    sub = payload.get("sub")
    return sub if isinstance(sub, str) else None
