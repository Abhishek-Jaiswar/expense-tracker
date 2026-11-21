"""Pydantic schemas = the API's public contract (request/response shapes).

Kept separate from ORM models on purpose: the DB row for a user contains
`hashed_password`; the `UserRead` schema does not, so it can never leak.
Naming: `XCreate` (POST body), `XUpdate` (PATCH body, all optional), `XRead` (response).
"""
