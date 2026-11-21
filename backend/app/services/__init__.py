"""Business logic. Functions take an AsyncSession + plain data, return ORM
objects, and raise domain errors (app.core.errors). No HTTP concepts here,
which makes them reusable from CLI scripts or background jobs too."""
